# Presale contracts, installment collections and CEO project accounts

Date: 5 December 2026.
Status: requirements interview settled through Q36, with the owner's final USD-only correction. Full design pending review/approval. This is not an approved implementation design.
Method: Matt Pocock grilling, in rounds. Record confirmed decisions separately from recommendations; ask dependent questions only after their prerequisites are settled.

## Owner-confirmed scope

The owner requested:

1. Every feature from `Attaie-properties-contract-system-main.zip` within the existing CRM.
2. Managers can create contracts for presale apartments.
3. Finance users follow up installments according to the installment schedules Managers enter in contracts.
4. CEO can view a complete financial picture/balance sheet for each project.
5. Use Matt Pocock's grilling skill and document the requirements discussion.

The high-level scope and Q1–Q36 are settled, subject to the authoritative USD-only correction below. Actual project/accounting values remain approved setup inputs, and concrete design proposals still require review. Historical question wording is preserved as an interview record; superseded currency recommendations are not current requirements.

## Authoritative final correction — USD only

The owner answered: "yes to all but the only currency would be us dolors".

- US dollars (`USD`) are the only currency for new contracts, installments, payments, refunds, accounts, expenses, funding, commissions, reports and exports in this scope.
- AFN/EUR transaction support, currency selectors, exchange-rate entry/review and conversion reporting are removed from the active design. This supersedes the currency portions of Q7, Q12, Q13, Q30 and the proposed EUR addition in Q34.
- Q35 cheque/other methods and Q36 safe copy-to-draft are confirmed.
- Preserve any existing non-USD records with original identifiers/currency/history. The interview does not authorize relabelling, automatic conversion, deletion or mixing their balances into USD totals. The design must present a safe legacy handling policy.
- This concludes the product-choice interview. It does not approve implementation, hosted mutation or deployment.

### Confirmed Round 1 decisions

On 5 December 2026, the owner answered "yes to all" to the four resumed interview questions:

1. Each project needs full accounts covering assets, liabilities, equity, income, expenses, cash flow and customer balances, beyond sold/paid/remaining totals.
2. Managers may issue presale contracts directly within their branch, with CEO visibility and without mandatory CEO approval for each agreement.
3. Managers may originate contracts for eligible presale apartments without a completed Sales handoff; link an existing handoff when available.
4. Finance may allocate one customer payment across several installments and issue one receipt showing those allocations. Preserve the contractual schedule and update collected balances only after posting.

This answer does not settle ownership, accounting treatment, exchange rates, posting authority, allocation order, overpayments, refunds, inventory transitions or amendments. It does not approve an implementation design.

### Confirmed Round 2 decisions

The owner answered "yes to all" to Q5–Q10:

1. Support both projects Attaie owns/develops and projects sold for another owner, recording Attaie's role per project and distinguishing its money from collections for others.
2. Keep separately traceable project financial records and a CEO company-wide overview, with explicit inter-project transfers. Shared bank accounts are allowed.
3. Support USD and AFN contracts/payments, preserve original amounts, record an explicit rate for payment/contract currency differences and preserve posted transaction rates.
4. Support reviewed opening balances and remaining installments at an agreed opening date for existing projects, preserving existing records and receipts and avoiding double counting.
5. An issued contract blocks another active contract for the apartment. A draft leaves it available. Release after cancellation requires authorization.
6. One Finance user enters a payment; a different authorized approver posts it before the official receipt and collected balances become final. Pending payments are separate; self-approval is prohibited.

Developer settlement rules, company/legal-entity structure, reporting currency, approval assignments, opening date/amounts and cancellation policy remain open. No default rate, historical amount, import, implementation or deployment is approved by this answer.

## Reference and implementation boundaries

- Source analysis: [CRM HR contracts proposal](../../../outputs/contract-system-analysis-20261205/CRM-HR-CONTRACTS-PROPOSAL.md), with linked frontend/backend evidence.
- Reference archive SHA-256: `86f0a36daa1cd54fe0ce797dc83adc261b5beb1209d1122f74db3c62a517d6e7`.
- Reuse existing CRM staff authentication, inventory identifiers, branch controls, Manager workflow, Finance ledger and UI Variant 1.
- Preserve existing V2 business data, contract IDs, receipts, uploads, settings and Firebase mappings.
- User-visible feature parity includes reconstructing incomplete features reliably; reference bugs, synthetic identities, simulated persistence and public identity disclosure are not acceptance criteria.
- Account for existing capabilities and source-only/unwired tools explicitly. A helper or component existing in the ZIP does not establish a functioning integration.
- This interview changes documentation only. Implementation follows a reviewed design and explicit shared understanding. No deployment, hosted mutation, migration or commit/push is part of this interview.

## Feature inventory to resolve

| Area | Requested scope / outstanding detail |
|---|---|
| Project and apartment preparation | Existing inventory, seller/construction parties, boundaries, individual units and floor-pattern tools |
| Contract entry | Multiple parties and portraits, identity/address fields, prices/currencies, dates, installments, clauses, notes and preview |
| Contract lifecycle | Draft/resume, issue, review/approval semantics, amendments, cancellation, duplicate/copy behavior, inventory effects |
| Official document | Reference deed content, branding, signatures/thumbprints/seals, QR, A4 printing, direct PDF and JSON export |
| Templates | Reusable clauses, office details, template versions, authorized maintenance and preserved issued content |
| Document registry | Generated originals, signed scans, deeds, buyer/seller evidence, private downloads and revision linkage |
| Register | Search, filters, pagination, status chips, counts, progress and permitted actions |
| Finance collections | Due/overdue schedules, payment entry/allocation, posting/reversal, receipts, reminders and follow-up history |
| Project finances | Contract totals, collections, balances, expenses/payables, commissions and project accounting/reporting definition |
| CEO access | Per-project and cross-project access, drill-down, balances as of a date, exports and approval powers |
| Audit and verification | Durable server history, reasoned amendments, opaque public QR and minimal authenticity response |
| External export | Google authorization, one-way spreadsheet export/update, scope, privacy, failure handling and currencies |
| Languages/devices | English/Dari, RTL/LTR, self-hosted fonts, responsive UI, keyboard access and reliable printed pagination |

Developer diagnostics/setup controls in the ZIP require separate treatment as operational tools rather than ordinary staff workflow. Automated reminders are an owner decision to explore; they were not established as a reference feature.

## Decision tree

Current-source fact check: Finance implements customer installment collections, not a full project accounting ledger. `staff-service/database/040-hr-finance.sql:49` defines installment rows; line 64 defines deposits with payment-method labels, without a cash/bank account relationship or journal debit/credit entries. `apps/staff/src/financeMetrics.ts:21` derives scheduled/posted collection metrics by currency. The specialist found no chart of accounts, general journal, project expense/payable or commission implementation in the reviewed staff source/schema/UI. CEO has global read visibility in existing workspace routing but does not acquire Manager issuance or Finance posting authority merely from being CEO. Full project financial statements therefore require additional records and rules.

Authorization follow-up for the eventual design: Finance workspace reads are branch-scoped, but the reviewed deposit write path checks the Finance role and loads raw record IDs without a corresponding project-branch check (`staff-service/src/Completion.php:288`). This is a static source finding, not a tested exploit. The implementation acceptance matrix must include direct cross-branch Finance write denials, not only filtered screens.

```text
Confirmed goal: all reference contract capabilities in CRM + project financial visibility
|
+-- Financial scope (Q1)
|   +-- Ownership/agency and whose money is collected
|   +-- Accounting entity/project boundaries and opening balances
|   +-- Revenue/cost/advance recognition, expenses, payables, capital and financing
|   +-- Currency/rates, reports as of a date, reconciliation and period closing
|
+-- Issuance authority (Q2)
|   +-- Required evidence, approval thresholds and inventory reservation/sale state
|   +-- Changes after issuance, cancellation, refunds and reissue
|
+-- Contract origination (Q3)
|   +-- Closed-deal handoff versus direct Manager creation
|   +-- Customer matching, sales advisor attribution and negotiated pricing
|
+-- Collection flexibility (Q4)
|   +-- Allocations, payment methods/currencies and proof
|   +-- Posting authority, reversals, overpayments/refunds and receipt history
|   +-- Follow-up tasks, reminders, escalation and customer statements
|
+-- Document parity and lifecycle (later round)
|   +-- Approved text/branding, templates, signatures and document versions
|   +-- Private attachments, exports, verification and audit presentation
|
+-- Delivery and acceptance (later round)
    +-- Existing data compatibility, rollout order and role/device test matrix
```

Tree ordering is a dependency guide, not an implementation commitment. Recompute the next question frontier from the owner's answers.

## Round 1 — confirmed business decisions

### Q1 — Meaning of CEO project balance sheet

Should the CEO receive full project accounts: an as-of-date balance sheet showing assets, liabilities and project equity, plus separate collections/receivables, expenses/payables, cash-flow and profit/loss reports?

Recommendation: yes. This is broader than the reference's sold/paid/remaining summary. It requires identifying the financial records and business rules underlying each report, not merely adding dashboard cards. An alternative is a sales-and-collections dashboard only.

Status: confirmed by the owner's "yes to all" response to the resumed Q1. Full project financial scope is approved; revenue recognition, legal ownership and accounting treatment remain open.

Terminology reference: the IFRS Foundation lists financial position, profit/loss, equity changes and cash flows as distinct statements: [IAS 1 overview](https://www.ifrs.org/issued-standards/list-of-standards/ias-1-presentation-of-financial-statements.html/). This supports distinguishing report types; it does not establish applicable local reporting obligations or claim IFRS compliance for this CRM.

### Q2 — Manager issuance authority

Should a Manager issue a valid presale contract directly for their branch, with CEO visibility, without waiting for CEO approval of each agreement?

Recommendation: yes, retaining current Manager direct issuance. CEO approval is an alternative if the owner wants a mandatory review gate.

Status: confirmed by the owner's "yes to all" response to the resumed Q2. Detailed branch permissions, issuance prerequisites and exceptional approvals remain open.

### Q3 — Contract origination

Should a Manager be able to create a contract directly for an eligible presale apartment even when Sales has not created a closed-deal handoff, while linking an existing handoff when one is available?

Recommendation: yes. Both entry paths should produce the same authoritative agreement and inventory checks.

Status: confirmed by the owner's "yes to all" response to the resumed Q3. Customer matching, advisor attribution and eligibility checks remain to be defined.

### Q4 — Installment payment flexibility

Current source already permits partial and early payments, but one deposit references one installment (`Completion.php:291`). Should a single customer payment also be allocated across several installments, with one receipt showing those allocations, while preserving the Manager's contractual schedule?

Recommendation: yes. Show the allocations explicitly; update collected balances only after posting, and reject collections above the remaining contract balance until a separate advance/refund policy is defined. Schedule changes belong to the agreed amendment process rather than payment entry.

Status: confirmed by the owner's "yes to all" response to the resumed Q4 for multi-installment allocation, a single allocation receipt, schedule preservation and posted collection balances. The earlier recommendation to reject overpayments was not included in the resumed question and is not an owner-confirmed decision. Allocation order, currency conversion, approval separation, overpayments, refunds and reminder channels remain open.

## Round 2 — confirmed ownership, financial setup and transaction controls

These questions follow the confirmed scope. They define supported business models and operating controls, not accounting advice or a claim of compliance with a reporting standard. Recognition rules depend on the owner's answers and remain for a later round.

### Q5 — Project ownership and agency

Should project setup support both company-owned/developed projects and projects sold on behalf of another owner, with the seller, developer and Attaie role recorded explicitly for each project?

Recommendation: yes. Record the role per project so reports can distinguish Attaie's own money from money collected for another owner. How developer settlements, commissions and jointly owned projects work remains a dependent decision.

Status: confirmed in the owner's second "yes to all" response (Q5). Settlement, commission and joint-ownership details remain open.

### Q6 — Project records and company overview

Should each project have separately traceable financial records, while the CEO can also view a company-wide overview with transfers between projects identified explicitly?

Recommendation: yes. Shared bank accounts may still be supported; separate project records do not require a separate bank account or legal entity for every project. Company/legal-entity ownership, shared-cost allocation and consolidated report rules remain dependent decisions.

Status: confirmed in the owner's second "yes to all" response (Q6). Legal-entity and consolidated reporting rules remain open.

### Q7 — Currencies and transaction rates

Should contracts and payments support both USD and AFN, retain the original currency and amount, and require an explicit recorded exchange rate whenever payment currency differs from contract currency?

Recommendation: yes. Retain the rate used for a posted transaction; a later rate change must not silently rewrite past receipts. Reporting currency, rate entry/approval, rounding and exchange differences remain dependent decisions.

Status: originally confirmed in Round 2; currency support and conversion requirements superseded by the final USD-only correction. Active rule: new contracts/payments are USD only; no exchange-rate workflow.

### Q8 — Existing projects and opening balances

Should existing projects be able to start at an agreed opening date with reviewed opening balances and remaining customer installments, while preserving existing CRM records and receipts?

Recommendation: yes. Reconcile linked existing transactions and opening amounts so they are counted once. No historical amount, upload or database reset is authorized by this decision; import/reconciliation and approval details remain to be defined.

Status: confirmed in the owner's second "yes to all" response (Q8). Actual opening date, values, reconciliation and approval remain open.

### Q9 — Contract issuance and apartment availability

Should an issued contract immediately prevent another active contract for the same apartment, while draft contracts leave it available?

Recommendation: yes. The apartment remains unavailable to another contract until an authorized cancellation releases it. Exact inventory status names, reservation expiry, public display and cancellation authority remain dependent decisions.

Status: confirmed in the owner's second "yes to all" response (Q9). Cancellation authority and precise inventory/public statuses remain open.

### Q10 — Payment entry and posting separation

Should Finance enter a payment for review, with a different authorized approver posting it before the official receipt and collected balances become final?

Recommendation: yes. Show pending payments separately and prohibit self-approval. The approver role, small-team exceptions, proof requirements and correction/reversal permissions remain dependent decisions.

Status: confirmed in the owner's second "yes to all" response (Q10). Authorized approver assignment, evidence and reversal rules remain open; no self-approval exception is approved.

## Round 3 — confirmed settlements, reporting and responsibilities

The owner answered "yes to all" to Q11–Q17 as presented in chat. Both developer collection arrangements, project reporting currency and either-currency company overview, CEO-assigned separate posting permissions, reviewed payment rates, CEO-approved material amendments/cancellation, CEO-approved opening balances, reviewed expense/funding records and separate contract/cash/recognized-income presentation are confirmed. Explicitly authorized CEO posting follows the same no-self-approval rule. Cancellation must resolve payment/refund obligations before releasing inventory. Initial Manager issuance remains direct. Actual accounting policies, amounts, exchange-rate values and approval thresholds were not selected.

### Q11 — Collections and developer settlements

For projects sold for another owner, should setup support both collecting the full buyer payment for later developer settlement and recording only Attaie's commission when the buyer pays the developer directly?

Recommendation: yes. Select the actual arrangement per project, record developer settlement terms and keep gross buyer payments, Attaie fees and amounts paid/due to the developer separately traceable. Do not assume a commission percentage or allow deductions without recorded terms.

Status: confirmed in the owner's third "yes to all" response (Q11). Actual settlement formulas, triggers, beneficiaries, joint ventures and supporting evidence remain dependent decisions.

### Q12 — Reporting currency

Should each project have a chosen reporting currency (USD or AFN), with the CEO also able to view the company overview in either currency while drilling into original amounts and applied rates?

Recommendation: yes. Show the conversion date/rates and require rates for converted totals. Never add unlike currencies into one unlabelled total. Historical transaction rates remain preserved; report conversion and exchange-difference policies remain to be defined.

Status: originally confirmed in Round 3; reporting selections/conversion superseded by the final USD-only correction. Active rule: USD reports only, with legacy non-USD data preserved separately.

### Q13 — Finance reviewer permissions

Should the CEO assign a payment-posting permission to selected Finance users, with another permitted reviewer required for each payment and CEO posting allowed only when the CEO is explicitly authorized and did not enter the payment?

Recommendation: yes. An ordinary Finance role alone does not grant posting rights, CEO visibility alone does not grant posting rights, and there is no self-approval fallback. Finance enters the exchange rate used for a payment; its reviewer checks that rate as part of posting. Branch/project scope still applies.

Status: confirmed in Round 3 for separate CEO-assigned posting permissions; exchange-rate review superseded by the final USD-only correction. User assignments and approval thresholds are setup inputs; Q16 confirms separate expense/funding approval permissions.

### Q14 — Issued contract changes and cancellation

Should Managers propose amendments/cancellations, with CEO approval required for changes to price, buyer, apartment or installment schedule, and for cancellation?

Recommendation: yes. Preserve every issued document/version and reason for change. A cancellation must resolve existing payment/refund obligations before releasing the apartment for another contract; it never deletes posted payments. Direct Manager issuance remains approved and does not acquire a CEO gate through this rule.

Status: confirmed in the owner's third "yes to all" response (Q14). Refund timing, customer agreement/evidence, pending-payment treatment and amendment limits remain dependent decisions.

### Q15 — Opening balance approval

Should Finance prepare opening balances and customer installment reconciliation, with CEO approval before those opening entries become final?

Recommendation: yes. Show how opening amounts and existing transactions reconcile, record the chosen opening date and supporting evidence, and retain an audit trail. Actual data inspection/import needs its own verified target and scope.

Status: confirmed in the owner's third "yes to all" response (Q15). Actual opening date, balances, evidence and import/reconciliation process remain open.

### Q16 — Expenses, funding and transfers

Should Finance record project expenses/vendor bills, supplier payments, investor contributions, loans, commissions and cash/bank transfers, with supporting evidence and approval by a different authorized reviewer before posting?

Recommendation: yes. Identify the project, counterparty, currency and relevant account; keep bills distinct from their payments. CEO assigns these approval permissions separately from payment-posting permission. Shared expenses require an explicit allocation rather than silently charging multiple projects.

Status: confirmed in the owner's third "yes to all" response (Q16). Account structure, investor ownership, loan terms, commission entitlement, shared-cost allocation and approval thresholds remain dependent decisions.

### Q17 — Contract value, cash and recognized income

Should CEO reports show contract value, cash collected and recognized income separately, with recognition rules documented for each project arrangement before financial statements are finalized?

Recommendation: yes. Do not treat issuing a contract or collecting money as an automatic instruction to recognize the whole amount as profit. The owner's designated accounting reviewer should define the actual recognition/cost policies; those policies are not selected by this software interview.

Status: confirmed in the owner's third "yes to all" response (Q17). The designated accounting reviewer must define actual recognition rules. No accounting recognition treatment, reporting-standard compliance or accounting policy is assumed.

## Round 4 — confirmed payment exceptions, follow-up and contract documents

The owner answered "yes to all" to Q18–Q25 as presented in chat. Confirmed: oldest-unpaid-first allocation with reasoned reviewed alternatives; blocking overcollections including pending amounts; CEO-approved reversals/refunds posted by another authorized Finance reviewer; private cash/bank evidence before posting; in-app collection follow-up with CEO visibility; incomplete drafts with mandatory issuance checks; reference deed content with bilingual print/PDF and private versioned evidence; CEO-approved templates whose updates do not rewrite issued contracts. External messaging remains undecided, and no live communication is authorized.

### Q18 — Allocation order

Should payments default to the oldest unpaid installment first, with Finance able to propose a different allocation and record a reason for the posting reviewer?

Recommendation: yes. Permit partial and early payment without silently rewriting due dates or amounts. Show each allocation on the receipt; the existing separate posting approval applies.

Status: confirmed in the owner's fourth "yes to all" response (Q18).

### Q19 — Overpayments and simultaneous entries

Should the CRM block payments above the contract's remaining collectible balance, including amounts already awaiting posting, until a separate customer-credit/advance policy is approved?

Recommendation: yes. Prevent simultaneous pending entries from overcollecting. Return/correct a pending entry when it is wrong; never silently discard excess money or rewrite a posted receipt.

Status: confirmed in the owner's fourth "yes to all" response (Q19). No customer-credit balance or advance outside the contract is approved.

### Q20 — Reversals and refunds

Should Finance request corrections/refunds with a reason and evidence, require CEO approval, and have a different authorized Finance reviewer post the reversal/refund linked to the original payment?

Recommendation: yes. Preserve the original payment and receipt, and record the correction separately. A reversal corrects a record; a refund records actual money returned. Prevent returning more than the refundable amount. Cancellation settlement/refund entitlement still follows recorded terms, not an assumed formula.

Status: confirmed in the owner's fourth "yes to all" response (Q20). Refund entitlement and cancellation terms remain open.

### Q21 — Payment methods and evidence

Should payments record method, destination cash/bank account, payer, payment date and reference, with bank proof for transfers and signed cash acknowledgment for cash collections?

Recommendation: yes. Keep evidence private and mandatory before posting. Record entry time separately from the payment date. Additional payment methods need their own evidence rules; this does not assume a payment-gateway integration.

Status: confirmed in the owner's fourth "yes to all" response (Q21).

### Q22 — Installment follow-up

Should Finance receive an upcoming/overdue installment queue with assigned follow-up tasks, customer contact notes, promises to pay and configurable in-app reminders, while the CEO sees overdue totals and follow-up progress?

Recommendation: yes. Start with in-app reminders. External SMS, WhatsApp or email sending remains a separate channel decision and is not authorized by this answer. A promise to pay does not change the contractual due date.

Status: confirmed in the owner's fourth "yes to all" response (Q22). Reminder lead times, task assignment, escalation and external channels remain dependent decisions. No automated external messages are approved.

### Q23 — Drafts and issuance checks

Should Managers save incomplete drafts but issue only when party identities/photos, seller/developer details, apartment, price/currency, clauses and a balanced payment schedule are complete?

Recommendation: yes. Support multiple parties and representatives. Down payment plus scheduled installments must equal the contract price. Signed scans may be attached after issuance; exact mandatory identity fields and signatures/evidence requirements remain to be defined.

Status: confirmed in the owner's fourth "yes to all" response (Q23). Exact identity fields, signing steps and evidence checks remain open.

### Q24 — Official documents and private evidence

Should official contract output preserve the reference deed's required content and features, use supplied Attaie branding, support Dari/English and A4 print/PDF, and provide a QR authenticity check that does not expose private identity, photo or payment details?

Recommendation: yes. Keep generated originals and signed scans linked to the contract version, with role-controlled downloads. The actual deed wording, approved sample and signature/thumbprint/seal layout still need confirmation before document implementation.

Status: confirmed in the owner's fourth "yes to all" response (Q24). Bilingual layout choice, signed-document workflow, public authenticity fields and export access remain dependent decisions.

### Q25 — Template ownership and versioning

Should the CEO control approval of reusable contract templates and clauses, while Managers use approved versions and issued contracts retain the exact template/text used at issuance?

Recommendation: yes. Changes to a template apply to future documents and do not rewrite issued contracts. Exceptional wording changes need an explicit approved path; permissions for editing draft templates remain to be decided.

Status: confirmed in the owner's fourth "yes to all" response (Q25). Template drafting and exceptional wording approvals remain open.

## Round 5 — confirmed signing, access, exports and controlled rollout

The owner answered "yes to all" to Q26–Q33 as presented in chat. Confirmed: Manager-verifiable signed scans and a posting gate with documented CEO exception; scoped Manager/Finance/Sales access and company-wide CEO visibility; selectable approved Dari/English documents and Solar Hijri/Gregorian dates; minimal public QR fields; authorized PDF/JSON and one-way Sheets exports; Finance-prepared/CEO-approved project financial setup; reconciled locked reporting periods; duplicate-aware customer matching without automatic merges; staged delivery retaining the complete scope. Actual accounting policies and setup values are operational inputs, not invented defaults. The interview has not approved implementation or hosted operations.

### Q26 — Signed contract evidence and collections

Should an issued contract remain "Awaiting signatures" until a Manager verifies its uploaded signed scan, with installment posting blocked until then unless the CEO approves a documented exception?

Recommendation: yes. Issuance still locks the apartment. A signed-scan check records the reviewer/time and does not replace the Finance payment approver or assert legal validity. Exceptions need a reason and audit history.

Status: confirmed in the owner's fifth "yes to all" response (Q26).

### Q27 — Staff access boundaries

Should Managers access their branch contracts and private party documents, Finance access assigned branch/project financial records and necessary evidence, and CEO access company-wide records, while Sales sees only its assigned deal/contract status unless separately authorized?

Recommendation: yes. Enforce the same permissions on direct API calls, downloads and exports, and audit sensitive actions. This does not automatically grant access to customer portal accounts or expand customer Android scope.

Status: confirmed in the owner's fifth "yes to all" response (Q27). Detailed field/action matrix will be presented in the consolidated design.

### Q28 — Languages, dates and public verification

Should staff choose approved Dari or English contract output, enter/view dates in Solar Hijri or Gregorian with one consistent stored due date, and use a public QR page showing only contract reference, issue date and current authenticity/version status?

Recommendation: yes. Keep identity numbers, names/photos, apartment details and payment figures off the public QR response. Generated documents use the approved language/template version and retain required signature/thumbprint/seal spaces. Exact deed wording/layout remains an approval item for the document design.

Status: confirmed in the owner's fifth "yes to all" response (Q28). No approved deed text or actual signature image is invented.

### Q29 — Exports and Google Sheets

Should the system retain PDF and JSON export and add permission-controlled, one-way Google Sheets export for the CEO and selected Finance users, with the CRM remaining authoritative?

Recommendation: yes. Exclude identity documents/photos from Sheets, show export success/failure and permit retry without duplicate rows. Spreadsheet edits do not change CRM contracts or balances. Connecting/sharing a real Google account requires its own explicit action; this interview authorizes no external writes.

Status: confirmed in the owner's fifth "yes to all" response (Q29). Export schema, inclusion of sensitive JSON fields and connection/retention details remain design items.

### Q30 — Required project financial setup

Should Finance prepare, and CEO approve, each project's ownership/entity, accounts, reporting currency, settlement/commission terms, applicable funding terms, opening date/balances and accounting-reviewer-defined recognition policies before final project financial statements are enabled?

Recommendation: yes. Require applicable values rather than inventing rates, percentages, ownership shares or accounting treatment. Mark incomplete financial reports as setup incomplete. This setup gate does not add CEO approval to each initial Manager contract issuance; contract entry keeps its own required project/seller/template checks.

Status: confirmed in the owner's fifth "yes to all" response (Q30). These are explicit project setup inputs; actual monetary/legal/accounting values are not decisions to invent during software implementation.

### Q31 — Reconciliation and period locking

Should Finance reconcile cash/bank records, with CEO approval to close and lock a reporting period, and CEO-authorized, reasoned reopening required before any change to that closed period?

Recommendation: yes. Preserve close/reopen history and original posted entries. Corrections still use the approved reversal/amendment workflows; a period reopen does not bypass separate posting approval.

Status: confirmed in the owner's fifth "yes to all" response (Q31). Closing frequency and reconciliation statement format remain configurable operational inputs.

### Q32 — Existing records and customer matching

Should Managers match existing customers before adding parties, with possible duplicates flagged for review and no automatic merge, while linking Sales handoffs/advisor attribution when available?

Recommendation: yes. Preserve existing customer, apartment, contract and receipt identifiers. Direct Manager contracts remain allowed without a Sales handoff. Any actual deduplication/import needs an approved mapping and does not silently change existing business records.

Status: confirmed in the owner's fifth "yes to all" response (Q32). Missing advisor attribution must remain explicit rather than being assigned to a synthetic person.

### Q33 — Delivery and acceptance

Should implementation proceed in reviewed stages—contracts/documents, collections/approvals, then complete project accounts/reports/exports—while keeping all approved features in the overall scope?

Recommendation: yes. Validate English/Dari, permissions, printing, migrations and existing workflows on local fixtures and the separate V2 test environment before preparing a manual cPanel update. Preserve existing data/configuration. Implementation follows an approved consolidated design/plan; staging, production deployment and real data import each require the applicable target verification and authorization.

Status: confirmed in the owner's fifth "yes to all" response (Q33) for delivery sequence and validation/preservation requirements. This is not permission to implement, deploy or change hosted data now.

## Consolidation and bounded reference-parity review

All Q1–Q33 were reconciled against the owner's five "yes to all" replies. A concise register, responsibility matrix, workflows, setup inputs and delivery boundaries are in [consolidated requirements](2026-12-05-contracts-finance-ceo-consolidated-requirements.md).

A fresh read-only reviewer compared the reference feature reports with these decisions. It found three unresolved product choices: EUR, cheque/other payment methods and safe contract copying. Source evidence is in the reference proposal's currency row and in `frontend-findings.md:19,21,43` and `backend-findings.md:12` under `outputs/contract-system-analysis-20261205/`.

The review did not ask for commission percentages, opening amounts or recognition values: Q30 already assigns these to approved project setup. The full design must propose bounded supported formulas/triggers and show an official document sample/field list for approval. Unwired floor-pattern/alternate receipt helpers must be labelled correctly in the parity checklist. Offline contracts, electronic signing and backup/restore are not established ZIP features and are not silently added.

## Round 6 — remaining reference-parity choices

### Q34 — EUR transaction support

Should EUR contracts and payments be supported alongside USD and AFN, as in the reference ZIP?

Recommendation: yes, to meet the requested feature parity. Preserve EUR originals and use the same explicit cross-currency rate/review rules. Project/company reporting selections remain the approved USD/AFN unless separately expanded. The implementation design must account for affected shared currency types, APIs and clients.

Status: resolved by the owner's final correction: USD only. EUR and AFN are excluded from new transactions and reporting; the earlier multi-currency recommendations are superseded.

### Q35 — Cheques and other payment methods

Should Finance also record cheques and named "Other" payment methods, with method-specific evidence and clearance verification before they count as posted collections?

Recommendation: yes. Keep an uncleared cheque pending, require its reference/proof and confirmation of clearance, and retain a separate posting reviewer. "Other" must identify the actual method and required evidence; it is not a way around account, evidence, signing or approval checks. No payment-gateway integration is implied.

Status: confirmed in the owner's final "yes to all" response, subject to USD only. Source types include cheque/other; clearance/evidence and separate posting rules are approved.

### Q36 — Safe contract copying

Should an authorized Manager copy a contract into a new draft, clearing buyer identities/photos and requiring a fresh eligible-apartment selection and review before issuance?

Recommendation: yes. Copy reusable terms/clauses only as editable draft content. Never copy the issued serial, signatures, payment history, QR identity, approval history or inventory lock. Keep the source link for audit and revalidate current templates, price, schedule, permissions and apartment availability on issuance.

Status: confirmed in the owner's final "yes to all" response, subject to USD only. A copy is a new draft and must not inherit issued identity, private buyers, financial history or inventory locks.

## Interview record

| Round | Owner response | Confirmed decisions | Next frontier |
|---|---|---|---|
| 1 | "yes to all" (5 December 2026) | Full project accounts; Manager direct branch issuance; direct origination with optional Sales handoff; multi-installment payment allocation with one receipt, preserved schedule and posted balances | Q5–Q10: project role, project/company records, currencies, opening balances, inventory lock and posting separation |
| 2 | "yes to all" (5 December 2026) | Both ownership/agency modes; separate project records and company overview; USD/AFN and preserved rates; reviewed opening balances; issued-contract apartment lock; separate payment entry/posting and no self-approval | Q11–Q17: settlements, reporting currency, approval assignments, amendments/cancellation, opening approval, expense/funding records and income presentation |
| 3 | "yes to all" (5 December 2026) | Developer settlement modes; project/company reporting currencies; CEO-assigned reviewer permissions and reviewed rates; CEO-approved material amendments/cancellation and opening balances; reviewed expenses/funding; separate income presentation | Q18–Q25: allocation, overpayments, reversals/refunds, evidence, follow-up, issuance checks, official documents and templates |
| 4 | "yes to all" (5 December 2026) | Reviewed allocation alternatives; overpayment block; reviewed reversals/refunds; payment evidence; in-app follow-up; mandatory issuance checks; bilingual versioned documents and private evidence; CEO-approved templates | Q26–Q33: signing, access, languages/dates/QR, exports, required setup, period locks, matching and delivery |
| 5 | "yes to all" (5 December 2026) | Signing gate and exception; scoped access; languages/dates/minimal QR; authorized exports; approved financial setup; period locks; safe matching; staged delivery retaining full scope | Consolidated all Q1–Q33; read-only parity review found Q34–Q36 |
| 6 | "yes to all but the only currency would be us dolors" | USD only throughout new scoped financial workflows; AFN/EUR/conversion requirements superseded; cheque/other collections and safe copy-to-draft approved | Full design: existing CRM integration, document/setup review items, legacy non-USD preservation and acceptance/migration design |

## Design and acceptance status

- Requirements: product-choice interview settled through Q36, with authoritative USD-only override. Project values and concrete design review remain.
- Approach: existing CRM extension proposed in the full design; owner approval of the concrete design is pending.
- Implementation plan: not yet written for this expanded scope.
- Application changes/migrations: none from this interview.
- Tests for the expanded feature: not run; no implementation candidate exists.
- Deployment: not authorized by this interview.

The decision tree is resolved with USD-only scope. See [full design](2026-12-05-contracts-finance-ceo-design.md) for the proposed role/action matrix, field/accounting model, API/schema responsibilities, parity coverage, migration/recovery and acceptance tests. Present it for owner approval before creating the implementation plan or changing product code.
