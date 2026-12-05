# Contract system review and CRM HR integration proposal

Date: 5 December 2026. Status: analysis and recommendation; implementation has not been approved or performed.

## Recommendation

Extend the existing CRM HR contract module with the reference system's detailed document, entry tools, register and exports. Keep the CRM's authentication, inventory IDs, branch permissions, issuance transaction, Finance ledger and revision history. Importing the reference application's backend or seven-table database would introduce a second identity and inventory system and weaken several existing controls.

Here, **HR contracts means apartment sale/presale agreements issued by the HR Manager**, as in the supplied archive and the CRM. Employee employment contracts are a different module and are outside this comparison.

The practical target is: an HR Manager selects a closed deal or eligible apartment, reviews prepared parties and boundaries, enters buyers and installments, previews the complete deed, saves a draft or issues it, then prints/downloads the issued version. Finance records, posts and reverses collections through its existing workflow. CEO reads authorized cross-branch summaries. Customers/public QR visitors receive only the permitted projection.

## Evidence and limits

- Reviewed archive: `Attaie-properties-contract-system-main.zip`, 118 entries. SHA-256: `86f0a36daa1cd54fe0ce797dc83adc261b5beb1209d1122f74db3c62a517d6e7`.
- Extracted source: `reference/Attaie-properties-contract-system-main/` in this output directory. Source references below beginning `reference/` resolve there. CRM paths resolve from repository root.
- Backend detail: [backend-findings.md](backend-findings.md). Frontend detail: [frontend-findings.md](frontend-findings.md).
- Current repository HEAD: `8a2b04c0e05c26d009e47551f3d85c0696c38aac`, with substantial pre-existing uncommitted changes. This report evaluates working source, not just that commit.
- Re-ran six supplied reference tests using the workspace TypeScript transpiler and isolated ESM copies: all passed. These cover inventory generation, payment normalization and project finance summaries.
- Compared 2,171 sampled Gregorian/Jalali conversions with Node's Persian calendar: no mismatches. This is a sampled range check, not exhaustive date validation.
- Re-ran 18 existing CRM domain tests covering workflow, contract/payment summaries, historical receipt totals and QR URL construction: all passed.
- Deployment baseline: all 123 saved inputs matched. This is source compatibility evidence, not hosted-state verification.
- No archive dependency installation, full reference build, browser rendering, PHP HTTP/database run, live authentication, Google Sheets write, PDF rendering or hosted mutation was performed in this resumed review. No product code or deployment configuration changed.

## Feature-by-feature mapping

“Present” below means implemented in reviewed source; it does not certify hosted behavior.

| Feature | Supplied contract system | Existing CRM | Recommended CRM work |
|---|---|---|---|
| Projects and apartment inventory | Project CRUD and individual apartments; tested floor-pattern helper is not wired into UI | Existing CEO inventory and unit IDs | Reuse inventory; never create a parallel contract catalog |
| Sellers | Multiple parties, identity, family details, addresses and portraits; project/unit defaults | Project preparation and seller snapshots | Preserve source fields and verify every field survives save/reload and print |
| Construction representative | Party details and portrait | Company/representative preparation and snapshot | Improve document presentation; retain current project linkage |
| Buyers | Multiple buyers, Tazkira, father/lineage, birth date, residences, phone and portrait | Multiple buyers, extended details JSON, private portrait/Tazkira references | Improve validation and full field display; avoid invented default identity data |
| Apartment description | Serial, unit, area, floor, rooms, direction and four boundaries | Existing fields and apartment snapshot | Render from issued snapshot and identify any extra deed text explicitly |
| Price and currency | Per-area price, total, USD/AFN/EUR | Per-area price, agreed total, USD/AFN | Keep negotiated handoff amount authoritative; add EUR only as an explicit cross-client change |
| Contract wizard | Detailed staged entry and preview | Four steps, draft and issue | Expand within current layout; distinguish missing-field errors from server rejection |
| Dates | Gregorian/Jalali tools | Both fields exist, but current issue form sends neither | Add canonical Gregorian input and derived, validated Jalali value |
| Installments | Editable percentages/dates/amounts | Server validates positive percentages totaling 100%, allocates cents exactly | Keep CRM arithmetic; add convenient presets and clear per-row totals |
| Clauses and special notes | Standard clauses, editable clauses, separate note | Editable clauses and notes | Add approved, versioned reusable templates; snapshot chosen text on issue |
| Contract numbering | Contract and apartment serials | Unique agreement serial plus inventory serial | Keep stable identifiers; show document number and apartment serial separately |
| Issuance and approval | Many status buttons and UI locking | HR Manager direct issuance, draft/issued/amended/cancelled | Preserve direct issuance unless owner requests an additional approval workflow |
| Print document | Detailed A4 deed, party tables, words, signatures, stamp areas and QR | Two-page A4 preview and `window.print()` | Adapt document content and pagination; retain CRM dashboard styling |
| PDF download | Browser PDF capture and optional archival attempt | Browser print can save PDF; no dedicated HR download/archive flow found | Add explicit PDF export and separately authorized generated/signed document storage |
| Register | Broad search, project/status filters, counters, payment progress and row actions | Basic contract table | Add server-side search/filter/pagination and currency-separated summaries |
| Collections | Payment modal, ledger and mounted A5 receipt; richer slip component is unused | Draft, post, return, reverse; historical receipt totals | Improve Finance presentation; keep server posting and reversal controls |
| Signed documents and attachments | Categories and public upload URLs | Private image infrastructure; no HR contract-document registry found | Add private contract/revision-bound attachment records and download authorization |
| QR verification | Lookup by contract ID/number/apartment serial | Opaque token and minimal status projection | Keep CRM token privacy; improve verification page presentation only |
| Audit | Timeline UI; events are React state | Server audit events and contract revisions | Add authorized contract history view over durable records |
| Project finance/commissions | Project/currency summaries and fixed-rate commission calculations | Finance summaries; no equivalent contract commission ledger identified | Add reporting separately; configure policy rather than copying rates |
| Google Sheets | Sign-in, create/select spreadsheet, Contracts/Installments export | No corresponding HR integration found | Optional, audited one-way export with explicit field/branch filters |
| JSON export | Contract JSON download | No equivalent HR control found | Optional permissioned export; exclude private URLs/tokens from general exports |
| Localization | English/Dari dictionaries and RTL | English/Dari and RTL; several HR labels remain hardcoded English | Complete HR translation coverage and print/date/number formatting |
| Offline behavior | No durable contract store or mutation queue | CRM has its own synchronization infrastructure | Do not claim the ZIP adds offline contracts; define that separately if required |

## Existing CRM behavior to retain, with precise limits

`apps/staff/src/components/HrContractsWorkspace.tsx:163` sends contract issuance through existing callbacks. The four-step flow, draft resume and print preview already exist at lines 461, 793 and 816. `HrProjectPreparation.tsx:9` stores seller, company and apartment-boundary preparation.

`staff-service/src/Completion.php:244` restricts issuance to `manager`, checks the project's branch, locks project/apartment records, checks availability and existing issued agreements, snapshots parties/apartment, creates buyers/installments, and marks inventory sold only on issuance. Service writes use the transaction/idempotency wrapper in `staff-service/src/App.php:453`. These controls should remain authoritative.

`Completion.php:269` allows versioned amendments of **clauses and notes only**, retaining a revision snapshot and reason. It does not provide unrestricted edits to buyers, property or financial schedules after issuance. A future correction workflow for those fields must be designed explicitly.

`CompletionRules.php:12` allocates installment amounts in integer cents and reconciles the last installment to the total. `Completion.php:289` persists Finance deposit states and balance changes. `packages/staff-contracts/documents.mjs:15` distinguishes historical receipt totals from live balances.

Finance currently uses the same `finance_manager` role for drafting and approval. There is no separate-person prohibition visible in the reviewed posting path. Preserve its approval states; do not claim it already enforces independent maker/checker approval. A two-person policy would be an additional requirement.

Public verification at `staff-service/src/App.php:128` returns serial, status and amendment version. Preserve that minimal response. Existing private image endpoints provide authentication and role controls, but portrait/Tazkira download access is broad for Manager/CEO roles (`Completion.php:168`). New contract attachments need explicit object/branch checks; existing private storage alone does not establish that boundary.

## Defects in the reference to exclude

1. **Public disclosure:** `reference/backend-php/api/contracts.php:71` allows unauthenticated single-contract lookup and returns full contract information, not just authenticity status.
2. **Weak write authorization:** ordinary authenticated users can modify/delete arbitrary contracts; server code lacks branch, owner, lock and transition enforcement (`contracts.php:4`, `:204`). UI restrictions cannot replace server checks.
3. **Broken reload:** installment snake_case fields are not fully hydrated into UI fields, paid amounts are omitted, and contract payment arrays remain empty (`contracts.php:60`; `reference/src/services/api.ts:67`; `reference/src/App.tsx:64`).
4. **Lost financial state:** payment insertion does not update persisted installment balances. React adjusts them temporarily (`payments.php:36`; `App.tsx:523`).
5. **Lost entered fields:** clauses note, realtor details, attribution and template version are emitted by the wizard but missing from SQL/write mappings (`ContractWizard.tsx:538`; `contracts.php:133`).
6. **Destructive schedule replacement:** full contract updates delete and recreate installments without version or paid-schedule protection (`contracts.php:243`). PDF archival invokes a full contract update, so it must not be ported as a harmless document-only operation.
7. **Browser-only inventory state:** contract save changes apartment availability in React without corresponding transactional inventory protection (`App.tsx:365`).
8. **Non-durable audit:** the timeline reads React-only events despite immutable wording (`App.tsx:298`).
9. **Public documents:** reference uploads produce public URLs; PDF checking relies on extension and lacks an explicit application size limit (`upload.php:18`).
10. **Misleading development checks:** `reference/vite.config.ts:6` installs development middleware returning success/empty arrays and a stock upload image. A successful Vite interaction would not prove PHP/MySQL persistence. This is distinct from the production PHP implementation.
11. **Export reliability:** Sheets writes do not all check HTTP status; existing-sheet updates can leave stale rows, target unrelated tabs, mislabel currencies and interpret formula-like strings (`reference/src/services/googleSheets.ts:266`, `:369`, `:399`).
12. **Archive mismatch:** nested `backend-php/api.zip` is older than source for sales-agent persistence and project batch creation. `dist.zip` contains frontend output, not a complete PHP/database installation.
13. **Frontend validation and defaults:** wizard headers bypass required-field/percentage gates; individual installments round to whole units; fresh party fields can contain synthetic identities/portraits and fixed dates (`reference/src/components/ContractWizard.tsx:127`, `:404`, `:600`, `:1902`).
14. **Receipt history and unsaved edits:** the mounted A5 receipt treats every other payment as an earlier payment, including later collections (`reference/src/components/PaymentReceipt.tsx:22`). Quick print edits and duplicate contracts can remain only in React (`reference/src/App.tsx:459`, `:577`).

Detailed source evidence and additional qualifications are in the specialist reports. These findings are static observations, not a hosted penetration test.

## Proposed user workflow

1. **Prepare project:** CEO maintains inventory. HR Manager prepares sellers, representative and four boundaries for the selected project.
2. **Choose deal/unit:** HR opens the pending handoff queue or selects an eligible unit. Display agreed price, responsible sales advisor and inventory state.
3. **Enter parties:** Add all buyers, identities, residences and private photos. Pull sellers/company from preparation. Show exactly which fields will appear on the deed.
4. **Enter terms:** Select Gregorian date, display derived Jalali date, choose approved clause template, add permitted notes and compose positive installments totaling 100%.
5. **Review:** Show the complete document, missing requirements, exact totals and printable preview. Drafts remain clearly marked and cannot pass public verification as issued.
6. **Issue:** Server rechecks branch, inventory, current version, file references and totals in one transaction. Retry must not create duplicate agreements. Preserve stable identifiers and connect finalized drafts to the resulting agreement.
7. **Deliver:** Download/print the exact issued revision. Store generated copies separately from wet-signed scans. Record document version, digest, actor and time.
8. **Collect:** Finance posts or reverses deposits against the issued schedule. Print receipts from stored posting totals. Show outstanding and overdue balances from authoritative data.
9. **Amend/report:** HR uses a reasoned revision for allowed changes. CEO/Finance see their permitted summaries. Exports apply the same filters and privacy rules as the UI.

Suggested screen arrangement within UI Variant 1:

```text
HR Contracts
  Pending handoffs | Contract register | Project preparation
  Search [serial / buyer / unit]   Project [All]   Status [All]
  Contract | Project / unit | Buyer | Total + currency | Paid | Status | Actions

  Selected contract
  Details | Document preview | Installments | Attachments | Revision history
  Save draft / Issue          Print / Download PDF          Amend
```

This is a proposed information layout, not a new visual design selection. Retain the existing split rail, logo blue/green/slate, DM Sans/Tajawal, responsive drawer, keyboard access and RTL foundations.

## Proposed implementation sequence

### 1. Correctness and document field contract

Document every required field and its source: project preparation, selected inventory snapshot, handoff agreed value, entered buyer, approved template or server metadata. Add save/reload equivalence checks before expanding presentation.

Resolve existing date wiring: the shared issue type exposes date fields (`packages/staff-contracts/types.ts:583`), but HR's callback payload omits them and PHP defaults Jalali to an empty string (`Completion.php:257`). Also snapshot project display name/code and office/template information: current `contractDto()` reads project name/code from the live project (`Completion.php:281`), so the whole printed document is not yet independent of later project edits.

Review private file branch checks and issuance retry behavior in the same phase. Preserve current Manager direct-issue authority and amendment restrictions.

### 2. Document and templates

Extract reusable CRM document rendering from the workspace, then add the reference's useful party tables, complete identity/address fields, monetary words, construction details, boundaries, clauses, notes and signature/thumbprint/seal areas. Keep seller phone/share rules explicit rather than silently deleting stored data.

Add a template identifier/version and immutable rendered content snapshot. Later template edits must not change issued agreements. Two A4 pages may be the normal case, but many buyers, long addresses or many installments must overflow cleanly into numbered continuation pages. Do not shrink text indefinitely to force two pages.

Provide dedicated Print and Download PDF actions. Prefer native browser print where adequate; evaluate a PDF library only against the actual RTL, fonts, images and pagination requirements. Missing identity images or fonts must produce a visible failure rather than silently substituting placeholders on an issued document.

### 3. Register and authorized history

Add search, project/status/date filters, pagination, empty/error/loading states, payment progress and currency-separated totals. Current workspace loads at most 100 contracts (`Completion.php:50`); adding client-only search would miss older agreements. Extend the existing staff API with scoped queries and counts.

Add contract/revision history based on durable server audit and revision records. Expose permitted actions for current state. Do not copy the reference's unrestricted delete/unlock controls.

### 4. Private contract documents

Add a registry for generated PDFs, signed scans, deeds and supporting documents, bound to contract ID, revision, category, private file ID, MIME/size/digest, uploader and creation time. Extend upload purposes and authorization deliberately; current generic HR uploads cover images, not signed contract PDFs.

The PDF-download action must not issue a general contract PUT or rewrite installments. Use a document-specific write with retry/idempotency protection. A generated PDF is not a signed agreement merely because it exists.

### 5. Finance reports and optional exports

Add project/agent summaries from issued agreements and posted/reversed deposits. The reference uses company commission 1.5% and agent share 10% of that commission (`reference/src/components/ProjectApartmentManager.tsx:547`). These are reference calculations, not owner-approved CRM policy. Rate basis, effective date, refunds and payout approval need explicit decisions before commission accounting.

Add optional authorized Sheets export after core workflow passes. Use explicit owned tab IDs/ranges, literal text writes, checked responses, token-expiry handling, currency columns and removal of stale rows only within the export's owned range. Record actor, filter and export time. It remains an export, not the CRM database or a two-way sync.

## Technical change map

| Layer | Reuse | Proposed additions |
|---|---|---|
| Staff UI | `HrContractsWorkspace.tsx`, `HrProjectPreparation.tsx`, `FinanceWorkspace.tsx`, document CSS | Focused document renderer, template picker, scoped register controls, attachment/history panels, PDF action |
| Shared contracts | `packages/staff-contracts/types.ts`, `workflow.mjs`, `documents.mjs` | Versioned document metadata, list query/result types, attachment/export projections |
| Client API | `apps/staff/src/api.ts` | Scoped list/detail/history/document methods; preserve existing authentication and error handling |
| PHP | `staff-service/src/Completion.php`, `App.php`, `CompletionRules.php` | Field validation/snapshot completeness, list/detail/history, contract-bound private document routes |
| Database | Existing `hr_contracts`, buyers, installments, revisions, `fin_deposits`, private files and audit | Only missing snapshot/template/document fields or relations; no replacement seven-table schema |
| Deployment | Current compatibility baseline and manual incremental workflow | Matched frontend/private PHP plus narrowly targeted additive migration if required |

Existing authoritative endpoints remain `POST /staff-api/v1/hr/contracts`, `POST /staff-api/v1/hr/contracts/{id}/amend`, the Finance deposits route and minimal verification route. Proposed additional list, history and document endpoints must be finalized against existing routing before implementation; they do not exist merely because this report recommends them.

Any migration must preserve agreement IDs/serials, inventory relationships, buyers, schedules, receipts, revisions, uploads, settings and Firebase UID mappings. Provide both fresh-schema and missing-only upgrade paths. Do not import the archive's setup/users/sample data. Register compatible schema definitions through the current reviewed catalog process if automatic startup is included; it does not replace migration design or hosted-state checks.

## Acceptance matrix for future implementation

All rows below are **not tested for a new implementation**. They define the acceptance work; the source and limited domain checks above are not substitutes.

| Area | Required evidence |
|---|---|
| Parties | Every entered field and photo survives save, reload, resume, issue and revision printing |
| Identity and branches | Wrong-role, inactive-account, cross-branch and direct API attempts fail for records, files and exports |
| Issuance | Concurrent requests cannot issue twice for a unit; network retries do not duplicate contracts |
| Money | 100% validation, cent-level reconciliation, negotiated total/currency and large schedules remain correct |
| Drafts | Draft watermark, resume conflict handling, no issued QR response and no accidental inventory sale |
| Snapshots | Later project/party/template edits do not rewrite an issued document; prior revisions remain retrievable |
| Finance | Posting survives reload; overpayment/stale version rejected; reversal correct; historical receipts unchanged |
| Documents | Private downloads enforce scope; MIME/size checks; unsigned/generated and signed categories distinct |
| QR | Public response excludes buyer identity, photos, addresses, prices, payment and private-document details |
| Printing/PDF | English/Dari, Tajawal, RTL, long names, multiple parties, many installments, page breaks and failed assets |
| Register | Older records beyond first 100 can be searched; filters/counts/pagination stay consistent and scoped |
| Exports | Literal IDs/phones, no formula evaluation, currency separation, write failures and stale-row handling |
| Devices | Desktop, tablet, narrow mobile, keyboard-only interaction and print dialogs/PDF download behavior |
| Deployment | Disposable V2 migration rehearsal, matching builds, private paths and post-upload authenticated checks |

## Decisions still needed before implementation

These do not block this analysis. They affect a future design and should not be guessed as business policy:

- Which clauses, office details and official document wording are approved; who may change templates.
- Whether to retain the current direct HR issuance or add another approver.
- Whether broader corrections to issued buyers/prices/schedules are allowed and what approval/reversal process applies.
- Whether EUR, additional payment methods, two-person Finance approval, commissions and Sheets export are required in the first release.
- Whether “same as the ZIP” means exact deed styling or equivalent content within existing branding. Dashboard UI Variant 1 remains the repository default.

Recommended first delivery: complete saved fields and dates, versioned deed/template rendering, reliable Print/PDF, and the searchable register. Then add private signed documents and optional reports/Sheets. This delivers the reference's useful contract experience while preserving the CRM's existing business workflow.
