# Presale contracts, Finance collections and CEO project accounts

Date: 5 December 2026.
Status: DRAFT FOR OWNER REVIEW. Requirements settled through Q36; implementation and deployment are not authorized by this draft.
Scope: existing Attaie V2 staff CRM; USD only.

## 1. Intent and authority

Managers need the supplied contract system's complete apartment-sale document and entry features in the existing CRM. Finance must follow the Manager's schedule, collect with independent review and issue reliable receipts. CEO needs project accounts and a company overview supported by traceable financial records.

Sources of authority, highest first:

1. Owner's final correction: "the only currency would be us dolors". All new scoped money, accounts, reports and exports are USD. No AFN/EUR entry, selectors, exchange-rate workflow or conversion reporting.
2. Q1–Q36 and their qualifications in [the interview](2026-12-05-contracts-finance-ceo-requirements.md).
3. [Current consolidated requirements](2026-12-05-contracts-finance-ceo-consolidated-requirements.md).
4. [Reference feature analysis](../../../outputs/contract-system-analysis-20261205/CRM-HR-CONTRACTS-PROPOSAL.md), used for parity, not authority to copy defects or seed real records.
5. Current repository instructions and deployment compatibility boundaries.

Actual commission percentages, account mappings, opening balances, financing terms and recognition policy are approved project setup inputs. This design selects software behavior; it does not invent accounting or legal policy. Initial real issuance requires CEO-approved deed text/template, and final financial statements require approved accounting setup.

## 2. Approach and alternatives

**Design choice: extend the existing staff CRM and private PHP service.** Preserve Firebase staff identity mapping, inventory/customer identifiers, branch controls, existing agreement/deposit records and UI Variant 1. Port useful reference behavior and document content, not its authentication/database.

| Approach | Benefit | Cost / decision |
|---|---|---|
| Extend CRM modules and introduce explicit financial submodules | One identity, inventory and audit system; existing role workspaces remain familiar | Chosen design proposal. Requires additive schema and coordinated clients/service. |
| Embed/import the reference as a second application | Fast access to its existing screens | Duplicates inventory/auth and retains unsafe persistence/document paths unless extensively rebuilt; does not satisfy coherent CRM accounts. Rejected. |
| Replace CRM HR/Finance wholesale | Freedom to rebuild all interfaces | Unnecessary identifier/data migration and unrelated workflow risk. Rejected. |

The owner specified integration in this CRM and handed routine implementation choices to the builder. The extension approach follows that direction; internal module/table names below are proposals, not independently owner-approved implementation decisions.

## 3. Current source constraints

- `staff-service/database/040-hr-finance.sql` defines `hr_contracts`, `hr_contract_buyers`, `hr_contract_installments` and `fin_deposits`; amounts are DECIMAL(14,2), and deposits have one required installment FK.
- `packages/staff-contracts/types.ts` currently permits USD/AFN and single-installment deposits. New writes must be USD-only without changing legacy record currency labels.
- `staff-service/src/Completion.php` implements issuance/amendment/deposit actions. Issuance currently snapshots several fields but reads some project presentation fields live. Snapshot the complete issued document.
- Current draft finalization inserts an agreement and cancels the draft. Change new finalization to retain the draft's ID; preserve older draft/issued relationships as history rather than merging records retrospectively.
- Deposit writes are currently hard-coded to the Finance role and do not establish separate-person or selected-user posting rights. Enforce explicit per-user grants in addition to role and branch/project eligibility.
- Current amendments cover clauses/notes, not the expanded owner-approved financial/party/apartment changes. Those require a new approved revision transaction and payment reconciliation.
- Inventory and handoff currencies are inherited during issue, so checking only the request's currency is insufficient. Validate every upstream record as USD before enabling a new USD operation; never relabel an AFN unit/handoff to make it pass.
- The automatic schema catalog currently registers a default role-wide Finance approval grant. Add explicit-user grant enforcement and reconcile catalog/default permission policy together; deleting a role row alone cannot establish selected-person approval.
- Baseline check on this design run: 123 saved inputs match `deployment/baselines/2026-12-05-project-batch-schema`. This is a local source contract, not hosted verification.

## 4. Scope and exclusions

Include project preparation; floor-pattern convenience tools reusing existing inventory; complete party data and private portraits/identity evidence; drafts and copying; issuance; approved amendments/cancellation; bilingual A4/PDF; template management; register/history; private documents; allocations, receipts, refunds/reversals and follow-up; expenses/payables, capital/loans, commissions and settlements; project/company reporting; period close; JSON/Sheets export.

Do not introduce new customer-portal/native Android features, employment contracts, electronic signatures, online payment processing, offline financial mutation, out-of-contract customer-credit balances, external message sending or backup/restore product screens. Migration/recovery backups are operational prerequisites, not an added product feature. The reference's unwired helpers and developer diagnostics are not represented as proven active workflows.

## 5. Workspaces and existing visual foundation

Reuse UI Variant 1 split rail, contextual drawer, breadcrumbs, filters, hairline tables, blue actions, green positive indicators, slate metadata, DM Sans/Tajawal, RTL and mobile drawers. No unrelated dashboard redesign or new UI dependency is selected here.

```text
Manager / HR Contracts
  Register | Drafts | Handoffs | Project preparation | Templates
  Search [serial / party / project / unit]  Status []  Date []
  Selected agreement: Details | Deed | Schedule | Files | History
  Save draft / Preview / Issue / Copy / Request amendment or cancellation

Finance
  Due & overdue | Payments to review | Posted receipts | Corrections
  Project accounts | Bills & expenses | Settlements | Funding | Reconcile
  Queue on left; evidence, allocations and action checklist on right

CEO
  Project overview | Company overview | Approvals | Financial setup
  Accounts / receivables / payables / cash flow / income / audit drill-down
```

Forms distinguish saving, submitted, returned, conflict, forbidden, missing evidence and incomplete setup. Money displays `USD` or `$` with explicit USD context, never a currency selector. Dates support both approved calendars but represent the same date, not two independently editable dates. Due dates are date-only; business-time-zone day boundaries are explicit and testable.

## 6. Permissions and approval rules

Existing roles remain eligibility boundaries. Add explicit, auditable per-user capabilities with branch/project scope and effective/revoked time. Only CEO can assign these grants. Role-wide historical `finance.deposit.approve` is not sufficient for the new posting operation.

| Action | Manager | Finance entry | Scoped financial approver | CEO |
|---|---|---|---|---|
| Prepare parties / drafts / initial issue | Own branch | No | No | Visibility; no automatic Manager impersonation |
| Verify signed scan | Own branch, reason/time recorded | No | No | Visibility and signing-condition exception approval |
| Propose material amendment/cancellation | Own branch | Financial impact information | No | Approve/reject |
| Draft payment / allocations / evidence | No by Manager role alone | Assigned scope | If also entry-eligible | Only with explicit entry eligibility |
| Post financial entry | No by Manager role alone | Not by role alone | Explicit grant, different from creator | Explicit grant, different from creator |
| Request refund/reversal | No by Manager role alone | Assigned scope | If entry-eligible | Approval role, not implicit posting |
| Approve refund/cancellation/opening setup | No | No | No | Explicit CEO decision |
| Approve templates / period close/reopen | No | Prepare where applicable | No | Yes |
| Read private documents | Branch contracts | Purpose-appropriate assigned evidence | Same scope and purpose | Company-wide authorized view |
| Export | Permitted branch PDF/JSON views | Scoped PDF/JSON; Sheets only if granted | Scope applies | Authorized company-wide export |

Sales receives assigned deal/contract status, not party IDs or full finance. Public QR has reference, issue date and authenticity/version state only. No private token, signature asset, name, unit or amount is public.

Every write/download/export rechecks active identity, current grants, object ownership and branch/project scope server-side. Authorization precedes idempotent replay. A revoked user cannot retrieve a prior successful sensitive response through a retry key. Self-approval compares stable user IDs, not display names. Grant assignment does not erase audit history.

## 7. Contract, document and signing lifecycle

Keep existing business status values compatible where possible: draft, issued, amended, cancelled. Add separate signing state, approval-request state and financial-settlement state; do not combine all dimensions into one unbounded status enum.

1. Draft: incomplete data allowed, clearly watermarked, no inventory lock, no issued QR authenticity. Save/resume uses optimistic versioning. Copy creates a new draft with a source audit link, no private buyer copies or issued identity and no selected apartment until a fresh eligible selection.
2. Issue: Manager branch and current inventory eligibility are checked in a transaction; lock unit and active-claim record; validate template/parties/schedule/USD and issue once. Finalize a new draft in place. Issue serial and opaque QR token are server-generated.
3. Awaiting signatures: issued document remains immutable and apartment remains unavailable. Signed-scan upload is a separate file operation. Manager records verification and signed revision; it is not a claim that software validates legal signatures.
4. Collections: drafts can be prepared while signing is pending, but posting requires a verified signed current revision or a CEO exception bound to that revision with a reason. Exceptions do not bypass independent financial review.
5. Amendment request: Manager submits exact proposed changes, reason, expected version and financial impact. CEO approves/rejects. Application transaction rechecks availability, schedule/payments and current version. Changed parties/apartment/financial obligations require new signed-revision verification or a new CEO exception. Prior receipts remain tied to their historical revision.
6. Cancellation: request freezes new collection posting and new amendment application for that contract. Resolve pending payments by returning them, or explicitly including valid payments in the approved settlement. CEO approves settlement/refund disposition. Do not release the unit until required refunds/settlements are posted and reconciliation is complete. Terminal cancellation keeps originals, receipts and QR status.

For an apartment substitution, lock old and proposed units in stable ID order. Do not release the old unit until the approved amendment and the new unit claim commit together. Active-claim uniqueness prevents two issued contracts for the same unit, including races with Sales reservations and existing project-deletion checks.

### Parties and issuance fields

Required project preparation: seller/developer/representative identities and authority, project code/name/location, office details, apartment serial/number/floor/area/rooms/direction/four boundaries, approved deed/template.

Proposed mandatory natural-person fields: full name, father name, identity number, current/permanent address, contact phone and owned portrait reference. Preserve grandfather name, birth date, identity-document image and representative/authority details as supported fields; whether each is mandatory is specified by the CEO-approved template schema, not synthetic defaults. Multiple party shares must sum to 100% when shares are used. Organizations have their own name/registration/authorized-representative fields rather than fake person data.

Snapshot every rendered field at issue: project/office names, party text, authorized private file references/digests, apartment facts, prices, calendar date, terms, attribution and template version. Later project edits do not rewrite the deed. A missing required image/font causes a visible failure; no stock portrait substitution.

### Existing customer matching and party links

Q32 is an integration requirement, not just a name/phone validation message. Existing contacts are in `cc_customers` with branch and stable IDs; Sales handoffs link through `cc_leads.customer_id`, while current contract buyers are snapshots without a customer link (`Completion.php` buyer insertion). The existing customers dashboard joins leads, so it cannot be reused unchanged for direct-contract contacts with no lead.

Add a scoped, paginated Manager contact lookup that includes permitted branch contacts without requiring a Sales lead. Search normalized phone/name and permitted identity matches; suggestions never automatically merge or link. Selecting an existing contact records its stable ID plus a separate contract-party snapshot. A later contact edit does not rewrite an issued party. Out-of-scope possible matches produce a generic review-needed result, not another branch's private contact details. Handle shared family phones as possible contact matches, not proof that multiple buyers are one person.

Store a nullable existing-contact link for each buyer/representative where appropriate, plus an explicit primary contract-contact link. Multiple buyers remain distinct party records with their own shares, identities and images; a customer contact is not automatically a customer portal login. For a direct contract, Manager confirms an existing primary contact or explicitly creates a new branch contact after duplicate checks. New contact creation has a transactional phone-registry conflict check and an audit link to the contract; it does not fabricate a Sales owner, lead, handoff or agent assignment. A conflicting cross-branch registry match requires an authorized review instead of automatic linking/duplication.

For a handoff, resolve and validate lead/customer/project/apartment links server-side, preselect the permitted primary contact and preserve the actual Sales advisor ID/name attribution. Any additional buyer can link to another permitted contact or remain a document-only party; do not create a CRM customer for every signature row. Existing Sales ownership/shared-access rules are not reassigned merely because a Manager issues a contract. A direct-origin contract has explicit absent Sales attribution until a valid link is chosen.

Legacy contract-party/customer links are nullable and are not backfilled by fuzzy matching. Stage 1 tests cover direct new contact without a lead, existing-contact selection, handoff linkage, multiple buyers/shares, shared phones, duplicate warnings, hidden cross-branch matches, concurrent contact creation and immutable issued snapshots.

### Concrete document specimen structure for approval

```text
A4 page 1: Attaie logo / office / contract reference / Gregorian & Solar date
          Approved document title; seller and representative tables/portraits
          Buyer tables/portraits; project/apartment facts and four boundaries
          USD price per area, authoritative total and amount in words
A4 page 2+: Down payment / installment dates and exact USD amounts
           Approved reference clauses, special notes and continuation markers
           Party signature / thumbprint / office seal spaces and verification QR
Each page: Contract reference, revision, page n of total
```

Start the draft clause/content mapping from reference `src/data/initialData.ts` and `ContractPrintView.tsx`; import it as unapproved template content for CEO review, never as automatically legally approved text. Manager may propose draft templates/special wording; only CEO approves a version for issuance. Nonstandard clause edits in a draft require CEO approval of that exact draft text before issue. Ordinary selection of an approved template retains direct Manager issuance. The final rendered sample in both languages requires owner acceptance during Stage 1.

Print and direct PDF download are both required. Choose the PDF implementation in a bounded Stage 1 spike against Tajawal, Arabic shaping, portraits, long clauses and continuation pages; do not install a new library without evaluating these cases. The format must preserve all content, legibility and page numbers rather than force two pages by clipping. Generated originals and wet-signed scans are distinct private categories bound to revision and digest.

## 8. Money, schedules and payments

Use USD integer cents for validation/calculation and a lossless serialized amount representation at new API boundaries. Existing DECIMAL(14,2) rows remain; explicit adapters round-trip cents exactly. Reject non-USD writes and more than two decimal places. Validate inherited inventory, handoff, contract, account and imported setup currencies as well as request fields. No binary-float summation of balances. Percentages use fixed precision; allocate residual cents deterministically to the final eligible row.

Down payment is a real schedule row included in price reconciliation, not an extra amount added a second time. Sum of schedule rows equals agreed contract total; per-area price is descriptive when an explicitly negotiated total is authoritative. Drafts may be incomplete, but issuance requires all amounts/dates and any required percentage totals to reconcile.

Payment state is separate from clearance state:

- Draft / submitted / returned: not posted collections; submitted and uncleared committed pending amounts reserve remaining collectible capacity.
- Clearance: not applicable or awaiting/verified/failed. Cash needs signed acknowledgment; transfer needs bank proof; cheque needs reference, private image and verified clearance. Other requires an explicit method label and configured evidence; unconfigured methods cannot post.
- Posted: one stable payment ID, one receipt, one or more allocations and exactly one journal-source link for the applicable event.
- Reversed/refunded: append a linked correction event; keep the original receipt and posting snapshot. Do not count both a reversal and a refund as the same cash return.

Oldest unpaid installment is the suggested allocation order. Alternate allocations need a reason reviewed during posting. Sum of allocations equals payment amount. A new payment cannot exceed the contract's collectible balance minus active pending reservations; concurrent entries lock the same contract and pending allocation set. Returned/failed requests release reservations; editing a submitted amount invalidates its previous review. Pending entries do not expire silently or count as collected.

Receipt numbers become final only on posting. Snapshot payer, method/account, payment/entry/post dates, allocations, prior paid, this paid, remaining and creator/reviewer. Viewing an old receipt never recomputes its historical totals using later payments. No mutable shared receipt HTML with unsaved financial edits.

### Revisions, refunds and reconciliation

Never delete referenced installment rows. Introduce schedule revisions; existing installments keep IDs, with immutable historical allocations and an explicit current balance projection. Amendment application maps remaining obligations to a new schedule and carries forward existing posted amounts exactly once. A reduction below already-collected money requires an approved refund/settlement plan before application, not a negative residual installment.

Financial corrections and actual refunds are distinct operations. Refundable amount is derived from posted receipts less prior corrections/refunds and approved settlement. Active-contract refunds restore the corresponding collectible amount unless the approved amendment reduces/ends the obligation. Cancelled-contract disposition settles the obligation explicitly rather than reopening collection on a cancelled agreement. New posting, reversal/refund and amendment operations lock affected contract/allocation/version records and close-period controls together.

## 9. Project accounting model and bounded rules

Introduce a proper financial subledger and balanced journal, not additional dashboard-only sums. The application provides assets/liabilities/equity/income/expense account classifications and mappings; actual balances and recognition/cost policy require approved setup.

Each financial entry belongs to a legal/accounting entity and project dimension where applicable. Cash/bank accounts can be shared; project allocations must reconcile to the whole account movement. CEO company overview is a management view grouped by entity/project, with transfers eliminated from activity totals when shown together; do not label totals across unrelated entities a statutory consolidated statement.

Supported first-version rule forms are deliberately bounded:

| Area | Supported configuration / event |
|---|---|
| Attaie-owned/developed project | Approved mappings for customer receivable/advance, development inventory/cost, revenue recognition and funding; recognition is an explicit reviewed event under the approved policy. |
| Developer agency, Attaie collects | Record gross customer collection, separately mapped amount held/due to developer, earned fee and evidenced settlement. Only approved contract terms authorize deductions. |
| Developer paid directly | Record evidenced buyer fulfillment against schedule and developer acknowledgment without inventing an Attaie cash inflow; separately record Attaie's fee entitlement/receipt under approved terms. |
| Commission | Fixed USD amount or fixed percentage of the defined contract/posted-collection/recognized-fee base; explicit trigger: approved issue milestone, posted collection or approved recognition milestone. Staff shares are fixed amounts or percentages of the resulting company fee, with allocation total capped. No copied 1.5%/10% defaults. |
| Developer settlements | Fixed approved installment/milestone amounts or percentage of specified posted buyer collections, less individually approved contractual deductions; beneficiary and due rule required. |
| Funding | Principal contributions/drawdowns, repayments and separately approved return/interest/fee entries. No automatic compound-interest, equity valuation or investor profit-sharing engine. Unsupported terms are blocked from auto-calculation and require an approved manual journal workflow. |
| Shared costs | Explicit cents/percent allocations to selected projects summing to the bill/entry total; one source bill and one payment chain. |
| Recognition / cost | Finance prepares evidenced journal batches under the accounting-reviewer-approved project policy; independent reviewer posts. No revenue/profit auto-recognition solely because a deed was issued or cash collected. |

Rules are versioned; new versions do not recalculate posted entries retrospectively. Requests can preview a proposed result, but server posting recalculates under the pinned approved version. New unsupported formula needs separate scope, not arbitrary executable expressions in configuration.

Payment custody is explicit and separate from method: Attaie-received or developer-received. Developer-received fulfillment points to the developer's acknowledged receiving reference/evidence rather than requiring a fictitious Attaie cash account. It still reserves/applies the buyer schedule, needs separate review and appears separately from Attaie cash collections on receipts/reports. A commission receipt is its own money event and cannot be counted as the gross buyer payment.

Every posted journal has nonnegative debit/credit lines, equal debit/credit totals in USD cents, an immutable source event and effective date. Posted entries are immutable; corrections append a linked reversal/replacement and pass period/approval checks. The same source event cannot post twice. Direct-developer fulfillment and commission payment cannot masquerade as buyer cash in an Attaie bank account.

Setup completeness gates final statements. Operational contract/collection screens may remain available under their own prerequisites; accounting reports show which opening/setup items are incomplete rather than silently omitting them. If a posted operational event cannot yet map to accounts, record a durable unjournaled source-event obligation and block final statements/period close until mapped and posted once. Never show journal figures as complete while such obligations remain.

Reports: as-of-date financial position by project/entity; income/expense for date range; cash flow from mapped posted cash movements; customer due/overdue and statements; bills/payables; developer settlement; commission earned/payable/paid; funding balances; audit/source drill-down. Show contract value, cash, recognized income and profit separately. Closed-period reports pin the close snapshot/versions. Neither reports nor exports include legacy non-USD money as USD.

## 10. Proposed schema boundaries

Names are proposed responsibilities; the implementation plan chooses exact migration numbers after rechecking current source and schema catalog. All FKs retain existing business identifiers and avoid cascade deletion of financial history.

| Area | Additive structures / changes |
|---|---|
| Contract snapshots | Revision/snapshot and schedule-version records; draft source/finalization relationship; complete rendered data and template ID/version; signing verification and exception records. |
| Customer/party integration | Nullable party-to-`cc_customers` links and a primary contract-contact relationship; preserved handoff/lead/advisor IDs, scoped lookup/create/duplicate-review and no fuzzy legacy backfill. |
| Active inventory claim | One active agreement claim per apartment with transactional lock coordination against issuance/reservation/deletion. Reconcile existing active claims before enabling uniqueness. |
| Templates/documents | Versioned template/approval records and private revision-bound generated/signed/supporting document registry with MIME/size/digest and actor. |
| Payments | Retain `fin_deposits.id`; add payment metadata, allocations referencing existing installments/revisions, clearance evidence and reservations. A nullable legacy `installment_id` or compatibility table preserves old one-row links while allocations are authoritative. |
| Approvals/corrections | Per-operation request/decision records, immutable event/source IDs, creator/reviewer, before/after version, reason and original receipt links. |
| Capabilities | Explicit user/action/branch/project grants, grantor, version/effective/revoked timestamps and audit. Existing role grants remain eligibility input, not universal approval. |
| Financial setup | Entities, accounts, project mappings, counterparties, policy/rule versions and approved opening batches. |
| Ledger | Journal headers/lines, source-event registry, posting uniqueness, effective date, project/entity/account dimensions, reconciliations, close/reopen records. |
| Operations | Bills and bill allocations, payments, settlements, funding/commission obligations and application links. Existing customer payment does not become a second money event when journaled. |
| Follow-up/export | Assigned follow-up events, configurable reminder policy, scoped export definitions/owned sheet ranges, connection references and export run status. |

Migration must explicitly resolve the current NOT NULL single-installment relationship before a new payment can have multiple allocations. Backfill each legacy deposit to its existing installment, not by recreating schedules. Reconcile sum/uniqueness and preserve exact historic receipt snapshots. Use checks/uniqueness supported by the verified host engine plus transactional validation where SQL portability requires it.

## 11. API and client contract

Reuse the staff versioned service and shared types. These are proposed route responsibilities, not claims they already exist. Retain existing action routes as compatibility adapters to the same authoritative handlers; never leave an old single-step bypass.

| Responsibility | Proposed API surface |
|---|---|
| Register/drafts | `GET /hr/contracts` with server-scoped query/status/project/date/page; create/update/resume draft, copy, preview and issue operations. |
| Customer matching | Scoped contract-entry contact lookup/detail and explicit contact-create/link commands; duplicate-review result without cross-branch disclosure; existing handoff references revalidated. |
| Contract transitions | Per-contract amendment/cancellation request and CEO decision/application endpoints; signing scan verification/exception. |
| Documents/templates | Private upload/register/download plus template draft/version approval; no whole-contract PUT when saving a PDF. |
| Payments | Payment create/submit/return/clear/post endpoints and separate allocations; existing `/finance/deposits` delegates with capability and format checks. |
| Corrections | Linked reversal/refund request, CEO decision and different-user posting endpoints. |
| Financial records | Project setup/opening approval, bills/payments, settlement/funding/commission records, journal preview/review/post. |
| Reports/periods | Scoped project/company reports and statements; reconcile/close/reopen actions. |
| Follow-up/export | Queues/tasks/notes/reminder policy, field-scoped JSON/PDF, owned-range Sheets runs and connection lifecycle. |
| Grants | CEO-managed per-user financial capabilities with exact branch/project scope. |

Critical write shape includes expected version, idempotency key, explicit IDs and lossless USD amount/cents representation; never trust UI totals or a client-supplied branch label. Success includes authoritative state/version; errors distinguish validation/missing evidence (422), forbidden (403), conflict/stale/upgrade required (409), not found (404) and transient service failure. No success fallback or fixture identity in runtime.

Introduce a finance-contract capability/version handshake. Old clients may view compatible historical single-allocation records; if a response cannot be represented faithfully, require upgrade rather than supplying a fake first-installment projection. Old mutation routes apply USD, signing, grant, approval, evidence and concurrency checks or reject with explicit upgrade-required. Update affected staff web and consuming wrappers/types together; discover actual consumers during planning before changing shared fields. Do not narrow every legacy read type to USD and relabel old AFN data.

## 12. Export and document privacy

All PDF/JSON exports inherit object/branch/field permissions. Default JSON excludes private URLs/tokens and raw document content; private attachment retrieval is a separate authorized download. Finance exports only permitted financial fields; Manager branch document export can include the authorized deed fields. No general export becomes a public backup.

Google Sheets is one-way. CEO configures a connection and allowed export scope; selected Finance users can run allowed exports. Store credentials privately, never in frontend bundles or audit payloads. Revoke/disconnect stops future runs. Export only owned tabs/ranges, write literal values, include explicit USD columns, check every write response and keep a resumable run manifest. Retry keys/upserts must not duplicate contracts/installments or erase unrelated spreadsheet content. Do not export private IDs/photos/scans. Real account connection/writes are separate authorized actions.

## 13. Legacy data, migration and recovery

1. Read-only preflight on verified separate V2 target: engine/version, installed migrations, contracts/deposits/receipts, currency distribution, broken references, duplicate active units, grants, private-file references and receipt reconciliation. No real data is inspected in this design run.
2. Back up schema/data/private files through the approved operational process and rehearse on disposable data matching the engine. Preserve UID mappings, original IDs, historical drafts and receipts.
3. Add structures, then backfill deterministic one-deposit/one-installment allocation links, document provenance and grandfathered approval evidence. Do not invent a missing historical reviewer, signed scan, receipt amount or journal opening event.
4. Legacy non-USD records remain accessible as clearly labelled historical read-only records, separately filtered and excluded from USD totals, new allocations, posting and conversion. If discovered, report their unresolved balance and block claims that USD-only reports represent all historical business. Any future conversion/settlement is separately authorized scope.
5. Existing USD postings remain historical facts even if old process lacked independent reviewer/signature proof. Mark provenance rather than retroactively rejecting or forging them. New mutations follow new controls. Financial openings link to pre-cutover facts so journal backfill and opening balances do not double count.
6. Choose per-project accounting cutover and reconcile before enabling financial finalization. Existing activity is included either through a supported reconstructed reviewed event or reconciled opening amount, never both. No active client writes during final reconciliation/activation.
7. Roll out matching service/clients and capability gates, then enable new writes only after acceptance. Failed partial DDL uses inspected forward repair; do not blindly rerun migrations or drop data-bearing additions.
8. On application rollback, disable affected writes and retain schema/history. Restore matching backup/source only under an explicit recovery decision that accounts for events since backup; never erase new receipts by rolling code back alone.

Fresh installs start with empty business catalogs. Update fresh and additive migration paths, shared schema catalog and dated deployment baseline together during implementation; preserve the old dated baseline. No schema version/migration order is invented now.

## 14. Security, reliability and performance

| Risk | Required control |
|---|---|
| Cross-branch IDs/files/exports | Server object checks for read/write/download, scoped grant verification and explicit denied-action tests. |
| Double issue/collect/post/refund | Consistent row-lock order, active claim/source uniqueness, idempotency and concurrent HTTP tests. |
| Self-approval or permission escalation | Stable actor IDs, selected-user scope grants, CEO-only assignment and current authorization before replay. |
| Hidden document or historical mutation | Full snapshots, immutable posted records, content digests, versioned files and append-only corrections. |
| Forged uploads or public files | Authenticated private storage, MIME/content/size checks, ownership binding, safe download headers and no executable paths. Proposed limits: 20 MiB PDF, 8 MiB image, configurable only with compatible host limits. |
| Closed-period bypass | Effective-date validation for every operational and journal mutation, audited CEO reopen and unchanged independent approval. |
| Accounting incompleteness | Approved setup/cutover and visible unmapped source-event queue; final statements/close blocked until reconciliation. |
| Lost network response | Safe retry key binds actor/request; conflicting payload rejects; no duplicate entry or successful-looking offline mutation. |
| Spreadsheet injection/data loss | Literal writes, owned ranges, minimal fields, resumable runs and checked provider errors. |

Proposed acceptance budgets, to be measured in disposable V2 tests: paginated scoped register/queue requests p95 under 1 second with 10,000 contracts and representative indexes; preview readiness under 3 seconds for 20 parties/100 installments on test desktop; background export batches with bounded requests and visible progress. These are design targets, not measured results. Missing evidence/host limits remain acceptance findings rather than passing claims.

## 15. Stages and acceptance evidence

Stage 1: complete contract persistence/field/date mapping, USD enforcement, stable drafts/copy, scoped grants foundation, project preparation tools, explicit customer lookup/link/create/duplicate review and handoff/advisor preservation, issued snapshots, template approval, register/history, private documents and tested print/PDF/signing. Financial posting controls must remain authoritative throughout; no intermediate deployment weakens the old flow.

Stage 2: multi-allocation payments, clearance/evidence, independent posting, exact receipts, reviewed amendment/cancellation impact, refunds/reversals and in-app follow-up. Legacy migration/reconciliation is tested alongside these changes.

Stage 3: approved accounting setup/openings, journal and operational mapping, bills/payables, settlements/commissions/funding, project/company reports, reconciliation/close and exports. All agreed scope remains required even though delivered in stages.

| Acceptance ID | Evidence required before relevant stage is accepted |
|---|---|
| A01 Parity | Feature matrix maps every reference capability to an integrated flow, source-only helper, approved exclusion or USD-only override. |
| A02 USD | Server rejects AFN/EUR on all new mutation paths; UI/print/JSON/Sheets show USD; legacy currency unchanged and totals exclude it explicitly. |
| A03 Roles | Positive/negative role/action/branch/project tests, including direct API/download/export, revoked grants and replay. |
| A04 Contracts | Draft resume/copy/ID preservation; complete save-reload; scoped customer lookup/link/create/duplicate review for direct and handoff/multiple-buyer flows; preserved advisor IDs; concurrent issue; valid schedule; snapshots unchanged after project/contact/template edits. |
| A05 Documents | Approved samples, both languages/calendars, long multiparty/many-installment pagination, private evidence, scanned QR from actual PDF and visible missing-asset failures. |
| A06 Collections | Partial/early/multi-allocation, pending overcollection race, method evidence/clearance, no self-post and signing condition/exception enforcement. |
| A07 Corrections | CEO approvals, separate poster, partial/multiple refunds without over-refund, amendment schedule history, cancelled-unit release only after settlement. |
| A08 Accounting | Balanced source-unique journals, setup/cutover/no-double-count checks, both agency arrangements, bounded rules and account drill-down. |
| A09 Periods/reports | As-of/date-range reproducibility, incomplete setup/unmapped/legacy warnings, reconciliation and closed-period/reopen controls. |
| A10 Exports | Permissioned field projections, literal Sheets values, owned-range isolation, revoke/disconnect, partial failure/retry and no duplicate output. |
| A11 Migration | Disposable fresh and populated upgrade rehearsals, partial-failure recovery, unchanged old IDs/receipts, native/private/config compatibility inventory. |
| A12 Product | English/Dari/RTL, keyboard, narrow mobile/tablet/desktop, loading/empty/error/forbidden/conflict, measured performance and independent candidate QA. |
| A13 Delivery | Matching builds/private routing and manual update instructions; verified separate V2 target and post-upload authorized UAT before any hosted acceptance claim. |

Record Passed, Failed, Blocked and Not tested per case and exact candidate. A design review, file existence or fixture browser test is not hosted/release acceptance. No product test has run for this new feature yet.

## 16. Builder choices and owner review

Builder may choose exact module/file/table names, indexes, PDF library after the bounded spike, test organization and migration numbering after current-source checks. This does not permit changing approved roles, USD-only scope, payment controls, privacy or required features.

Design calls presented for owner review: complete snapshot model; independent per-user financial grants; orthogonal signing/approval states; immutable allocation/schedule history; USD-cent arithmetic; journal/source-event model; bounded configurable rules; legacy read-only non-USD treatment; template-driven exact mandatory fields; proposed file/performance limits and staged rollout/cutover.

After reviewer feedback is resolved, present this concrete design for owner approval. On approval, create the detailed implementation plan. No product code, database migration, credentials, generated deployment package, commit or push is part of this design work.
