# Performance Audit — Attaie Properties Contract Manager

Date: 2026-10-25 · Scope: `src/` (React 19 + Vite 6 SPA), `backend-php/api/` (PHP 8.2 + MySQL), deployment packaging (`.htaccess`, cPanel).

This is analysis only — no application code was changed. `dist/` was rebuilt to measure the current build.

---

## 1. Measured baseline

Production build (`npm run build`, 1,995 modules, 16.6 s), served with `vite preview`, cold cache, single tab. Transfer sizes come from the Resource Timing API.

| Metric | Value |
| --- | --- |
| Entry JS `index-*.js` | **654.65 KB raw / 171.4 KB gzip** |
| Entry CSS `index-*.css` | 86.98 KB raw / 14.0 KB gzip |
| Total JS+CSS on first load | **183 KB transfer, 3 requests** |
| DOMContentLoaded / load (localhost) | 449 ms / 452 ms |
| Render-blocking third-party CSS (Google Fonts) | **327 ms** of that 449 ms |
| Lazy PDF stack (not loaded until export) | 1,066 KB raw / 314 KB gzip across 5 chunks |
| `@font-face` declarations requested | 43 across 3 families / 13 weights |
| Vite build warning | entry chunk > 500 KB |

Unminified source attribution inside the entry chunk (from the production sourcemap):

```
620.3 KB  react-dom
550.4 KB  app code (26 modules)
 70.9 KB  qrcode  + 5.1 KB dijkstrajs   ← only needed for print/QR
 38.6 KB  lucide-react
 19.0 KB  react  + 10.1 KB scheduler
```

Largest app modules pulled into the initial chunk:

```
94.6 KB  ContractWizard.tsx        65.9 KB  ProjectApartmentManager.tsx
78.9 KB  ContractPrintView.tsx     49.3 KB  DeveloperGuide.tsx
39.3 KB  App.tsx                   39.1 KB  ContractList.tsx
```

`npm run lint` (tsc --noEmit) passes. There is no automated test runner, so everything below was verified by reading, building and measuring.

For reference, the lazy PDF stack breaks down as:

```
390.8 KB  jspdf          284.3 KB  html2canvas-pro
202.4 KB  html2canvas    159.8 KB  html2canvas polyfills (index.es)
 29.1 KB  dompurify
```

Good news: the PDF stack is already correctly behind `await import(...)`, so it is not part of the first load.

---

## 2. The biggest lever: the data layer, not the bundle

The app downloads every contract with every installment on every login/sync, parses it on the main thread, and filters it in the browser. That cost grows with the business, while the bundle cost is fixed. Fix this first.

### 2.1 Unbounded list query + N+1 relations
[backend-php/api/contracts.php:96](backend-php/api/contracts.php#L96) selects all contracts with `SELECT *`, then [line 100](backend-php/api/contracts.php#L100) loops and calls `load_contract_relations()` per row ([line 59](backend-php/api/contracts.php#L59)) — one extra `SELECT` per contract. 500 contracts = 501 queries and no `LIMIT`.

`SELECT *` also ships columns the list view never reads (`project_data`, `property_data`, `construction_responsible`, `clauses`, `documents`, `property_description`).

**Fix:** one paginated query, relations via `WHERE contract_id IN (...)` or a `LEFT JOIN`, and a lean column set for the list, full record only on `?id=`.

```php
// list: page of 25, no per-row query
$stmt = $conn->prepare("
  SELECT id, contract_number, serial_number, project_id, property_id, contract_date,
         project_data, property_data, sellers, buyers, buyer, area_sqm,
         price_per_sqm, total_price, currency, status, locked_at, created_at
  FROM contracts
  ORDER BY created_at DESC
  LIMIT ? OFFSET ?
");
$stmt->execute([$limit, $offset]);

$ids = array_column($contracts, 'id');
$in  = implode(',', array_fill(0, count($ids), '?'));
$installments = $conn->prepare("SELECT * FROM installments WHERE contract_id IN ($in) ORDER BY installment_number");
$installments->execute($ids);
// group by contract_id in PHP
```

### 2.2 Photos are stored as base64 inside the contract JSON
[ContractWizard.tsx:420](src/components/ContractWizard.tsx#L420) uses `FileReader.readAsDataURL` and writes the data URL into `buyer.photoUrl` / `sellers[].photoUrl` ([types.ts:141](src/types.ts#L141)), which is then persisted into the `buyers`/`sellers` JSON columns and returned in every list response. Same pattern in [ProjectApartmentManager.tsx:52](src/components/ProjectApartmentManager.tsx#L52) and [ContractPrintView.tsx:65](src/components/ContractPrintView.tsx#L65).

A single 3×4 photo at phone resolution is typically 80–400 KB of base64; contracts carry a buyer plus several sellers plus a construction responsible. This dwarfs everything else: the list payload, the JSON.parse on the main thread, React props, memory, and the `document.cookie`-free session round trip all pay for it on every sync.

**Fix:** `src/services/api.ts` already has `uploadFile()` / `uploadContractFile()` and `backend-php/api/upload.php` exists — store the returned URL, never the base64 blob. Resize on the client (canvas, max 600 px, JPEG 0.8) before upload and keep a small thumbnail for the list.

### 2.3 Four parallel bootstrap requests that PHP serializes anyway
[App.tsx:59](src/App.tsx#L59) fires `fetchUsers`, `fetchContracts`, `fetchProjects`, `fetchProperties` in parallel. But [config.php:25](backend-php/api/config.php#L25) calls `session_start()` with PHP's default file session handler, which holds an **exclusive lock on the session file for the whole request**. Four requests sharing one session cookie therefore execute one after another, and each one waits for the slowest earlier request — the parallelism is largely illusory.

**Fix (cheap, high impact):**

```php
// config.php — after reading the user, before any DB work
$user = current_authenticated_user();
session_write_close();   // release the lock; session data already in memory
```

and add a single `/bootstrap.php` that returns `{user, users, contracts, projects, properties}` in one round trip. That removes 3 requests, 3 session-lock waits and 3 TLS/HTTP overheads.

### 2.4 No pagination, and filtering/authorization happen client-side
[contracts.php:96](backend-php/api/contracts.php#L96) returns every row to every authenticated user; [App.tsx visibleContracts](src/App.tsx#L231) then filters by role and [ContractList.tsx:118](src/components/ContractList.tsx#L118) filters by search/status/project in memory. Consequences: the payload includes contracts a sales user must not see, and every keystroke re-scans the whole array.

**Fix:** `GET /contracts.php?page=1&limit=25&q=&status=&project_id=` with SQL `WHERE`/`LIMIT`, and role scoping in the `WHERE` clause. Return `{items, total, page}`.

### 2.5 Missing indexes for the queries actually used
`database_schema.sql` indexes `contract_number`, `serial_number`, `project_id`, `property_id` — but the list orders by `created_at` with no index, and status filtering has none either. Every list request is a full scan + filesort.

```sql
ALTER TABLE contracts
  ADD INDEX idx_contracts_created (created_at),
  ADD INDEX idx_contracts_status_created (status, created_at),
  ADD INDEX idx_contracts_project_created (project_id, created_at);
```

### 2.6 No HTTP caching, no compression, no request timeouts
- [public/.htaccess](public/.htaccess) only does HTTPS + SPA rewrite. Hashed assets are revalidated on every visit because there is no `mod_expires`/`Cache-Control`, and JS/CSS/JSON are not gzip-compressed by the server.
- [api.ts:185](src/services/api.ts#L185) calls `fetch` with no `AbortSignal`. A hung backend leaves `isDbLoading` true forever and the "syncing…" ribbon spinning — indistinguishable from a very slow app.
- API responses are large JSON with no `ETag`, so every manual sync re-downloads the whole dataset.

### 2.7 Correctness bug found during the audit (affects what "performance" means here)
`normalize_contract()` in [contracts.php:14](backend-php/api/contracts.php#L14) never sets `payments`, and `apiService.fetchPayments()` ([api.ts:528](src/services/api.ts#L528)) is **never called**. So after a reload, `contract.payments` is always `[]`:
- the "paid / remaining / progress" KPIs in [ContractList.tsx](src/components/ContractList.tsx#L67) show $0,
- the payment ledger in [PaymentView.tsx](src/components/PaymentView.tsx#L38) shows no receipts,
- `ContractList`'s `totalPaid` reduce and `PaymentView`'s `payments.length` are pure no-ops on real data.

Fix this with an **aggregate**, not an N+1: `SELECT contract_id, SUM(amount) AS paid, COUNT(*) AS receipts FROM payments GROUP BY contract_id` joined into the list response, and load the receipt rows only for the selected contract.

---

## 3. JavaScript payload and startup

### 3.1 Every screen is in the initial chunk
[App.tsx:14-25](src/App.tsx#L14-L25) eagerly imports ContractWizard (95 KB), ContractPrintView (79 KB), ProjectApartmentManager (66 KB), DeveloperGuide (49 KB), ContractList (39 KB), the verification modal (20 KB) and the PDF utility — for a user who lands on the login screen and may never open the print view or the developer guide.

**Fix:** route-level splitting. Roughly half of the 550 KB of app source is not needed for first paint.

```tsx
const ContractPrintView = React.lazy(() => import('./components/ContractPrintView').then(m => ({ default: m.ContractPrintView })));
const ContractWizard    = React.lazy(() => import('./components/ContractWizard').then(m => ({ default: m.ContractWizard })));
const ProjectApartmentManager = React.lazy(() => import('./components/ProjectApartmentManager').then(m => ({ default: m.ProjectApartmentManager })));
const DeveloperGuide    = React.lazy(() => import('./components/DeveloperGuide').then(m => ({ default: m.DeveloperGuide })));
const ContractVerificationModal = React.lazy(() => import('./components/ContractVerificationModal').then(m => ({ default: m.ContractVerificationModal })));
```

Wrap each tab in a `<Suspense fallback>`; keep `ContractList` eager since it is the default tab. Move the PDF stack one level deeper: `import('../utils/pdfExport')` inside the download handler instead of importing `pdfExport` at module scope in the print view.

### 3.2 The QR encoder is in the initial bundle but only used for print/verify
`qrcode` (70.9 KB source + dijkstrajs) is statically reachable from the entry chunk through [ContractPrintView.tsx:27](src/components/ContractPrintView.tsx#L27) → [contractQr.ts](src/utils/contractQr.ts). Lazy-loading the print view and the verification modal removes it from first load. Also prefer `generateContractQRSVG` (`QRCode.toString`) or `qrcode.react` for on-screen codes — the PNG data-URL path runs an extra canvas encode for every contract switch ([ContractPrintView.tsx:155](src/components/ContractPrintView.tsx#L155)).

### 3.3 PDF stack: lazy (good) but heavier than it needs to be
`pdfExport.ts` rasterizes with `html2canvas-pro` ([line 358](src/utils/pdfExport.ts#L358)) and creates the document with `jspdf` ([line 441](src/utils/pdfExport.ts#L441)). jsPDF's own `html()` feature pulls a second, separate `html2canvas` build plus `dompurify` and ~160 KB of polyfills that this code never calls. That is why 1,066 KB of JS ships for a 2-page A4 export.

Options, in order of effort: keep as is (it is lazy, cost is paid only on export); or alias `html2canvas` → `html2canvas-pro` in `vite.config.ts` to drop one copy; or pre-render the deed server-side (mPDF is already named in the deployment docs) and download a ready PDF.

### 3.4 Dead dependencies and dead files
Installed but never imported by shipped code: `motion`, `firebase` (only [googleAuth.ts](src/services/googleAuth.ts), which nothing imports), `@google/genai`, `express`, `puppeteer`, `ts-morph`, `glob`, `dotenv`. They are not in the bundle, but they slow `npm install`, expand the dependency surface and invite accidental imports.

Never imported: [FigmaWorkflowView.tsx](src/components/FigmaWorkflowView.tsx), [GoogleSheetsModal.tsx](src/components/GoogleSheetsModal.tsx), [PaymentSlipModal.tsx](src/components/PaymentSlipModal.tsx), [googleSheets.ts](src/services/googleSheets.ts), and [contractQr.tsx](src/utils/contractQr.tsx) (duplicate of the `.ts` version). Remove or move under an `experimental/` folder.

### 3.5 Fonts: render-blocking, over-provisioned, and one family is fetched for a 10px label
[index.html:14](index.html#L14) loads three families / 13 weights in one render-blocking stylesheet — measured at **327 ms** here, i.e. ~73% of DOMContentLoaded. The stylesheet carries 43 `@font-face` blocks (Amiri 9, Plus Jakarta 16, Vazirmatn 18). Amiri is downloaded on the login screen only because [AttaieLogo.tsx:106](src/components/AttaieLogo.tsx#L106) uses `.font-naskh` for a 10px caption; it belongs to the print deed.

**Fix:**
- Self-host Vazirmatn (400/600/700 + Arabic and Latin subsets) and Plus Jakarta Sans (500/700 only) as `.woff2` in `public/fonts/`; drop the third-party DNS/TLS hop entirely.
- `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the one Arabic face used above the fold.
- Load Amiri inside the print route only (a lazy CSS chunk or a `@font-face` declared in a stylesheet imported by the print view).
- Trim Vazirmatn 300/500/800 if nothing uses them.

---

## 4. React rendering

### 4.1 No memoization anywhere, and App is one giant state bucket
There is not a single `React.memo` in the codebase, and `App.tsx` holds 25+ `useState` values. Every transient update — the toast text ([App.tsx:189](src/App.tsx#L189)), `isDbLoading` toggling on each sync, `isSettingUpDb`, the setup-result modal — re-renders every mounted child, including the 1,685-line print view and the 831-line contract table.

**Fix:** move the toast (and any purely visual flag) into its own component/context so its state changes cannot reach the tree; wrap `ContractList`, `PaymentView`, `ProjectApartmentManager`, `Header` and `ContractPrintView` in `React.memo`; memoize the callbacks passed down in `App` with `useCallback` (currently only `refreshFromDatabase` is) so `memo` is effective.

### 4.2 ContractList recomputes six full passes per render
[ContractList.tsx:63-75](src/components/ContractList.tsx#L63-L75) computes `pendingContracts`, `activeContracts`, `totalValue`, `totalPaid` (nested reduce) and `totalRemaining` on **every** render, outside any `useMemo`; `getStatusCount()` ([line 112](src/components/ContractList.tsx#L112)) then filters the array once per chip (7) and once per `<option>` (11) — 18 more passes. Typing one character in search does all of this plus the filter itself, synchronously, on the main thread.

**Fix:** one `useMemo` producing a `{byStatus, totals}` record keyed on `contracts`; read it in the chips/options. Add `useDeferredValue(searchTerm)` (React 19) so keystrokes stay responsive on large lists.

### 4.3 ProjectApartmentManager filters the whole inventory inside JSX
[line 333](src/components/ProjectApartmentManager.tsx#L333) runs `properties.filter(...)` **per project chip**, and [line 391](src/components/ProjectApartmentManager.tsx#L391) does it again per render for the active project — O(projects × units) on each interaction. Precompute a `Map<projectId, units[]>` once with `useMemo`.

### 4.4 ContractWizard re-renders a 95 KB form on every keystroke
~40 `useState` hooks in one component; installment amounts are recalculated through an effect that calls `setInstallments` ([line 404](src/components/ContractWizard.tsx#L404)), which means every `totalPrice` change triggers a second render pass over the whole form. Split each step into its own memoized component with a single draft object, or derive the scheduled amounts during render (`const scheduled = totalPrice * pct / 100`) instead of storing them in state.

### 4.5 Table has no virtualization or paging
8 columns × up to 9 action buttons per row, no windowing. With a few hundred contracts this is thousands of DOM nodes and dozens of lucide SVG components. Virtualize (`@tanstack/react-virtual`, a small dependency that fits this stack) or paginate 25–50 rows, and extract a memoized `ContractRow`.

### 4.6 Formatting and translation in the hot path
~40 `toLocaleString`/`toLocaleDateString`/`Intl` calls inside render (e.g. [ContractList.tsx:677](src/components/ContractList.tsx#L677)) allocate a formatter each time; `useTranslation`'s `t()` ([i18n.ts:11](src/i18n.ts#L11)) builds a `RegExp` per variable per call. Cache module-level `Intl.NumberFormat`/`DateTimeFormat` instances (one per locale) and resolve `${var}` with string concatenation/replace rather than `new RegExp`.

### 4.7 Print view work happens on the live page
`ContractPrintView` renders every A4 page of the deed into the DOM at once and regenerates the QR on each contract change. Add `content-visibility: auto` + `contain-intrinsic-size` to off-screen `.print-page` blocks (except while capturing for PDF), memoize the QR by `contractNumber`, and share one generated data URL between the verification modal and the print view.

---

## 5. Images and assets

- 19 `<img>` tags have no `width`/`height` and none use `loading="lazy"` or `decoding="async"` ([ContractPrintView](src/components/ContractPrintView.tsx#L718), [ContractWizard](src/components/ContractWizard.tsx#L1043), [GoogleSheetsModal](src/components/GoogleSheetsModal.tsx#L255), [Header](src/components/Header.tsx#L142)). Add intrinsic dimensions (prevents CLS inside the deed) and lazy/async decoding outside the print pages.
- Seed avatars point at `images.unsplash.com` ([initialData.ts:37](src/data/initialData.ts#L37)), adding a third-party origin to the critical path for 150×150 thumbnails. Use local files in `public/`.
- Print/PDF rasterization runs on the main thread at `scale: 2` with a full-document color sanitization pass ([pdfExport.ts:183](src/utils/pdfExport.ts#L183) walks every element and calls `getComputedStyle`) — this is the 1–3 s freeze during export. It is acceptable for an explicit export action; if it needs to be smoother, lower the scale to 1.5, cache the sanitized stylesheet, or move it to a worker with `OffscreenCanvas`.

---

## 6. Deployment / cPanel

Add to [public/.htaccess](public/.htaccess):

```apache
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  # hashed filenames — safe to cache forever
  <FilesMatch "\.(js|css|woff2)$">
    ExpiresDefault "access plus 1 year"
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "index\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
```

Also: enable PHP OPcache (it is off by default on many cPanel accounts and is the cheapest backend win), confirm HTTP/2 is on, and send `Cache-Control: private, no-store` on authenticated JSON (or `ETag` + `If-None-Match` for the bootstrap payload). Without the expires block above, a repeat visitor revalidates 654 KB of JS and 87 KB of CSS on every navigation.

---

## 7. Prioritized roadmap

**Phase 0 — quick wins (≈1 day, low risk)**
1. Remove dead dependencies and unused components (§3.4).
2. `React.lazy` the non-default tabs; lazy-import `pdfExport` inside the handler (§3.1).
3. `mod_deflate` + immutable caching for `/assets` (§6).
4. `AbortSignal.timeout(15000)` in `safeFetchJson` (§2.6).
5. `useMemo` the ContractList aggregates and status counts; `useDeferredValue` on search (§4.2).
6. `React.memo` on the five heavy children; render the toast outside `App`'s main tree (§4.1).
7. Add `width`/`height`/`loading`/`decoding` to the list and wizard images (§5).

Expected: first-load transfer from **183 KB → roughly 85–110 KB**, and no full-tree re-render on every toast/spinner tick.

**Phase 1 — data layer (≈2–3 days)**
1. `session_write_close()` in `config.php` (§2.3).
2. Single `/bootstrap.php` replacing the 4-request fan-out.
3. Pagination + server-side search/status filtering + role scoping in `contracts.php` (§2.4).
4. Kill the N+1 with `IN (...)` batching; lean column set for the list (§2.1).
5. Payments aggregate in the list response; fix the ledger showing $0 (§2.7).
6. Photos through `upload.php`, URLs only, client-side resize (§2.2).
7. The three indexes from §2.5.

Expected: list payload no longer scales with photo bytes; request count 4 → 1; DB queries per page 1+N → 2.

**Phase 2 — structural (≈1 week)**
1. Virtualized/paginated contract table with memoized rows (§4.5).
2. Split `App` state (auth / data / UI) and `ContractWizard` into per-step components (§4.1, §4.4).
3. Self-hosted, subset, preloaded fonts; Amiri only on the print route (§3.5).
4. `content-visibility` on print pages; shared memoized QR (§4.7).
5. Cache `Intl` formatters and simplify `t()` (§4.6).
6. Optional: server-side PDF generation, or a dedicated lazy PDF module with one html2canvas build (§3.3).

---

## 8. How to verify each change

- `npm run lint` and `npm run build` before/after each phase; watch the Vite >500 KB warning disappear.
- Serve the build with `npm run preview` and check Resource Timing (`performance.getEntriesByType('resource')`) for transfer size and request count — that is how the 183 KB / 3-request baseline above was measured.
- Lighthouse against the preview URL (API calls will fail locally unless `VITE_API_BASE_URL` points at the cPanel API; measure the login screen for paint metrics).
- Chrome Performance panel while typing in the contract search with ~1,000 seeded contracts — compare scripting time before/after §4.2.
- `EXPLAIN` the new list query on a populated database; confirm `Using index` instead of `Using filesort`.
- `curl -w '%{time_total} %{size_download}'` per endpoint before/after the bootstrap endpoint and gzip.
- Note: the repository has no automated test runner, so these are manual checks; the flows to re-verify by hand are login, contract create/edit, payment recording, contract list filtering, and PDF export.

---

## 9. What is already good

- The PDF stack is code-split behind dynamic imports; first load does not pay for it.
- Hashed asset filenames make long-lived caching safe (just not configured yet).
- `credentials: 'include'` with a same-origin API, parameterized PDO queries, prepared statements, and 401/403 guards in the endpoints.
- `prefers-reduced-motion` is respected; Tailwind v4 keeps the CSS to 14 KB gzipped.
- Print/PDF export has real fallbacks (image inlining, placeholder, retry at lower scale) and restores the DOM afterwards.
