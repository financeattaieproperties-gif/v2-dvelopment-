# Presale contracts, collections and project accounts: consolidated requirements

Date: 5 December 2026.
Status: Q1–Q36 settled, including the owner's final USD-only correction. This is the current requirements consolidation, not an approved technical design or implementation plan.

Decision record: [requirements interview](2026-12-05-contracts-finance-ceo-requirements.md).
Reference analysis: [feature comparison and source evidence](../../../outputs/contract-system-analysis-20261205/CRM-HR-CONTRACTS-PROPOSAL.md).

## Latest owner direction: USD only

The owner approved the remaining choices with one explicit change: US dollars are the only currency. All new scoped contracts, payments, expenses, funding, commissions, refunds, accounts, reports and exports use `USD`. No AFN/EUR selectors, exchange-rate workflow or conversion reporting is in scope. This overrides earlier multi-currency questions.

Existing non-USD business records must retain their original currency/history and cannot be relabelled or counted as USD. Handling those legacy records is a migration/design responsibility; no conversion or deletion is authorized.

## Purpose and scope

Bring every user-facing capability of the supplied contract-system ZIP into the existing CRM, reconstructed with durable server behavior and existing access controls. Add full project financial accounts beyond the reference's collection summaries.

Here, HR contracts are apartment sale/presale agreements prepared by Managers. Employee employment contracts are outside this scope.

The Manager creates contracts for eligible presale apartments, Finance follows and collects the contractual installments, and the CEO sees project and company financial information. Preserve existing customer, apartment, contract and receipt identifiers and existing business data.

The reference archive is `Attaie-properties-contract-system-main.zip`, SHA-256 `86f0a36daa1cd54fe0ce797dc83adc261b5beb1209d1122f74db3c62a517d6e7`. Reference defects, synthetic identities, simulated persistence, public private-document URLs and unrestricted mutation are excluded from feature parity.

## Confirmed decision register

| Question | Confirmed requirement |
|---|---|
| Q1 | Full per-project accounts: financial position, income/expenses, cash flow, customer balances and supporting records. |
| Q2 | Managers issue within their branch directly; CEO visibility does not impose approval on each initial issuance. |
| Q3 | Direct eligible-apartment origination or linked Sales handoff. |
| Q4 | Allocate one payment across installments, with one allocation receipt; preserve schedule and update collected totals after posting. |
| Q5 | Support Attaie-owned/developed projects and sales for another owner, with the role explicit. |
| Q6 | Traceable project records, company overview and explicit inter-project transfers; shared bank accounts allowed. |
| Q7 | Superseded by final correction: USD-only new transactions, without currency conversion. |
| Q8 | Reviewed opening balances/remaining installments for existing projects without double counting existing records. |
| Q9 | Issued contracts lock apartments; drafts do not. Authorized cancellation is required to release inventory. |
| Q10 | Different people enter and post payments; separate pending payments; no self-approval. |
| Q11 | Support full buyer collections/developer settlement and direct-to-developer payment with Attaie commission. |
| Q12 | Superseded by final correction: USD-only reports; preserve legacy non-USD separately. |
| Q13 | CEO assigns posting permissions; explicitly permitted CEO posting follows no-self-approval. Exchange-rate review removed by final correction. |
| Q14 | CEO approval for Manager-proposed material amendments/cancellation; preserve versions and settle obligations before inventory release. |
| Q15 | Finance prepares opening balances/reconciliation; CEO approves finalization. |
| Q16 | Reviewed project bills, expenses, supplier payments, commissions, funding, loans and transfers; explicit shared-cost allocation. |
| Q17 | Separate contract value, cash collected and recognized income; accounting reviewer defines recognition rules. |
| Q18 | Default to oldest unpaid installment; reasoned alternative allocation requires posting review. |
| Q19 | Block overcollection including pending payments; no out-of-contract credit/advance policy approved. |
| Q20 | Finance requests evidenced reversal/refund, CEO approves and another authorized Finance reviewer posts; preserve original receipt. |
| Q21 | Cash/bank destination, payer, payment date, method and reference; private proof required before posting. |
| Q22 | Finance upcoming/overdue queue, assigned tasks, notes, promises to pay and configurable in-app reminders; CEO oversight. |
| Q23 | Incomplete drafts allowed; complete party/project/apartment/terms data and balanced price/schedule required to issue. |
| Q24 | Reference deed content/features with Attaie branding, Dari/English A4 print/PDF and private version-bound documents. |
| Q25 | CEO approves reusable templates/clauses; issued wording remains frozen. |
| Q26 | Awaiting-signature status until Manager verifies scan; posting blocked unless CEO documents an exception; independent Finance review remains. |
| Q27 | Branch/project-scoped staff records and evidence; CEO company-wide; Sales assigned deal/status unless separately authorized. |
| Q28 | Approved Dari/English output, Solar Hijri/Gregorian entry/view and one consistent due date; minimal public QR projection. |
| Q29 | Permissioned PDF/JSON and one-way Sheets exports; CRM authoritative; no identity documents/photos in Sheets. |
| Q30 | Finance-prepared/CEO-approved project financial setup before final statements; no invented rates, terms or accounting treatment. |
| Q31 | Reconciliation and CEO-approved period locking/reopening with history; posting approval still applies. |
| Q32 | Match existing customers, flag possible duplicates, never merge automatically; preserve IDs and available attribution. |
| Q33 | Reviewed stages: contracts/documents, collections/approvals, complete accounts/reports/exports; all approved scope retained. |
| Q34 | Owner chose USD only, superseding the EUR proposal and earlier AFN support. |
| Q35 | Cheque/other collections allowed with method-specific proof, clearance where applicable and independent posting review. |
| Q36 | Copy to a fresh draft with buyers/photos cleared, a fresh eligible apartment and full revalidation; no inherited issued/financial identity. |

## Responsibilities confirmed in the interview

| Role | Responsibilities and boundaries |
|---|---|
| Manager | Prepare branch contracts/parties and drafts, issue eligible contracts directly, verify signed scans and propose material changes/cancellation. Cannot independently post payments or approve their own financial entry. |
| Finance entry user | Record evidenced payments/allocations, perform installment follow-up, prepare financial entries/setup/opening reconciliation and request corrections/refunds within assigned branch/project scope. |
| Authorized reviewer | Post another person's entries only within separately assigned permissions and branch/project scope; check payment evidence/allocations and USD. Ordinary Finance membership does not grant all approval permissions. |
| CEO | Company-wide visibility; assign financial permissions; approve material amendments/cancellation, refund requests, opening setup and period locks/reopening. Posting requires explicit permission and cannot approve the CEO's own entry. |
| Sales | Assigned deal/contract status and available advisor attribution. No automatic private party-document or full financial access. |
| Public QR visitor | Contract reference, issue date and authenticity/version status only. No names, identities, images, apartment details, amounts or private downloads. |

Customer portal access and customer Android changes have not been added to this interview's scope. Existing affected workflows still need regression coverage.

## Main workflows

### Contract

1. Choose a prepared project and eligible apartment, with an existing handoff when available.
2. Match existing customers, record multiple parties/representatives and complete the required identities, images, apartment description and terms.
3. Save an incomplete draft or complete the balanced down-payment/installment schedule and preview.
4. Issue within the Manager's branch, preserving the issued document version and locking the apartment.
5. Print/download the approved-language document and attach signed evidence.
6. Manager verifies the signed scan. Payment posting requires this state or a documented CEO exception.
7. Material changes/cancellation follow CEO approval and preserve issued versions and financial obligations.

### Collections

1. Finance works the upcoming/overdue queue and records contact notes/promises without changing due dates.
2. Record a USD payment, cash/bank destination and private method-specific evidence. Cheques remain pending until clearance verification.
3. Allocate oldest unpaid first or propose a reasoned alternative; include pending amounts when checking remaining collectible balance.
4. A different permitted reviewer posts after checking scope, evidence, signing condition, allocations, USD and any clearance condition.
5. Create the final receipt and update posted balances. Historical receipts retain their original figures.
6. Corrections/refunds preserve the original record, require CEO approval and another authorized Finance poster.

### Project accounts

1. Finance prepares actual project/entity/account/currency/settlement/funding/opening and accounting policy inputs; CEO approves setup.
2. Record customer collections and developer settlements separately from fees/commissions according to the project arrangement.
3. Record bills, payments, funding and transfers with evidence and separate approval; allocate shared costs explicitly.
4. CEO reviews USD project reports and the company overview; legacy non-USD items are disclosed separately and never added as USD.
5. Finance reconciles accounts; CEO closes periods. Reopening requires reason/authorization and preserves all approval controls.

## Required project setup values, not invented defaults

The following values must be supplied through approved setup or mapped from verified existing records. Approval of the software requirement is not approval of any actual value:

- Project seller/developer, Attaie role, legal/accounting entity and applicable ownership/funding arrangements.
- USD cash/bank accounts, project mapping and accounting account structure.
- Developer settlement terms, commission basis/rates/beneficiaries and applicable loan/investor terms.
- Opening date, balances and linked customer/installment reconciliation.
- Accounting-reviewer-defined recognition/cost policies and USD-cent rounding treatment. No conversion policy is needed for new USD-only workflows.
- Authorized reviewers and their branch/project scope; financial approval thresholds if configured.
- Approved office details, legal deed wording, template/language versions and signature requirements.
- Reminder timing, follow-up assignments, escalation configuration and closing calendar.

Real credentials, IDs, balances and signed documents are not fixtures. No live import or setup mutation has been authorized by the interview.

## Reference capabilities that the design must account for

The original request covers these even where a separate yes/no interview question was unnecessary:

- Project/apartment preparation, individual unit entry and useful floor-pattern tools using existing inventory identifiers.
- Complete seller, representative and buyer details; apartment dimensions, four boundaries, pricing, clauses and notes.
- Draft save/resume, complete preview, stable numbering and versioned issued documents.
- Searchable/filterable/paginated register with status/counts/payment progress; search must include older records.
- A4 continuation pages for long content, monetary words, portraits, signatures/thumbprints/seals and downloadable PDF.
- Private categorized generated/signed/supporting files linked to contract revisions.
- Durable history, exact historical receipts, permissions and minimal public authenticity verification.
- Project/commission reporting and authorized JSON/Sheets export.
- Complete English/Dari, RTL, responsive and keyboard behavior within the existing UI Variant 1 foundation.

Reference-only developer diagnostics and unwired helper components must be identified explicitly rather than called functioning product features. Integrating the floor-pattern helper and richer receipt presentation is design/parity work; their presence in source is not evidence that the original UI used them.

## Resolved choices from the completed gap review

| Question | Source gap | Owner resolution |
|---|---|---|
| Q34 | ZIP supports EUR and prior questions included AFN. | USD only; exclude new AFN/EUR and exchange-rate/conversion features. Preserve any existing non-USD records separately. |
| Q35 | ZIP payment types include cheque/other; prior evidence rules covered cash/bank. | Approved: evidenced cheque/other records, clearance where applicable and separate posting review before counting collections. |
| Q36 | ZIP Duplicate did not establish safe persistent copy semantics. | Approved: fresh draft with buyers/photos cleared and a newly selected eligible apartment; no copied issued identity, signatures, payments, QR, approvals or locks. |

The comparison used the linked source reports, with a fresh read-only reviewer. These are requirements findings, not new runtime tests or release QA.

The full design must also present these concrete items for review rather than hide them under "configurable":

- A starting deed sample based on the reference, exact required identity/party fields, template-drafting permissions and exceptional-clause handling. CEO approval and immutable issued versions are already confirmed.
- Bounded commission/settlement/funding formulas, triggers and approval rules. Actual rates, dates, account mappings, opening values and recognition policies remain Q30 setup inputs.
- A role/action/field matrix, migration/legacy-record treatment, export fields/connection lifecycle and acceptance matrix.

Search, pagination, durable audit, portrait handling, monetary words, long-document pagination, historical receipts and export error handling are normal parity/correctness requirements, not reasons for more broad feature interviews. Offline contract mutation, electronic signing and backup/restore are not established reference features and are not added implicitly.

## Delivery and verification boundaries

- Requirements and design work are authorized; implementation still follows shared understanding and approved design/plan.
- Preserve unrelated working-tree changes, existing data, configuration, Firebase mappings, private files and stable inventory identities.
- Follow the repository's separate V2/testing database rules. Verify the actual target before external operations; no main-domain change is inferred from this interview.
- Proposed schema/API/configuration/deployment changes must account for compatibility documentation and the selected dated baseline before implementation.
- Rehearse migration and recovery with fictional/disposable data. Do not apply fresh-install SQL over an existing business database.
- Test affected roles/actions, direct API/file/export authorization, concurrent issuance/posting, bilingual screens, print/PDF and existing workflows.
- Prepare a manual cPanel update with public/private materials separated when delivery is authorized. Packaging is not hosted verification.
- Implementation, migrations, builds, authenticated hosted checks and production deployment have not occurred as part of this interview.

## Next step

Review the [full design](2026-12-05-contracts-finance-ceo-design.md) for extending the existing CRM. Concrete project/accounting setup values remain gated operational inputs; they must not be silently fabricated during design or development. Implementation planning follows owner approval of the design.
