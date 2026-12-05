# System Reliability and Security Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking. Do not start implementation until the proposed specification is reviewed.

**Goal:** Repair authorization, persistence, accounting, workflow integrity, and deployment reliability without replacing the existing application.

**Architecture:** Keep PHP endpoints thin and move authorization, serialization, workflow, money, and audit rules into focused PHP services. Define explicit camelCase API models in TypeScript and reconcile frontend state from authoritative responses. Apply versioned MySQL migrations before switching clients to the new endpoints.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind, PHP 8.1+, PDO, MySQL, Node test runner with tsx, existing Puppeteer.

**Spec:** [Reliability and interface design](../specs/2026-11-10-reliability-and-interface-design.md)

## Global constraints

- Follow repository AGENTS.md and the linked specification, including the complete role and workflow matrices.
- Keep existing currencies USD, AFN, EUR and preserve historical records and legal wording.
- No secrets, generated uploads, or edited production config in Git.
- Production artifacts come from `npm run build`; never edit `dist/` directly.
- Require both `npm run lint` and `npm run build` for every release.
- No destructive SQL or production deployment before backup and an explicit deployment instruction.
- Do not implement unrelated scripts, a framework migration, or a new AI integration.

## Review focus

1. Legacy contracts without reliable owners remain unavailable to sales until explicitly assigned (S2).
2. Double-clicks, lost responses, retries, and concurrent writes cannot duplicate receipts or allocations (S5/S6).
3. Mixed currencies, decimal precision, and corrupt historical payment associations never silently change balances (S3/S5).
4. Expired sessions and version conflicts preserve unsaved input and never display success (S1/S7).
5. Existing QR links and A4 exports remain functional without exposing private records (S4/S9).

## Source map and new modules

| Files | Responsibility |
|---|---|
| `backend-php/api/{config,auth,users,contracts,payments,upload,projects,properties}.php` | HTTP methods, authentication, validation, response dispatch |
| `backend-php/lib/{http,authorization,contractSerializer,contractWorkflow,paymentService,auditService,money}.php` | Proposed shared server rules |
| `backend-php/api/{verification,audit}.php` | Proposed minimal public lookup and admin audit reads |
| `backend-php/migrations/20261110_*.sql` | Proposed ownership, versions, allocation, idempotency, reversals, audit indexes |
| `backend-php/bin/preflight.php` | Proposed read-only migration report |
| `src/services/{api,apiTypes,normalizers}.ts` | Requests, response DTOs, strict normalization |
| `src/utils/{money,contractQr}.ts` | Decimal conversion/formatting and one QR implementation |
| `src/App.tsx`, affected components | Authoritative mutations, state reconciliation, truthful feedback |
| `tests/api/`, `tests/browser/`, existing `*.test.ts` | Proposed integration and browser regressions |

## S1 — Reproducible checks and explicit request outcomes

**Files:** modify `package.json`, `src/services/api.ts`; create `src/services/apiTypes.ts`, `src/services/apiErrors.test.ts`, `tests/api/README.md`, `tests/api/run.php`; update `vite.config.ts`.

**Interfaces:** `ApiResult<T> = {ok:true; data:T} | {ok:false; status:number; code:string; message:string; fieldErrors?:Record<string,string>}`; `requestJson<T>(path:string, options?:RequestInit):Promise<ApiResult<T>>`. Keep credentials included. Never return a success-shaped result for an unsuccessful HTTP status.

- [ ] Add `npm run test:unit` using `tsx --test src/services/*.test.ts src/utils/*.test.ts`; add `test:api` invoking the PHP integration harness against an explicitly configured disposable database.
- [ ] Write request tests for 401, 403, 409, 422 with field errors, 500, HTML, empty response, malformed JSON, network rejection, and a successful response. Assert a failure never produces `ok:true`.
- [ ] Run `npm run test:unit`; confirm newly introduced cases fail before implementing the result contract.
- [ ] Implement typed results, centralized error codes, session-expiry handling, and safe text-only error rendering. Replace `toast.innerHTML` interpolation with React/text content.
- [ ] Make mock mode explicit (`VITE_USE_MOCK_API=true`); default development should use a configured PHP API or show a setup error. Mock health must identify itself as mock and never say a real database is connected. Mutations must either persist in the mock fixture store or clearly reject unsupported actions.
- [ ] Create integration fixtures for public, admin, finance, two sales users, multiple currencies, and one unowned legacy contract. Harness refuses production hostnames and requires a test database name ending `_test` before resetting fixtures.
- [ ] Run unit checks, lint, build; record Node, PHP, and MySQL versions used. Commit this independently reviewable task.

## S2 — Ownership, server permissions, and authentication

**Files:** modify `backend-php/api/{config,auth,users,contracts,payments}.php`, `src/types.ts`, `src/App.tsx`; create `backend-php/lib/{http,authorization}.php`, `backend-php/migrations/20261110_01_ownership_versions.sql`, `backend-php/bin/preflight.php`, `tests/api/authorization.php`.

**Interfaces:** `require_contract_access(PDO $db, array $actor, string $contractId, string $capability):array`; `require_capability(array $actor,string $capability):void`; errors contain `code`, generic `message`, optional `fieldErrors`. Add `createdById:string|null`, `version:number` to the contract DTO.

- [ ] Write matrix-driven tests: unauthenticated private reads 401; sales A cannot read/write/delete sales B; finance cannot edit contracts; sales cannot approve/unlock; admin cannot record payments under the proposed policy. Unowned legacy contracts are admin-only.
- [ ] Confirm tests fail against current endpoints. Test IDs must be isolated fixtures, never real customer records.
- [ ] Preflight missing owners, duplicate candidate identities, dangling project/property IDs, unsupported statuses, and payment associations. Produce counts/IDs only, omitting party PII from logs.
- [ ] Add nullable `created_by_id` and positive integer `version` to contracts. Backfill only from an explicit reviewed mapping; do not infer owners from names. Add indexes and use the users ID as the actor identity.
- [ ] Set creator server-side on POST. Apply ownership predicates to list/single/update/delete queries. Protect status and lock changes with explicit capabilities. Reject client-supplied creator/approval identity fields.
- [ ] Remove `hash_equals($storedPassword,$password)` login fallback. Handle genuine legacy plaintext accounts through a one-time reviewed migration or reset, not a runtime hash bypass.
- [ ] Add configurable login throttling using a server-side store with a 5-failure/15-minute window per account+IP, generic 401 responses, and 429 retry metadata. Regenerate session IDs at login; re-check current database role for protected requests so role revocation takes effect.
- [ ] Add session-bound CSRF tokens for mutations. Establish a pre-login token via `auth.php`, send it in `X-CSRF-Token`, validate it for login and authenticated mutations, rotate after login, and allow that header in CORS. Keep allowed origins explicit; cross-origin development requires explicit origin/cookie configuration.
- [ ] Run `php tests/api/run.php --suite=authorization`; require all role/method cases and hash-as-password rejection to pass. Run unit/lint/build. Commit.

## S3 — Correct DTOs and money utilities

**Files:** create `backend-php/lib/contractSerializer.php`, `backend-php/lib/money.php`, `src/services/normalizers.ts`, `src/services/normalizers.test.ts`, `src/utils/money.ts`, `src/utils/money.test.ts`; modify `contracts.php`, `src/services/api.ts`, `src/types.ts`, `src/utils/projectInventory.ts`.

**Interfaces:** `serialize_contract(PDO $db,array $row,array $actor):array`; `normalizeContract(raw:unknown):Contract`; `decimalToMinor(value:string,currency:Currency):number`; `formatMoney(minor:number,currency:Currency,lang:'dari'|'en'):string`. All supported currencies use two stored decimal places in this application. Reject unsafe integer ranges.

- [ ] Add a fixture with `scheduled_amount='1250.50'`, `paid_amount='250.25'`, `installment_number=2`, and a due date. Assert resulting camelCase schedule values equal 1250.5, 250.25, 2, and the same date.
- [ ] Add tests for no payments, partial/full/reversed payments, numeric strings, absent optional arrays, malformed required numbers, legacy null fields, and role-based omission of ledger fields.
- [ ] Add decimal tests: `0.10+0.20` gives 30 minor units; negative, NaN, Infinity, `1.001`, empty strings, scientific notation, and unsafe ranges are rejected for money input. Valid zero values remain zero.
- [ ] Run tests and confirm failures. Implement server aliases or serializers for every installment field, including `contractId`, `installmentNumber`, `dueDate`, `scheduledAmount`, and `paidAmount`.
- [ ] Load schedules and payments in batch for list reads, rather than one query per contract. Compute paid totals from non-reversed ledger entries. Admin/finance DTOs include authorized payment rows; sales DTOs omit private receipts.
- [ ] Map persisted fields needed by the UI explicitly, including creator, timestamps, document metadata, approval, and lock state. Reject malformed required API data instead of silently converting it into a zero financial balance.
- [ ] Use per-currency totals in Contracts, Inventory, and Payments. Never show a summed USD/AFN/EUR total under one currency symbol.
- [ ] Run unit/API serialization tests, lint, build; assert reload produces the same totals as the write response. Commit.

## S4 — Safe public verification and uploads

**Files:** create `backend-php/api/verification.php`, `tests/api/verification.php`, `tests/api/uploads.php`; modify `contracts.php`, `upload.php`, `src/services/api.ts`, `src/components/ContractVerificationModal.tsx`, `src/utils/contractQr.ts`, `src/utils/contractQr.tsx`, `public/uploads/.htaccess`.

**Interfaces:** `PublicVerificationSummary = {contractNumber:string; serialNumber:string; projectName:string; status:ContractStatus; verifiedAt:string}`; `fetchPublicVerification(identifier:string):Promise<ApiResult<PublicVerificationSummary>>`.

- [ ] Test every public response for absence of buyer/seller details, national IDs, photos, prices, schedules, documents, raw JSON columns, and creator IDs. Full single-contract reads require authentication.
- [ ] Test existing `?verify=` and `?verifyId=` links, malformed percent escapes, serial numbers, unknown IDs, draft/rejected records, and rate-limit exhaustion.
- [ ] Run failures; add the explicit allowlist serializer. Eligible records exclude draft/rejected and unknown records return the same 404 shape. Add a configurable 30-lookups/minute/IP limit in a persistent server store, with 429 and Retry-After.
- [ ] Consolidate QR helpers into `contractQr.ts`; update imports before removing duplicate `.tsx`. Keep existing identifier links working; do not claim QR possession authenticates a buyer.
- [ ] Remove the hardcoded `SHA-256 CHECK: OK` label. Use translated “Record found” with status and lookup timestamp; no signature claim without an actual signature implementation.
- [ ] Validate uploads using server-detected MIME plus extension; PDF detection must inspect bytes rather than fabricate an application/pdf MIME. Set application maximum size to 10 MiB, reject empty/oversized files, keep randomized names, and sanitize categories.
- [ ] Derive upload origin from server configuration, not the request Host. Retain current public URL compatibility initially; flag private buyer photos/signed documents for an authenticated download endpoint and migrate references before blocking old paths.
- [ ] Test invalid MIME, HTML renamed PDF, executable extensions, allowed image/PDF fixtures, size limits, unauthorized upload, and denied script execution in staging. Run unit/lint/build. Commit.

## S5 — Transactional, retry-safe payment ledger

**Files:** create `backend-php/lib/paymentService.php`, `backend-php/migrations/20261110_02_payment_integrity.sql`, `tests/api/payments.php`; modify `payments.php`, `src/services/api.ts`, `src/components/PaymentModal.tsx`, `src/App.tsx`, `src/components/PaymentView.tsx`, `src/components/PaymentReceipt.tsx`.

**Interfaces:** `record_payment(PDO $db,array $actor,array $input,string $idempotencyKey):array`; `reverse_payment(PDO $db,array $actor,string $paymentId,string $reason):array`; client `recordPayment(input:PaymentInput,key:string):Promise<ApiResult<{payment:Payment; contract:Contract}>>`. PaymentInput excludes actor and server-issued receipt identifiers.

- [ ] Write tests for positive decimal validation, contract/installment association, contract status eligibility (approved/signed/active), remaining installment/contract balances, concurrent overpayment, and finance-only writes.
- [ ] Add retry tests: same idempotency key+payload returns the same receipt; changed payload returns 409; a lost response followed by retry creates exactly one row.
- [ ] Test reversal: original receipt remains, reversal has reason/actor/time, balance is restored, second reversal fails, and a replacement receives a different receipt number.
- [ ] Run failures. Add idempotency key/hash, reversal relation, actor ID, and version metadata via migration; preflight orphan installment references before adding a foreign key. Block migration on unresolved inconsistent records.
- [ ] In one transaction, lock contract/installment rows, validate decimal amounts, issue a unique server receipt number, append ledger entry and audit event, and return canonical updated contract. Use the same lock order for every payment path.
- [ ] Reject direct PUT/DELETE of issued receipts with a clear code; expose explicit finance reversal action instead. Correct the legacy dual `method`/`payment_method` mapping so reads and writes agree.
- [ ] Change modal callback to `Promise<ApiResult<...>>`; await completion, disable duplicate submit, retain input on failure, and close only on success. Replace random `REC-2026-###` and default 10000 amount with server issuance and an empty required amount field.
- [ ] Reconcile both payment collections and selected contract from the authoritative response; after hard refresh show identical receipts, paid status, and remaining balances.
- [ ] Run payment integration suite, unit/lint/build, and Finance record/reverse/reload browser journey. Commit.

## S6 — Workflow, version checks, and apartment allocation

**Files:** create `backend-php/lib/contractWorkflow.php`, `backend-php/migrations/20261110_03_allocations.sql`, `tests/api/workflow.php`; modify `contracts.php`, `properties.php`, `src/services/api.ts`, `src/App.tsx`, `src/components/ContractWizard.tsx`.

**Interfaces:** `transition_contract(PDO $db,array $actor,string $id,int $expectedVersion,string $nextStatus,?string $reason):array`; unique allocation table keyed by `property_id` with unique contract ID; transition response returns updated contract and affected property.

- [ ] Translate the specification's state transitions into table-driven tests for every allowed and denied edge; test lock protection and admin-only reopen/unlock.
- [ ] Test simultaneous submission of two contracts for one apartment: one succeeds, the other returns 409; no partial contract/property updates remain.
- [ ] Test draft does not allocate; submission reserves; rejection/cancellation releases; completed becomes sold; archive-completed retains allocation; approved/paid deletion fails.
- [ ] Test two editors using the same version: first increments the version, second gets 409 without overwriting data.
- [ ] Run failures. Preflight existing multiple live contracts per property and block allocation backfill until an admin resolves each conflict. Backfill valid current allocations with an audit report.
- [ ] Implement transactions, consistent row lock ordering, expected-version predicates, allocation uniqueness, and server-calculated approval/lock actor/timestamps.
- [ ] Stop deleting/recreating all installments on every contract update. Preserve stable IDs; reject schedule changes for installments with payments; only allow explicit approved amendment rules. Metadata/photo updates must not erase schedules or approval state.
- [ ] Replace local-only apartment status updates with response reconciliation. Show conflict recovery with reload and preserved unsaved values.
- [ ] Run workflow/concurrency integration tests, unit/lint/build. Commit.

## S7 — Durable audit and honest application state

**Files:** create `backend-php/lib/auditService.php`, `backend-php/api/audit.php`, `backend-php/migrations/20261110_04_audit.sql`, `tests/api/audit.php`; modify server mutation services, `src/services/api.ts`, `src/App.tsx`, `src/components/AuditView.tsx`.

**Interfaces:** `append_audit(PDO $db,array $actor,string $action,?string $contractId,array $details):void`; `GET audit.php?cursor=&limit=25&action=&actorId=&contractId=&from=&to=` returns `{items:AuditLog[],nextCursor:string|null}` to admin only.

- [ ] Test a committed payment/transition creates exactly one durable event; rollback creates none; sales/finance cannot read admin history or insert events directly.
- [ ] Test audit data survives new session, sorting/cursor stability for equal timestamps, actor identity spoofing rejection, and no password/session/party PII in event details.
- [ ] Run failures; add actor IDs, indexed action/contract/timestamp, and structured detail payloads without claiming cryptographic tamper evidence.
- [ ] Write events within business transactions. Remove synthetic browser events and fixed `192.168.1.10`; frontend reads persisted history.
- [ ] Await status/lock/save writes before changing visible state or showing success. Use canonical responses and explicit per-resource loading/error/stale states; a failed refresh must not advance “last synced” as if it succeeded.
- [ ] Ensure 401 clears private query state and offers reauthentication without persisting contract PII in localStorage. Never substitute the first returned user as the authenticated identity.
- [ ] Run integration/unit/lint/build and failed-save/session-expiry browser cases. Commit.

## S8 — Endpoint hardening and deployment configuration

**Files:** modify all PHP endpoints, `BACKEND_SETUP.md`, `DEPLOYMENT_CPANEL.md`, `.env.example`, `src/services/api.ts`, `src/components/DeveloperGuide.tsx`; create `tests/api/errors.php`, `scripts/package-release.mjs`.

- [ ] Test invalid JSON, missing fields, unsupported methods, invalid enum values, nonexistent IDs, forbidden requests, and database exceptions. Assert stable status/code and no SQL, stack trace, credentials, or filesystem path in the response.
- [ ] Replace remaining `$e->getMessage()` response bodies with generic errors and server logs containing a correlation ID. Add top-level exception handling; return 405 for unsupported methods.
- [ ] Keep setup utilities disabled and excluded from deployment packages. Remove operational Auto-Setup controls from every global tab; admin diagnostics remain read-only.
- [ ] Use explicit configurable API/upload origins for staging and production. Document local PHP/database setup; do not imply Vite executes PHP. Remove stale Gemini setup requirements if no shipped feature consumes them, after checking actual references.
- [ ] Package `dist/`, an explicit PHP runtime allowlist including `lib/` and new endpoints, and release manifest/checksums. Exclude setup scripts, source archives, credentials, local fixture data, tests, and `node_modules`.
- [ ] Verify session secure-cookie behavior, allowed origins, CSRF, HTTPS redirects, and uploaded file execution denial on staging Apache/PHP.
- [ ] Run complete tests/lint/build; inspect archive contents and compare deploy manifest to endpoint/service imports. Commit.

## S9 — PDF, browser regressions, and release gate

**Files:** modify `src/pdf-export-smoke.tsx`, `src/utils/pdfExport.ts` only if failures require fixes; create `tests/browser/{roles,payments,contracts,print}.mjs`, `docs/release-checklist.md`; update `SESSION_HANDOFF.md`.

- [ ] Add deterministic fixtures for long Dari names/clauses, multiple buyers, buyer photographs, missing image, multi-page schedules, and English application chrome around the preserved legal deed.
- [ ] Run browser journeys against the real staging API: sales create/submit; admin review/approve/lock; finance record/reverse/print; admin audit read; public minimal QR lookup. Repeat after hard refresh/new login.
- [ ] Verify PDF downloads produce valid PDFs, expected page count from approved fixture baselines, legible Dari, intact signatures/QR/photos, and no toolbar or clipped content. Test both rasterizer success and fallback paths; failures must never display success or attach an empty document.
- [ ] Run `npm run test:unit`, `npm run test:api`, `npm run lint`, `npm run build`, and `node tests/browser/roles.mjs` plus the other browser scripts. Save results and screenshots in ignored artifacts, not customer-data fixtures.
- [ ] Rehearse migration on a restored staging copy. Compare counts, balances by currency, ownership assignments, allocation conflicts, payment references, and documents before/after.
- [ ] Take database and file backups; rehearse restore. Deploy additive migrations, compatible API, then frontend. Keep rollback release and feature switches; pause writes during any incompatible cutover. Never roll back ledger changes by dropping history columns.
- [ ] Check deployed health, unauthorized responses, login/logout, one authorized workflow, one rejected workflow, and a PDF. Update handoff with exact released revision and known limitations.

## Completion and dependency checklist

- [ ] S1 before S2–S9; S2 before exposing any revised private API.
- [ ] S3 before S5 and finance UI acceptance; S2/S3 before S6; audit service integrated into S5/S6 transactions before release.
- [ ] S4 public exposure fix may ship early as an isolated security release after compatibility tests.
- [ ] Coordinate UI plan U4–U10 with final DTOs, permissions, and mutation interfaces.
- [ ] All critical/high findings have regression tests; all role and concurrency cases pass against MySQL.
- [ ] UI plan acceptance completed; no unsupported integrity claims or production setup controls remain.
- [ ] Review each task's diff and validation output; make a focused commit per accepted task. A checked plan item requires evidence, not intent.
