# Reference contract system: backend, integrations and archive review

Date: 2026-12-05. Scope: static review of extracted reference source, SQL, service clients, audit/Sheets UI and nested archives. No reference PHP, setup script, database operation, network request or Google export was executed. Findings describe source behavior; hosted behavior was not tested. File paths below are relative to `reference/Attaie-properties-contract-system-main/`.

## Actual architecture and data model

- React 19/Vite 6 application calls standalone PDO/MySQL PHP files. Browser requests include PHP session cookies (`src/services/api.ts:200-206`). This is a separate authentication design from the existing CRM's staff Firebase identity and role/branch model.
- `src/types.ts:6` defines only `admin`, `finance` and `user`. It has no branch identity or CRM department model.
- Seven tables: `users`, `projects`, `properties`, `contracts`, `installments`, `payments`, `audit_logs` (`backend-php/database_schema.sql:16-179`). `schema.sql` and `database_schema.sql` are byte-identical.
- Project data includes name/code/address/description/logo, reusable seller-party JSON and construction-responsible-party JSON. Apartment data includes serial, apartment number, rooms, floor, direction, area, four boundaries, prices, party overrides and availability status (`src/types.ts:36-80`; SQL:35-77).
- Contract data supports multiple buyers and sellers, identity portraits, Gregorian/Jalali dates, project/apartment snapshots, sales agent, pricing, installments, clauses, documents, workflow status and approval/locking metadata (`src/types.ts:128-168`; SQL:82-120).
- Currencies: USD, AFN, EUR. Payment methods: cash, bank transfer, cheque, other (`src/types.ts:32-34`).
- Installments have sequence, description, percentage, date, scheduled amount, paid amount and pending/partial/paid/overdue status (`src/types.ts:82-92`). Payments have receipt, amount/date/method, optional installment, recorder and notes (`src/types.ts:94-105`).
- Contract document categories include seller/buyer IDs, deed, signed contract, payment receipt and photo (`src/types.ts:107-115`). Documents are JSON metadata, not a separate file table with access grants.
- SQL has unique user email, project code, apartment serial, contract number and payment receipt. Contract property ID is only indexed; no one-active-contract-per-apartment constraint exists (`database_schema.sql:115-119`).
- Foreign keys cascade project deletion to apartments and contract deletion to installments/payments; deleting a project or apartment nulls contract foreign IDs while JSON snapshots survive (`database_schema.sql:219-224`). There is no payment.installment_id foreign key in the supplied constraint list.

## API inventory and effective authorization

| File | Capability | Effective source authorization |
|---|---|---|
| `users.php` | Login; list users; create/upsert user | Login public. List any authenticated account. Create/upsert Admin (`users.php:23-66,84-108`). |
| `auth.php` | Restore session; logout | GET requires a session; DELETE destroys current session (`auth.php:4-23`). |
| `projects.php` | Read/create/update/delete projects; create project and units transactionally | Read authenticated. Writes Admin (`projects.php:4-8,39-137`). |
| `properties.php` | Apartment CRUD; read by project/ID | Read authenticated. Writes Admin (`properties.php:4-8,14-40`). |
| `contracts.php` | Read/create/update/delete contract; nested installment save | Single-ID/number/serial GET public. Listing authenticated. Every write allowed to Admin or ordinary User (`contracts.php:4-12,69-105`). |
| `payments.php` | Read/create/edit/delete payments | Every authenticated user may read every payment. Admin and Finance may write (`payments.php:4-8,14-32`). |
| `upload.php` | Images and PDF upload | Any authenticated user (`upload.php:3-4`). |
| `health.php` | Connection check | Reference diagnostic endpoint. No production checks executed. |
| `setup_database.php` / `init_database.php` | Historical schema setup/seeds | Source exits with 404 at lines 11-13. Alias delegates to it. Auto-setup UI is present but currently disabled server-side. |

Sessions have HttpOnly, SameSite=Lax and conditional Secure cookies; login regenerates session ID (`config.php:19-25`; `users.php:51`). Login accepts password hashes and legacy plaintext, then upgrades plaintext (`users.php:35-47`). This should not replace CRM Firebase authentication. `current_authenticated_user()` trusts the saved session object rather than reloading a current role from the users table (`config.php:60-63`), so role changes are not immediately authoritative for existing sessions. No login throttling or CSRF token verification was found in reviewed API source.

## Critical and high-impact defects to exclude from CRM

### 1. Public QR lookup returns complete sensitive contract content

`contracts.php:71-85` accepts database ID, contract number or apartment serial without requiring authentication. It selects `*`, expands installments and returns the whole normalized object. This contains names, identity numbers, addresses, portraits, price and documents. This is more than an authenticity confirmation. Use the CRM's opaque verification token and minimal public status response; keep full details authenticated and branch scoped.

### 2. Client ownership and locking are not server controls

The list API returns all contracts to any session (`contracts.php:91-105`). Ordinary users can POST/PUT/DELETE any ID (`contracts.php:4-12,204-318`). There are no branch, record-owner, locked-status or valid-state-transition checks. Client-side `visibleContracts` filters by user IDs or name substrings (`src/App.tsx:240-256`), but the server already sent the full dataset. A normal user may submit approval and lock metadata in the body; the API accepts it. Do not import these role or approval semantics.

### 3. Payment persistence does not reconcile installments

Payment POST only inserts a payment row (`payments.php:36-53`). It does not update `installments.paid_amount`, derive installment status, update contract status, validate positive amounts/overpayment, validate installment ownership, or run a ledger transaction. PUT and DELETE directly change or remove historical payment rows (`payments.php:60-98`). Actor name comes from the request, not the session (`payments.php:51`).

The application temporarily changes installment balances in React after POST (`src/App.tsx:523-561`). These changes are not sent to a persistent installment endpoint. A reload loses the React-only reconciliation. Preserve the CRM Finance maker/checker, posting/reversal, server balance calculations and immutable receipt trail.

### 4. Contract hydration breaks schedule and financial views

`load_contract_relations()` selects snake_case fields and omits `paid_amount` (`contracts.php:60-63`). It never loads payments. `normalizeContractForUi()` converts camelCase values only (`api.ts:67-79`), so `scheduled_amount` becomes UI `scheduledAmount=0`; sequence/date remain snake_case; paid amount defaults to zero; contract payments become `[]`. Top-level `fetchPayments()` separately normalizes payment rows but `refreshFromDatabase()` only saves them in a separate state (`App.tsx:64-102`). It does not attach them to each contract. Reopening a saved contract can therefore display empty or incorrect financial totals.

### 5. Important user-entered contract fields are not persisted

Wizard output contains `clausesNote`, realtor name/phone/office, creator/assignee IDs/names and template version (`ContractWizard.tsx:538-559`). The SQL and contract insert/update lists have no corresponding columns (`database_schema.sql:82-120`; `contracts.php:133-175,211-242`). These fields survive only in the current React object and disappear after reload. Ordinary-user visibility relies on creator/assignee fields, so saved contracts can disappear from the ordinary user's filtered list after reload.

`created_at` and `updated_at` are also not mapped to camelCase in PHP contract normalization. Documents and clauses arrays do persist; the separate clauses note does not.

### 6. Full edits erase/recreate the installment schedule

PUT executes `DELETE FROM installments WHERE contract_id = ?` then reinserts the submitted schedule (`contracts.php:243-260`). It has a transaction, but no concurrency/version guard or protection for installments with payment references. `paid_amount` is not reinserted. A full update used for approval or lock toggling can rewrite the entire schedule. Existing payments have no installment foreign key to prevent dangling references. Preserve CRM immutable issued snapshots and versioned amendments.

### 7. Apartment state changes only in the browser

After save, `App.tsx:365-372` sets apartment status to `contracted` in React. Contract POST does not update or lock the apartment row. There is no transactional double-sale prevention or check against another active agreement. A draft also triggers the local status change. Use the CRM's server issuance transaction and inventory lock rather than this behavior.

### 8. Some actions show success before persistence is confirmed

Approval/status and lock handlers update React first, await `updateContract`, ignore its return value, then report success (`App.tsx:379-456`). Add-user code similarly ignores save failure and may append the new user locally (`App.tsx:156-165`). Main contract save and payment recording do check success before changing local state (`App.tsx:319-330,523-530`). Do not describe the reference as uniformly reliable or offline-first.

### 9. File access and upload validation need redesign

Uploads go to `../uploads/` with public canonical URLs (`upload.php:18,34-44`). All authenticated roles may upload. Images use `getimagesize`; PDF validation is only the filename extension, because `.pdf` is assigned a presumed MIME (`upload.php:26-39`). No explicit application file-size limit, private download authorization, parent-contract scope or category enforcement exists. Public `.htaccess` disables indexing and PHP execution, but does not make uploaded documents private. Use CRM private storage/downloads with ownership/branch checks, MIME/size validation and document metadata.

## Audit: displayed feature versus durable behavior

- Audit table exists and a disabled setup path contains an initialization log (`setup_database.php:341-346`).
- Runtime audit events only use `setAuditLogs` (`App.tsx:298-310`), with a hardcoded IP string. They are not sent to an audit endpoint or read from MySQL.
- `AuditView.tsx:38-43` describes logs as immutable; actual displayed events disappear on reload. There is no append-only API, hash chain or tamper evidence in reviewed runtime source.
- The UI supports event action/name/role/time/details/IP timeline (`AuditView.tsx:55-75`). Recreate that useful view over the CRM's authoritative server audit records.

## Google Sheets: actual scope and limitations

- Separate Google sign-in uses Firebase Google provider, acquiring OAuth access token (`googleAuth.ts:58-68`). This is export authorization, distinct from the PHP login. It requests Drive full/read/file scopes plus Sheets full/read scopes (`googleAuth.ts:16-21`). Token is memory-only and no refresh flow is present (`googleAuth.ts:31-32,80-92`).
- Modal signs in/out, lists up to 15 recent spreadsheets, creates a new spreadsheet with a custom title, or asks confirmation before updating a selected existing spreadsheet (`GoogleSheetsModal.tsx:87-198,539-568`; `googleSheets.ts:129-145`).
- New export has two RTL tabs: Contracts (20 columns) and Installments (8 columns), frozen header rows, colored headers and Persian labels (`googleSheets.ts:21-53,165-197,219-263`). Contract rows include numbers/dates/project/unit/floor/rooms/area/total/paid/remaining/status/buyer identity and phone/sellers/construction representative/verification URL (`googleSheets.ts:82-123`).
- This is one-way snapshot export/update. No Sheets-to-CRM import, scheduled sync, conflict resolution, separate payment ledger worksheet or authoritative Google backup is implemented.
- Sheet creation/metadata requests check `res.ok`; formatting and all data writes do not. Function can return `success:true` after failed writes (`googleSheets.ts:266-344,399-440`).
- Existing-sheet sync writes into the first two sheets regardless of their intended names, never clears stale trailing rows, and omits installments if no second tab exists (`googleSheets.ts:369-370,399-431`). Re-exporting fewer contracts can leave old personal records visible.
- Headers label amounts USD even though contract currency can AFN/EUR (`googleSheets.ts:30-33,48-49`; `types.ts:34`). Rows sum `c.payments`, which are absent after contract reload due to API hydration above (`googleSheets.ts:89-90`).
- Data writes use `USER_ENTERED`; identity strings beginning with formula markers can be interpreted as Sheets formulas (`googleSheets.ts:307,323,401,418`). Future export should preserve literal text and phone/ID formatting. Treat this as a source-identified hazard, not an exploit test.
- CRM integration should export only the actor's authorized branch/field projection, use least-required Google scopes, check each write, handle token expiry, target explicit tab IDs, clear only its owned range, and record export actor/filter/time.

## Archive and packaging consistency

- Nested `backend-php/api.zip` contains the same 11 PHP filenames as the source API folder. `auth.php` differs only in line endings. Source `contracts.php` adds sales-agent persistence compared with nested ZIP. Source `projects.php` adds transactional project-plus-apartment batch creation and validation; nested ZIP lacks it. Uploading nested API ZIP therefore loses source features.
- `dist.zip` contains a compiled frontend, CSS, logo, HTML, uploads rule and lazy PDF-related bundles. It has no PHP backend or SQL. Main JS references PHP login/auth/setup and the canonical contract subdomain. Its presence does not establish that it was rebuilt from this exact source revision.
- Public `uploads/.htaccess` in source and nested dist differ in line-ending size; no hosted deployment was checked.
- API production default and generated public file URLs are hardcoded to `https://contract.attaieproperties.com` (`api.ts:14-32`; `upload.php:42`). LocalStorage may override API base (`api.ts:17-42`). Porting these files unchanged would point CRM activity at a separate service.
- Runtime app starts with empty arrays and restores PHP session before loading APIs (`App.tsx:35-50,117-129`). No local contract database or durable offline mutation queue was found. LocalStorage is used only for API-base override. `initialData.ts` business arrays are empty. The current source should not be characterized as a local demo fallback.
- Auto-setup is explicitly disabled (`setup_database.php:11-13`). Historical seed code and manual SQL include reference user records; do not import them into CRM. Preserve existing V2 accounts, IDs, data and Firebase mappings.

## Integration recommendation

Adapt the reference's contract fields, staged entry, print document, installment editor, verification UI, useful register filters and optional Sheets exporter. Reuse the existing CRM authentication, branch-scoped service, HR issuance rules, immutable snapshots, versioned amendments, Finance approvals and private file access. Do not replace CRM services/schema with these seven generic tables. Extend CRM tables additively only for genuinely missing fields, with fresh-install and existing-install migration paths.

Acceptance should include save/reload equivalence for every field; buyer/seller photos and notes; schedule cents/100% reconciliation; concurrent issuance; denied cross-branch reads/writes; locked-document amendments; posted payment balance after reload; reversal; public QR privacy; private downloads; and Sheets write/error/stale-row behavior. These are proposed future checks, not tests run in this review.
