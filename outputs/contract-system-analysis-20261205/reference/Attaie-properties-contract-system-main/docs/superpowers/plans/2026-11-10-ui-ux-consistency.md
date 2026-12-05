# UX/UI Consistency Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking. This is a proposed design and source-based audit; do not treat it as an approved visual baseline.

**Goal:** Give every tab and dialog one recognizable Attaie format, with readable bilingual content, predictable actions, accessible navigation, and accurate system feedback.

**Architecture:** Keep the existing React/Tailwind stack. Introduce semantic design tokens and shared UI components, then migrate one tab at a time around a common page structure. Separate application chrome from legal print/PDF styling and use the corrected backend contracts from the system implementation plan.

**Tech Stack:** React 19, TypeScript, Tailwind, Lucide, existing Motion and Puppeteer, Vazirmatn, Plus Jakarta Sans, Amiri for legal documents.

**Spec:** [Reliability and interface design](../specs/2026-11-10-reliability-and-interface-design.md)
**Backend dependencies:** [System implementation plan](2026-11-10-system-implementation.md)

## Global constraints

- Keep all seven existing tabs and the current Attaie brand assets.
- Preserve Dari/English, USD/AFN/EUR, legal wording, A4 print layout, and 3x4 photographs.
- Use the shared page format and component rules below on every tab.
- Retain the existing stack; no UI framework replacement or dark-mode scope.
- Use semantic tokens, opaque surfaces, Lucide icons, and existing fonts.
- No success message before a confirmed successful response; no false database or cryptographic claims.
- Do not enforce application typography/density on the legal document itself.

## Review focus

1. Long Dari names, expanded English labels, identifiers, and narrow screens must not hide essential actions (U2/U4/U11).
2. Modal closing, Escape, keyboard focus, and failed async submissions must preserve user work (U3/U6/U9).
3. Mixed currencies, loading, empty, stale, and unauthorized states must never resemble zero balances or success (U5/U10).
4. Switching language must update document direction, local alignment, dates, and accessible names consistently (U2/U11).
5. Screen restyling must leave A4 print/PDF content and geometry intact (U8/U11).

## 1. Audit method and UI/UX Pro Max findings

Reviewed source markup, Tailwind classes, component responsibilities, typography, global CSS, state transitions, modal callbacks, navigation, and localization. This is not a screenshot-based or user-tested audit. Contrast, pixel geometry, focus order, browser overflow, and task completion must be measured during execution. Do not publish an invented numerical usability score.

UI/UX Pro Max local searches performed:

| Search | Verified fit | Decision |
|---|---|---|
| `property management dashboard --design-system` | Teal palette fits; glass/hero/luxury typography fit marketing better than operations | Keep existing brand; reject hero and decorative font recommendation |
| `enterprise operations dashboard --design-system` | Minimalism & Swiss Style explicitly fits enterprise apps/dashboards | Adopt restrained hierarchy, grids, solid surfaces; reject returned landing-page section pattern |
| `dashboard --domain style --rtl=full` | No match | Retried once with explicit minimalism query |
| `minimalism --domain style --rtl=full` | Verified full RTL style match | Use as the product-wide direction, adapted to existing rounded brand |
| `keyboard focus modal --domain ux` | Visible focus and unobscured focus guidance | Apply to dialogs, sticky toolbars, menus, and step navigation |
| `forms state accessibility --stack react` | Controlled form and semantic HTML guidance fit detected stack | Use existing React patterns; do not adopt version-specific APIs merely because returned guidance mentions React 19.2 |

The skill's accessibility, touch, layout, typography, and forms rules inform the requirements below. Palette/font choices below are project-specific proposals based on existing assets, not a claim that every generated recommendation was accepted. No new external design service is required.

## 2. Current UX/UI audit

| Area | Source evidence | User consequence | Priority / owner |
|---|---|---|---|
| Shared styling | `src/index.css:112–161` broadly changes `.bg-white`, radius, shadow, and palette utilities | Unrelated components and print surfaces inherit translucent/blurred styles; visual rules depend on CSS cascade | High, U1 |
| Page hierarchy | Inventory has an h1; Audit uses a small h2 card; Wizard uses a dark hero; Payments starts with a role banner | Each tab feels like a different product; primary purpose is harder to scan | High, U2/U4–U10 |
| Typography | Repeated 9–11px text in inventory metrics, contracts, receipts, and verification; table headers use 0.68rem | Dense financial and operational information is harder to read | High, U1/U4/U5 |
| Navigation | `Header.tsx` uses local tab callbacks, custom dropdowns and a clickable logo div | Browser history/deep links and keyboard behavior need a consistent contract | High, U2 |
| Header/status | Header exposes MySQL labels; App global bar exposes Auto-Setup and technical synchronization wording | Operational tasks compete with deployment controls; mock health can imply real connectivity | High, U2/U10 + S1/S8 |
| Contracts | Repeated role banners, KPI cards, dense filters, status chips, wide table, many row actions | Too many competing levels and small actions | High, U4 |
| Inventory | Separate dark project hero, metric styles, nested sales/commission summaries, independent controls | Context/actions shift location; dense cards need predictable hierarchy | High, U7 |
| Payments | Role notice dominates; totals derive from contract payments; schedule and receipt rows use small type | Important balances are secondary and can become inaccurate after reload | Critical, U5 + S3/S5 |
| Payment form | `PaymentModal.tsx` hardcodes RTL, initializes 10000 and random receipt, calls callback then closes immediately | English layout stays RTL; failures hide entered data; accidental amounts and collisions are possible | Critical, U5/U9 |
| Wizard | Four-step dark header, many local label/control styles, repeated hardcoded Dari helpers | Long form is visually inconsistent and localization incomplete | High, U6 |
| Preview | Application controls and document presentation live together; global print rules affect shared elements | Screen style changes can damage document exports | High, U8 |
| Audit | Client-only events, technical action strings, synthetic IP, no durable history contract | History looks authoritative while disappearing on refresh | Critical, U10 + S7 |
| Modals | Independently authored fixed overlays; labels often lack explicit associations; close controls use small padding | Focus containment, focus restoration, accessible names, and keyboard exit need verification/fixes | High, U3/U9 |
| Verification | Displays `SHA-256 CHECK: OK` without corresponding verification operation | Unsupported trust claim and excessive private information | Critical, U9 + S4 |
| Feedback | Global API DOM toast plus app notifications; status/lock success shown without checking response | Duplicate messaging and false success undermine trust | High, U3 + S1/S7 |
| Direction/localization | Root direction is updated, but dialogs contain `dir="rtl"`, text-right, left/right positioning and hardcoded copy | English and mixed-script content do not consistently follow chosen language | High, U2/U9/U11 |
| Money/date formatting | Dollar prefixes and local formatting spread across views; Contracts adds values across currencies | Misleading totals and inconsistent data scanning | Critical, U4/U5 + S3 |
| Component scope | `FigmaWorkflowView.tsx` is not rendered by App's tab conditions | An unused prototype should not be counted as a migrated tab | Low, U10 |

### Existing strengths to retain

- Attaie logo and a coherent starting navy/teal/brass identity.
- A max-width application shell and responsive grid utilities already exist.
- Existing Dari, English, and legal-document font assets.
- Lucide icons instead of mixed icon packs.
- Reduced-motion override and some global focus styling already exist; refine rather than rebuild without need.
- Contract search, status filters, project context, inventory views, and dedicated print utilities are useful foundations.

## 3. Design system: exact shared format

### 3.1 Page anatomy and responsive rules

```text
Global header: brand | navigation | connection | language | account
Main container (maximum 1280px; centered)
  PageHeader: icon + title/description | one primary action, optional secondary
  Context: breadcrumb, project or contract selection (when needed)
  Metrics: optional 1–4 uniform cards
  Toolbar: search | filters | view controls | result count / reset
  Main surface: table / form / ledger / details / history / document viewport
  Footer: pagination or workflow actions
```

- Main padding: 16px below 640px, 24px at 640–1023px, 32px at 1024px+; vertical padding 24px.
- Section gap 24px; related field/card gap 16px; label/helper gap 8px.
- All page headers align to the same content edges and use the same title height/spacing. Description is optional but occupies no empty reserved row when absent.
- At <640px header actions wrap below title, primary action spans width, toolbar stacks, metrics use one column (two only when content fits at 200% zoom).
- At 640–1023px metrics use two columns; at 1024px+ up to four. Never stretch three metrics into a four-column row with an empty card.
- Keep content order meaningful in DOM; RTL uses logical layout, not CSS reordering that changes keyboard order.
- Wide tables scroll within a named region, not the page. On mobile show critical columns plus Details action, or an equivalent record-card view with the same information/actions.
- Print preview is the allowed wide-content exception: use a labeled document viewport with fit/zoom controls; never force the whole application to A4 width.

### 3.2 Semantic tokens

Define in `src/styles/tokens.css` and map to Tailwind semantic utilities. Values are proposals; measure all actual foreground/background pairs during visual QA.

| Token | Value / meaning |
|---|---|
| `--color-bg` | `#F2F0EA` application canvas |
| `--color-surface` | `#FFFFFF` cards/forms/dialogs, opaque |
| `--color-surface-muted` | `#F8FAFC` quiet sections |
| `--color-text` | `#102A43` primary ink |
| `--color-text-muted` | `#475569` secondary text |
| `--color-border` | `#DBE3E7` decorative separators |
| `--color-control-border` | `#64748B` visible input boundaries |
| `--color-primary` / hover | `#0F766E` / `#115E59`, white text |
| `--color-accent` | `#C78A2C` restrained brass decoration; dark ink text only after measured contrast |
| `--color-danger` | `#B91C1C`, white on destructive buttons |
| `--color-focus` | `#0F766E`, 2px ring with 2px surface offset |
| success | text `#166534`, background `#F0FDF4` |
| warning | text `#92400E`, background `#FFFBEB` |
| info | text `#1E40AF`, background `#EFF6FF` |
| danger | text `#991B1B`, background `#FEF2F2` |
| spacing | 4, 8, 12, 16, 24, 32, 48px |
| radii | controls 8px; cards/dialogs 12px; badges fully rounded |
| shadows | cards none or subtle 0 1px 3px; dialogs one consistent elevated shadow |

Remove global overrides of `.bg-white`, `.rounded-xl`, `.rounded-2xl`, and Tailwind palette utilities only after their consumers are migrated or scoped to an explicit legacy wrapper. No broad find/replace on print styles.

### 3.3 Typography, icons, and motion

- English application: Plus Jakarta Sans. Dari: Vazirmatn. Deed: existing Amiri/Naskh rules preserved.
- Body and input values: 16px, line-height 1.5; tables/secondary descriptions: 14px, line-height 1.5; nonessential metadata: minimum 12px. Do not use 9–11px for operational content.
- Page title: 24px/32px, weight 700; section title: 18px/28px, weight 600; metric value: 28px/36px.
- Numeric amounts use tabular numerals and consistent alignment. IDs/IBAN/email/phone use isolated LTR spans inside either language, with text copying preserved.
- Standard icons: 20px; decorative icons `aria-hidden`; icon-only controls have translated accessible labels.
- Standard controls have minimum 44px height/hit area, including compact icon actions; row actions may look compact but keep hit areas and spacing.
- Color transitions 160ms; modal opacity/transform 180ms; no perpetual pulse to indicate ordinary connection. Respect existing reduced-motion preference; do not add GSAP for this work.

### 3.4 Shared components and contracts

Create focused files in `src/components/ui/` and `src/components/layout/`; avoid a new giant component file.

| Component | Required interface / behavior |
|---|---|
| `AppShell` | `children`, navigation, account/language/status slots; skip link and single main landmark |
| `PageHeader` | `title`, optional `description`, `icon`, `primaryAction`, `secondaryActions`; one h1 per rendered page |
| `SectionCard` | optional h2 title/description/action; consistent padding and border |
| `MetricCard`, `MetricGrid` | label, value, optional description/status; unknown value is an em dash with explanatory text, not zero |
| `Button` | variants primary/secondary/ghost/danger; pending, disabled, size; pending label and double-submit prevention |
| `IconButton` | required `label`; minimum 44px hit area; no tooltip-only accessible name |
| `FormField` | id, label, required, description, error, children; htmlFor/aria-describedby/aria-invalid |
| `SearchInput`, `FilterBar` | visible accessible name, reset, result count, wrapping; filters persist in URL |
| `StatusBadge` | domain and status enums; translated label/icon; text as well as color |
| `DataTable` | semantic caption/headers, row ID, responsive region, loading/empty/error, sort metadata; no UI-only security filtering |
| `EmptyState`, `ErrorState`, `LoadingState` | standard spacing/copy/action; distinguish no records from no matches, forbidden, offline, and stale |
| `Dialog` | title/description, open/onClose, initialFocusRef, dirty/pending guard; focus trap, Escape, restore focus, inert background, body scroll lock |
| `ConfirmDialog` | explicit consequence, Cancel/default safe focus, pending/error feedback; no browser alert/confirm |
| `ToastProvider` | `notify({kind,title,message})`; polite status for success, assertive error only when appropriate, deduplication, dismiss action |
| `ConnectionStatus` | checking/connected/stale/offline/mock with translated text and last successful sync |

Prefer native dialog behavior where supported by the target browsers; implement and test any missing focus behavior rather than assuming the overlay alone is accessible.

### 3.5 Consistent interaction rules

- One primary action per page or workflow step; destructive actions belong in labeled overflow menus or explicit confirmations.
- Do not close a form or clear its values while a request is pending or failed. Disabling Cancel during a non-cancellable commit must be explained; closing the visual dialog must never claim the operation was cancelled if the server may have committed.
- Field errors are adjacent to fields; a submission summary links to invalid inputs and receives focus. Required status is textual, not color-only.
- 401 asks for login; 403 explains access; 409 offers reload/compare; 422 preserves inputs and shows field errors; 5xx/network errors offer retry without duplicate writes.
- Filters have a visible reset action and count. Browser Back restores prior tab/filter/record context. Unsaved wizard changes trigger the same leave confirmation whether navigation comes from tab, browser Back, or Cancel.
- Status badges share one mapping: draft neutral; submitted/info; under_review/warning; rejected/danger; approved/success; signed/info; active/success; completed/success; cancelled/danger; archived/neutral. Locked is a separate icon+label, not a replacement status.
- Show “Connected” and last successful sync to staff; technical database details belong to admin diagnostics.

## 4. Per-tab migration specification

| Tab | PageHeader / primary action | Common content structure | Required behavior |
|---|---|---|---|
| Contracts (`list`) | Contracts / New contract for sales/admin | Per-currency metrics, search/project/status toolbar, table, pagination | Keep role scope, show clear record actions, preserve filters on return |
| Inventory (`inventory`) | Inventory / Add project for admin | Project selector, uniform inventory metrics, optional finance section, filter/view toolbar, units table/cards | Read-only roles see same geometry without mutation buttons; mark unavailable units clearly |
| Wizard (`wizard`) | New contract or Edit contract / step action in footer | Contract/project context, four-step progress, SectionCard fields, review, sticky safe-area footer | Validate before advancing; draft and submit are distinct; preserve input across steps and failures |
| Preview (`preview`) | Contract preview / Download PDF | Breadcrumb/context, status/lock metadata, standardized action toolbar, document viewport | Empty selection gets an actionable state; view/print/download permissions match API; legal A4 stays unchanged |
| Payments (`payments`) | Payments / Record payment for finance | Contract selector, contract-currency metrics, schedule table and receipts table, receipt actions | Use ledger-authoritative totals; admin read-only; show pending/refund/reversal state explicitly |
| Audit (`audit`) | Activity history / no forced primary action | Actor/action/contract/date filters, paginated event list/table | Admin-only durable events, localized action labels, UTC stored/timezone shown, no synthetic IP |
| Developer (`dev`) | Administration & help / no forced primary action | Shared SectionCards for read-only diagnostics, deployment instructions and help | Admin-only technical controls; no database setup mutation; dangerous examples never look like operational buttons |

Dialogs use the same header, field stack, footer, errors, and button placement across Login, Add User, Payment, Payment Slip, Verification, Google Sheets, profile/settings and any project/unit editor found during the browser inventory. If an existing dialog is unused, record that fact rather than spending migration effort on a disconnected feature.

## 5. Implementation tasks

### U1 — Tokens, typography, and isolated print styles

**Files:** create `src/styles/{tokens,components,print}.css`; modify `src/index.css`, `index.html`; add `tests/browser/design-system.mjs`.

- [ ] Capture initial screenshots and DOM measurements with non-sensitive fixtures for each tab at 375, 768, 1024, and 1440px in both languages. Record current print fixtures separately.
- [ ] Implement the exact token, spacing, control, typography, and focus scales above. Set language-specific fonts through root attributes. Preserve existing downloaded/remote font behavior until explicit asset verification.
- [ ] Extract print CSS without changing legal geometry. Replace broad global Tailwind overrides with scoped semantic classes incrementally; maintain a temporary named legacy scope for unmigrated tabs.
- [ ] Add a development-only component fixture page, excluded from production navigation, containing every button/badge/form/card state and long bilingual labels.
- [ ] Verify computed body/input/table sizes, text/control contrast, focus, and reduced motion. Run lint/build, inspect two print exports against baseline, and commit.

### U2 — Common shell, navigation, language, and connection status

**Files:** create `src/components/layout/{AppShell,PageHeader,PageLayout}.tsx`, `src/components/ui/ConnectionStatus.tsx`, `src/hooks/useAppNavigation.ts`; modify `src/App.tsx`, `src/components/Header.tsx`, `src/i18n.ts`, locales.

**Interface:** `AppLocation={tab:AppTab;contractId?:string;projectId?:string;search?:string;status?:string;page?:number}`; `navigate(location:AppLocation):void`. Preserve `verify`/`verifyId` parameters. Use History API and real links; no routing library is required for seven existing views.

- [ ] Test direct link, reload, Back/Forward, selected record, filters, and language changes. Missing/deleted/forbidden record IDs receive an appropriate state rather than selecting an unrelated contract.
- [ ] Build shared page geometry; convert clickable logo div to a named link. Use nav links with `aria-current="page"`; route changes move focus to the new page heading. Implement mobile menu with keyboard and Escape handling.
- [ ] Use root `lang="fa-AF"`/`dir="rtl"` for Dari and `lang="en"`/`dir="ltr"` for English. Replace physical positioning in shell with logical properties. Store only language/non-sensitive view preferences locally.
- [ ] Replace database jargon and pulse indicators with ConnectionStatus. Remove global Auto-Setup; show last successful sync and explicit mock state.
- [ ] Test sticky header doesn't obscure focused controls at zoom; verify 320px layout, both languages, role-specific navigation, and public verification route. Run lint/build and commit.

### U3 — Shared controls, feedback, and dialog foundation

**Files:** create the `ui/` components from section 3.4 and `src/hooks/useMutation.ts`; modify API notification integration in `src/App.tsx`/`src/services/api.ts`; add `tests/browser/components.mjs`.

**Interface:** `useMutation<TInput,TOutput>(run:(input:TInput)=>Promise<ApiResult<TOutput>>)` exposes `submit`, `pending`, and `error`; it does not show success automatically or swallow failure.

- [ ] Implement and exercise button variants, linked labels/errors, badges, cards, loading/empty/error states, and the single toast region in the fixture page.
- [ ] Implement modal initial focus, containment, Escape, dirty-form confirmation, focus restore, background inertness, and scroll lock. Nested confirmation returns focus to the originating dialog.
- [ ] Replace duplicate API DOM toasts with the shared React provider; errors render as text. Add a pending guard and an explicit success-result path for forms.
- [ ] Test keyboard-only dialog/menu actions; failed save remains open with unchanged values; duplicate click calls mutation once; assistive status text reflects progress/result.
- [ ] Run component browser script, unit/lint/build. Commit.

### U4 — Contracts as the reference tab

**Files:** modify `src/components/ContractList.tsx`; create `src/components/contracts/{ContractFilters,ContractTable,ContractMetrics}.tsx`; reuse shared UI; add `tests/browser/contracts-ui.mjs`.

- [ ] Replace multiple role banners and bespoke headers with one PageHeader plus concise permission context when needed. New contract is the only primary page action.
- [ ] Move metrics into uniform cards and group monetary totals by currency; filtered results and metric scope must be labeled consistently.
- [ ] Consolidate search/project/status into FilterBar; desktop chips may supplement but not duplicate the status selector on mobile. Restore filters from URL and offer Reset filters.
- [ ] Standardize table columns: contract/serial, buyer, project/unit, date, value+currency, workflow status/lock, actions. Use Details as the main row action and a labeled overflow for allowed secondary actions. Keep receipt/ledger details out of sales responses.
- [ ] Provide separate loading/no records/no matches/error/forbidden states; pagination defaults to 25 records. If dataset pagination is server-side, define API cursor behavior before claiming scalable pagination.
- [ ] Verify long names, 0/1/100 records, all statuses, mixed currencies, mobile action access, keyboard sorting/filtering, and return from preview. Run lint/build and commit. Obtain a visual review of this reference before applying the format everywhere.

### U5 — Payments and receipt interaction

**Files:** modify `PaymentView.tsx`, `PaymentModal.tsx`, `PaymentReceipt.tsx`, `PaymentSlipModal.tsx`; create `src/components/payments/{PaymentMetrics,InstallmentTable,ReceiptTable}.tsx`; add `tests/browser/payments-ui.mjs`.

**Dependency:** S3/S5 for authoritative DTOs, decimal validation, idempotency, server receipt numbers, and reversal behavior.

- [ ] Use PageHeader, contract context selector, uniform metrics, schedule and receipt cards. Reduce large role notices to short contextual text; admin sees read-only state using the same layout.
- [ ] Format every amount with its contract currency; show collected, outstanding, and total without hardcoded dollars. Do not render a failed load as zero collected.
- [ ] Migrate payment form to Dialog/FormField/Button; empty required amount; selected installment balance helper; date/method fields; server-assigned receipt shown after success.
- [ ] Await async save and preserve state on 409/422/network errors. Confirm reversal with reason and retain original receipt in history. Provide Print receipt only after a persisted receipt exists.
- [ ] Test partial payment/full payment/reversal/reload, empty schedule, no receipts, unsupported permissions, multiple currencies, narrow screens, and failed save/retry. Run lint/build and commit.

### U6 — Contract wizard and validation

**Files:** modify `ContractWizard.tsx`; create `src/components/contracts/{WizardSteps,ContractPartyFields,ContractScheduleFields}.tsx`; add `tests/browser/wizard-ui.mjs`.

- [ ] Replace bespoke hero with shared PageHeader and compact four-step progress preserving the current flow: property, parties, financial schedule, review. Completed/current/error steps have text and `aria-current="step"` where applicable.
- [ ] Use SectionCard/FormField consistently. Labels and errors associate with controls; required fields include a visible indicator. Translate hardcoded operational helper text.
- [ ] Add per-step validation and an error summary; focus first invalid field. Preserve input when going back/forward or when the server rejects submission.
- [ ] Save draft and Submit for review are separate actions. No silent browser-local persistence of buyer identities; any resumable draft must use the authorized server endpoint.
- [ ] Apply one unsaved-changes guard for tab changes, Back, Cancel, and reload warning where supported. Sticky footer respects safe areas and doesn't obscure the last field.
- [ ] Test photo validation/failure, multiple buyers, long names, missing required values, invalid schedules, unavailable apartment conflict, submission failure, and step keyboard navigation. Run lint/build and commit.

### U7 — Inventory and project management

**Files:** modify `ProjectApartmentManager.tsx`; create `src/components/inventory/{ProjectSelector,InventoryMetrics,PropertyFilters,PropertyTable,PropertyCard,ProjectFinanceSection}.tsx`; add `tests/browser/inventory-ui.mjs`.

- [ ] Apply the shared header and project context; replace dark project hero with SectionCard. Place Add project/Add apartment in predictable header/context locations for admin only.
- [ ] Standardize available/reserved/contracted/sold badges, metrics, and list/card view toggle. Every view mode exposes the same essential fields and allowed actions.
- [ ] Keep project finance in a labeled section visible to authorized roles; group currency totals and commissions explicitly. Do not expose private sales ledgers through hidden-but-rendered DOM.
- [ ] Migrate project/unit forms to shared dialog/form components with validation, transaction pending state, and error recovery. Preserve existing floor-pattern generation and tests.
- [ ] Verify no projects/no apartments, long project names, mixed floors, bulk generation conflicts, duplicate serials, read-only roles, and atomic reservation updates from S6. Run existing inventory tests, lint/build, and commit.

### U8 — Contract preview and document actions

**Files:** modify `ContractPrintView.tsx`, `src/components/PaymentReceipt.tsx`, `src/utils/pdfExport.ts` only when required; create `src/components/documents/DocumentToolbar.tsx`; add `tests/browser/preview-ui.mjs`.

- [ ] Wrap document in shared PageHeader/context/toolbar. Group Back, status, Print, Download PDF, and permitted edit/photo actions consistently. Separate screen help from document body.
- [ ] Add fit-width/zoom in a contained viewport for mobile while preserving native document proportions. Announce export pending and failure; disable duplicate export clicks.
- [ ] Keep legal content, signatures, QR, photographs, page breaks, and print-only font sizing independent of app tokens. Ensure shared header/dialog/toast never enters capture.
- [ ] Test no selection, forbidden/deleted contract, long multi-page Dari fixture, failed image, export fallback, A4 printing, receipt printing, and action access at narrow widths. Compare approved document baselines. Run lint/build and commit.

### U9 — All dialogs, authentication, verification, and settings

**Files:** modify `LoginModal.tsx`, `AddUserModal.tsx`, `ContractVerificationModal.tsx`, `GoogleSheetsModal.tsx`, inline settings/profile dialogs in `App.tsx`, remaining project dialogs; add `tests/browser/dialogs-ui.mjs`.

- [ ] Inventory actual reachable dialogs by role. Replace bespoke overlays with Dialog; use the same header/padding/footer/button order and translated close labels.
- [ ] Remove hardcoded RTL from English forms; use logical properties, explicit label associations, password autocomplete semantics, and a named password-visibility toggle. Password managers and paste must work.
- [ ] Retain form data on failed login/user creation; pending controls prevent repeat submission. Show server field errors next to the appropriate input and give retry context.
- [ ] Replace verification's private record details with the public summary from S4 and truthful “Record found” copy. Provide loading/not found/rate limited/offline states; do not present a hash check.
- [ ] Replace alerts/confirm prompts with shared inline errors or ConfirmDialog. Isolate technical API configuration in admin-only settings; warn about unsaved edits before closing.
- [ ] Verify each reachable dialog through keyboard, Escape, backdrop, submit failure, language switch, 320px width, long copy, and focus return. Run lint/build and commit.

### U10 — Audit and Developer tabs

**Files:** modify `AuditView.tsx`, `DeveloperGuide.tsx`, `Header.tsx`, locales; add `tests/browser/admin-ui.mjs`.

- [ ] Audit uses shared PageHeader, filters, SectionCard, pagination, and durable API events from S7. Map event codes to translated labels and expose record links; show time with timezone context. Empty history and failed load are distinct.
- [ ] Developer tab becomes Administration & help with the same header/card/typography format. Separate read-only diagnostics, deployment instructions, and integration help; technical code blocks scroll inside their card.
- [ ] Remove operational auto-database-setup and universal-password instructions from reachable help. Ensure connection tests identify configured environment and don't expose credentials.
- [ ] Restrict both tabs through API and navigation role checks. Direct URL access gets a Forbidden state without private data.
- [ ] Record unused `FigmaWorkflowView` as outside current navigation; remove only with a separate justified cleanup decision, or apply shared primitives if later activated.
- [ ] Test fresh history, large history, filter reset, forbidden direct links, failed diagnostics, long code samples, and mobile width. Run lint/build and commit.

### U11 — Cross-tab validation and release handoff

**Files:** create `tests/browser/ui-consistency.mjs`, `docs/ui-acceptance-checklist.md`; update `SESSION_HANDOFF.md` and design tokens documentation.

- [ ] Exercise every rendered tab and reachable dialog in Dari/RTL and English/LTR at 320, 375, 768, 1024, and 1440px, plus 200% zoom. Use deterministic mock fixtures for visual checks and the staging API for persistence/permissions.
- [ ] Assert one h1/main landmark, shared container edges, matching header/card/control geometry, semantic headings, no page overflow, no obscured critical actions, and correct root language/direction.
- [ ] Check all controls by keyboard, visible focus, menu navigation, modal containment/return, form error announcements, status announcements, and reduced motion. Run a configured accessibility scanner if available and supplement with manual checks; scanner success alone is insufficient.
- [ ] Measure text contrast (4.5:1 normal text, 3:1 large text) and meaningful component/focus contrast (3:1). Treat 44px as this project's control target, not a claim that every target-size rule uses the same threshold.
- [ ] Test long mixed-script names, empty/one/large datasets, missing images, expanded translations, invalid money, slow/offline API, stale state, expired session, permission denial, and conflicting saves.
- [ ] Repeat approved contract/receipt print and PDF comparisons. Inspect actual page count, clipping, legibility, document photos/QR, and exclusion of app chrome.
- [ ] Run `npm run test:unit`, `npm run test:api`, `npm run lint`, `npm run build`, and each new browser script. Save screenshot comparisons and a tab-by-tab acceptance report with known exceptions.
- [ ] Get reference-screen and final application review before release. Update handoff with implemented tokens/components, remaining gaps, backend/API requirements, tested viewport/language/role matrix, and exact revision.

## 6. Task order and definition of done

```text
U1 tokens and print isolation
  U2 shell/navigation
    U3 shared controls/dialogs
      U4 Contracts reference and visual review
        U5 Payments (after S3/S5)
        U6 Wizard (after S2/S6)
        U7 Inventory (after S6)
        U8 Preview (with S9)
        U9 Dialogs (verification after S4)
        U10 Admin tabs (audit after S7)
          U11 complete matrix and release handoff
```

Each tab is complete only when:

- [ ] It uses shared PageHeader, card/toolbar/control/badge/feedback components rather than bespoke equivalents.
- [ ] Its task-specific content remains usable and actions match the server permission matrix.
- [ ] It supports loading, empty, no-match, error, forbidden, pending, and successful states where applicable.
- [ ] English/LTR and Dari/RTL both pass layout and keyboard checks.
- [ ] Financial values are accurate, currency-aware, and stable after reload.
- [ ] It does not introduce new global CSS overrides, tiny operational text, false success, or unsupported security claims.
- [ ] Its print/export regression checks pass if it touches document-related styles or markup.

Planning deliverables are complete when these files are saved and reviewed. Application implementation and visual approval remain future work.
