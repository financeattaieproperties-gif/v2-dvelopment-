# Reference contract system: frontend feature and reliability review

Date: 2026-12-05. Reviewed source extracted from the owner-provided ZIP under `reference/Attaie-properties-contract-system-main/`. Source references below are relative to that directory. This is a static review. No application build, browser render, PHP backend, Google account, hosted service or financial transaction was exercised by this reviewer. The separate `verification-results.json` records isolated supplied unit/date checks; those do not establish UI or backend acceptance.

## What this system is

This is an apartment presale agreement application. Its parties are property sellers, a construction representative and buyers; it is not an employee employment-contract application (`src/types.ts:36-168`). The React application has register, inventory, wizard, document preview, payments, audit and developer-guide tabs (`src/App.tsx:44-45,737-912`). It has three reference roles: Admin, Finance and ordinary User (`src/types.ts:6`). CRM integration should retain the existing CRM roles, Firebase identity, branch boundaries and dashboard visual standard.

## Feature inventory

| Area | Source-implemented behavior | Scope and CRM implication |
| --- | --- | --- |
| Contract register | Contract count, pending/active counts, total collected/remaining, progress rows, status badges, quick status chips, free search and project/status filters (`src/components/ContractList.tsx:61-164,311-365,473-524,584-701`). Search includes contract number, apartment/serial, project, sellers, every buyer name/father/identity/phone. | Useful HR register enhancement. Filtering is in memory; no pagination or server query contract was found in this component. Current aggregate money cards add currencies together and render `$`. |
| Four-stage entry | Project/unit selection; buyers; installments; review/issue. Header permits direct stage navigation (`src/components/ContractWizard.tsx:600-685`). | Adapt the staged interaction to CRM's existing four-step workflow. Required-field and percentage validation must also run at submit and on the server. |
| Project and unit selection | Copies serial, room/floor/direction/area, prices, address and four boundaries. Project parties can be overridden on a property; seller phones/share percentages are stripped (`ContractWizard.tsx:345-402`). | Reuse existing CRM inventory and HR project preparation. The reference permits selecting already contracted units; server availability rules must remain authoritative. |
| Contract identity and dates | Contract number, apartment serial, Gregorian date and derived Afghan Jalali date (`ContractWizard.tsx:108-119,499-558`). | Use CRM-generated identity and validated dates. Reference numbers hardcode `AP-2026` and use client randomness. |
| Parties | Multiple sellers and buyers; construction representative. Fields include full name, identity number, father/grandfather, birth date, permanent/current residences, buyer phone and portraits (`src/types.ts:36-49`; `ContractWizard.tsx:127-244,1020-1097,1101-1388`). | Most fields map to existing CRM snapshots/extended buyer details. Preserve genuine uploaded identity photos and private access. |
| Portraits | Wizard reads buyer images as data URLs; print view crops to 3:4 and uploads; project manager crops party portraits to JPEG (`ContractWizard.tsx:417-427`; `ContractPrintView.tsx:51-98,181-215`; `ProjectApartmentManager.tsx:52-101`). | Crop/preview is reusable. Synthetic portrait selectors/defaults must be removed from production entry. |
| Price and installment editor | USD/AFN/EUR, area times unit price, amount in Persian words, five default installments (50/30/20/0/0), editable descriptions/percentages/due dates and live calculations (`ContractWizard.tsx:251-315,404-415,1447-1643`; `src/utils/numberToPersianWords.ts:66-119`). | Extend CRM only where needed; preserve its cent-based reconciliation. Reference rounds each installment to whole currency units. |
| Clauses and notes | Preloaded standard clauses/note, editable newline-separated terms, review preview and draft/submit buttons (`src/data/initialData.ts:7-22`; `ContractWizard.tsx:121-125,1646-1924`). | A clause library is a useful starting point, but these are static constants rather than a versioned template-management system. |
| Draft and approval screens | Ordinary users submit; Admin can approve directly. Register has Admin approve, lock/unlock and duplicate controls (`ContractWizard.tsx:534-536`; `ContractList.tsx:757-820`). | Reference workflow must not silently replace CRM's direct HR issuance and versioned amendments. Backend authorization deficiencies are covered in `backend-findings.md`. |
| Official document | Two intended A4 pages with logo, serial/date, parties/photos, property details/boundaries, installment table, clauses/note, signature/seal/thumbprint areas and QR (`ContractPrintView.tsx:760-1478`). | Strongest reusable visual reference. It is a property document with blank signature areas, not electronic signature collection. |
| Print and direct PDF | Print styling; separate download action rasterizes each `.print-page`, waits for fonts/images and builds A4 PDF with `html2canvas-pro` and jsPDF (`ContractPrintView.tsx:234-314,403-520,692`; `src/utils/pdfExport.ts:405-523`). | Direct download exists in source. It is an image-based PDF, not selectable text or a digitally signed document. Pagination/overflow must be browser tested. |
| JSON download | Downloads selected contract object as JSON (`ContractPrintView.tsx:316-325,682`). | Optional authorized export; not a complete system backup or restore/import feature. |
| PDF archive attempt | After download, saved contracts upload PDF and replace `signed_contract` metadata, then update the contract (`ContractPrintView.tsx:267-301`). | Generated unsigned output should have a separate category from a genuine signed scan. Archive failure is shown separately from local download success. |
| QR generation and lookup | PNG/SVG helpers and downloadable QR utility; public identifier/URL search checks local state or API, shows status and offers copy/open actions (`src/utils/contractQr.ts:16-113`; `ContractVerificationModal.tsx:52-127`). | Use CRM's opaque token/minimal public payload. Reference identifier-based lookup exposes too much through its API. |
| Payment entry | Finance-only UI, installment/receipt/amount/date/method/notes/actor fields (`PaymentModal.tsx:28-68,107-205`). | Use existing CRM Finance posting/reversal workflow. Payment modal closes before awaiting persistence. |
| Payment ledger | Contract switcher, paid/remaining/progress, installment table and payment receipt actions (`PaymentView.tsx:29-123` and remaining component). | Useful presentation; actual displayed numbers depend on complete contract hydration and durable server reconciliation. |
| Actual receipt route | `PaymentReceipt` automatically invokes browser print and uses an A5 portrait stylesheet (`PaymentReceipt.tsx:7-73`; `App.tsx:172,573,880,933-937`). | This is the receipt component mounted by the application. Verify historical balances before reuse. |
| Alternate rich slip | `PaymentSlipModal` has receipt QR, date/amount in words, running balance, link copy and browser print/Save as PDF (`PaymentSlipModal.tsx:49-109,138-153,373-392,455-472`). | Component exists but no import/mount was found outside its own file. It is not an active integrated feature. Its receipt query parameter is not handled as receipt verification by App. |
| Project/unit manager | Project selection/cards, available/contracted counts, search/status chips, create-project form with sellers/construction party, individual apartment form, return-to-available and start-contract actions (`ProjectApartmentManager.tsx:123-280,318-752,810-1020`). | Map to CRM inventory/project preparation. Do not introduce a second independent project catalog. |
| Automatic floor-pattern inventory | Pure helper validates contiguous nonoverlapping floor coverage, generates serials/units/prices and inherits parties (`src/utils/projectInventory.ts:46-140`). | The helper is covered by supplied tests, but no runtime caller was found in `src` outside tests. Current manager UI creates individual apartments; do not label floor-pattern creation an integrated UI feature. |
| Project finances/commissions | Per-currency project totals, collected/pending, unit status and per-agent table (`ProjectApartmentManager.tsx:181-186,488-590`; `projectInventory.ts:143-240`). | Uses fixed company commission 1.5% of contract value and agent share 10% of company commission. These are source formulas, not owner-approved CRM policy or a payable commission ledger. |
| Audit timeline | Action, actor/role, timestamp, description and IP display (`AuditView.tsx:38-75`). | Runtime events only enter React state (`App.tsx:298-310`). Immutable wording is unsupported by durable behavior. |
| Google Sheets UI | Google sign-in/out, recent spreadsheet list, custom-title creation, export to Contracts/Installments tabs, existing-sheet update confirmation and open/copy result links (`GoogleSheetsModal.tsx:73-198,369-575`). | One-way snapshot export; not bidirectional sync. Backend/integration report documents unchecked writes, stale rows, scopes and privacy issues. |
| Developer guide | API/SQL/cPanel explanatory tabs and diagnostics/API-base configuration controls (`DeveloperGuide.tsx:33-46`). | Operational reference, not an end-user HR requirement. Setup UI does not prove setup works; server setup is disabled. |
| Figma workflow illustration | A separate illustrative component exists (`FigmaWorkflowView.tsx`). | No App/Header integration found. Do not count it as a live workflow or external Figma integration. |

## Frontend defects and incomplete guarantees

### High: save/approve/lock behavior is inconsistent

The main contract save and payment save check API results before changing state (`App.tsx:319-330,523-530`). In contrast, status and lock handlers change React state first, ignore the update result and announce success (`App.tsx:379-456`). Print quick edits call `handleUpdateContract`, which only updates React and shows a photo-success notice; it does not persist (`App.tsx:577-584`; `ContractPrintView.tsx:1582-1588,1649-1658`). These actions can disappear on reload. Clone also exists only in React until explicitly saved (`App.tsx:459-489`).

### High: form validation can be bypassed through stage navigation

The wizard root is a `div`; inputs marked `required` do not receive native form submission validation. Header stage buttons directly call `setCurrentStep(4)` (`ContractWizard.tsx:574-685`). The installments Next button checks 100%, but final save/submit buttons only check `isSaving` (`ContractWizard.tsx:1632-1635,1902-1915`). `handleSubmitContract` constructs and sends data without a full validation pass (`499-574`). Validate all required parties/photos, project-unit relation, availability, dates, positive pricing and reconciled schedule before any final submit; enforce the same rules server-side.

### High: money and payment views can mislead

Installments use `Math.round(totalPrice * percentage / 100)` (`ContractWizard.tsx:266-309,398-409,1556-1566`). This loses cents and can leave schedule totals different from contract price even at 100%. Register KPI cards add unlike currencies and print dollar symbols (`ContractList.tsx:71-76,345-365,677-694`). Project finance summary does separate currencies correctly (`projectInventory.ts:188-240`). Payment modal checks positive amount and contract remainder but not selected-installment balance, and closes before async save finishes (`PaymentModal.tsx:44-68,139-147`). Server reconciliation and canonical balances must be authoritative.

The active A5 `PaymentReceipt` sums every other payment as paid-before, including payments after the selected historical receipt (`PaymentReceipt.tsx:22-29`). The unused slip uses array order for its prior-payment subtotal (`PaymentSlipModal.tsx:67-82`), while App prepends new payments (`App.tsx:550-553`). Neither approach should replace CRM's posted receipt snapshots.

### High: production-looking synthetic defaults

Blank/fresh wizard buyers and parties can start with sample birth dates, residences and Unsplash portraits (`ContractWizard.tsx:43-49,127-244,499-510`). Fresh installment dates hardcode December 2026 and May 2027 (`275-289`); number prefixes hardcode 2026 (`108-113`; `PaymentModal.tsx:31-34`). Project manager preloads invented boundaries and prices (`ProjectApartmentManager.tsx:168-176`). These should be empty/explicit validated values in CRM. The app's business arrays do start empty (`App.tsx:35-50`; `initialData.ts:3-5,24-26`); do not describe every record as mocked.

### High: development API middleware simulates successful results

`vite.config.ts:6-89` intercepts local `/backend-php/api/` routes, reports successful health, returns empty lists/success for users/contracts/projects/properties/payments and returns an Unsplash image for upload. It does not execute PHP or persist changes. It is registered through `configureServer`, so this is specifically a development middleware behavior; the separately deployed PHP API is real source. A Vite demo cannot establish database, upload, login or payment correctness.

### Medium: document fidelity and archival need explicit checks

PDF export is real source but rasterizes page images (`pdfExport.ts:488-518`). Missing/cross-origin images are substituted with a generic photo placeholder (`258-284`); clone CSS fixes page dimensions and hides overflow (`290-385`). Large party lists/long clauses can therefore need more pages or reveal clipping; none was rendered in this review. Download warns when page count differs from two (`ContractPrintView.tsx:259-263`) but does not prove full content is present. An unsigned generated PDF is archived under `signed_contract`, replacing that category's metadata (`267-289`). Keep issued originals, signed scans and amendments as distinct immutable artifacts.

Two same-basename QR modules export different URL behavior: `.ts` uses canonical `PRODUCTION_APP_URL`, `.tsx` uses current browser origin/path (`src/utils/contractQr.ts:16-18`; `.tsx:39-54`). Consolidate to CRM's explicit configured public verification route. No certificate-based digital signing or electronic signature capture was found; printed seals/QR and blank signature boxes do not provide either.

### Medium: localization and accessibility are partial

English/Dari dictionaries and a language switch exist (`i18n.ts:1-24`; `Header.tsx:309-318`). Dictionary values implement the language toggle (`locales/en.ts:196-197`; `locales/dari.ts:196-197`). However wizard stage titles, some defaults and document wording are hardcoded Dari; payment modal is always `dir="rtl"` (`ContractWizard.tsx:600-685`; `PaymentModal.tsx:74-77`). Shared print CSS also forces RTL (`index.css:189-205`). Document assets rely on external Google Fonts (`index.html:14-16`), unlike CRM's self-hosted font policy.

Responsive utilities, focus styling and reduced-motion CSS exist (`index.css:61-65,173-181`). The reviewed modals do not implement a consistent dialog role, focus trap, focus restoration or Escape handling. Their keyboard/mobile/RTL behavior has not been browser tested. Preserve CRM split-rail/light tri-color style rather than copying the reference's dark/emerald shell.

## Recommended adoption boundary

Adapt the field inventory, party tables, official A4 document arrangement, clause editor, searchable register, date/amount formatting and optional export interactions. Implement these over existing CRM HR snapshots, inventory IDs, authenticated private files, current staff permissions and Finance ledger. Do not port the reference's state-only edits, client approvals, loose locks, simulated development API, default identities, public sensitive verification or generic PHP authentication.

The following features are not established by this archive review: legal enforceability; production installation; reliable offline storage/replay; electronic signing; reliable receipt-specific public verification; server-enforced approval/locking; immutable frontend audit; commission payout accounting; integrated floor-pattern UI; automatic Google sync; automated reminders; a complete backup/restore system.

## Required future acceptance checks

- Save/reload equality for every buyer/seller/construction/property/clauses/date field and portrait.
- Stage navigation cannot bypass final/server validation; incomplete drafts are clearly distinguished from issued contracts.
- Schedule sums reconcile exactly in smallest currency units for awkward cents and percentage splits.
- Payment failure retains entered form data and never shows success; balances survive reload and reversal.
- Historical receipt totals remain fixed after subsequent payments.
- Multiple parties, long clauses, large font and missing images render readable complete A4 output; QR scans from the actual PDF.
- Generated original, signed scan and amended documents remain separate with immutable revision metadata.
- English/Dari, RTL/LTR, mobile, keyboard, dialog focus and reduced-motion checks.
- Google export reports partial failures, preserves literal identities/phones, separates currencies and removes only its owned stale rows.

These are proposed implementation checks, not passes claimed for this reference.
