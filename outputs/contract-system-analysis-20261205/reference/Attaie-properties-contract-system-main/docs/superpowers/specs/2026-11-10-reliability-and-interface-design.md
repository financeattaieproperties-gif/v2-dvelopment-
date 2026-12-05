# Attaie Contracts: Reliability and Interface Roadmap

Date: 2026-11-10
Status: Proposed design for review; implementation has not started.

## Purpose

Make the existing contract system reliable, enforce permissions on the server, and give every application tab the same visual and interaction format. Preserve the Attaie identity, Dari/English support, cPanel deployment, and existing legal document content.

This document is the shared specification for:

- [Implementation plan](../plans/2026-11-10-system-implementation.md)
- [UX/UI audit and implementation plan](../plans/2026-11-10-ui-ux-consistency.md)

## Evidence and limits

Reviewed the React components, API service, PHP endpoints, database schema, styling, navigation, translation helpers, PDF utilities, and deployment instructions. The source review covers every rendered tab: Contracts, Inventory, Contract Wizard, Preview, Payments, Audit, and Developer Guide. FigmaWorkflowView exists in source but is not a rendered application tab in App.tsx.

Baseline from the preceding repository analysis: `npm run lint` passed; `npm run build` passed; six tests passed through `npx tsx --test src/services/api.test.ts src/utils/projectInventory.test.ts`. The build reported a 674 KB main JavaScript chunk before gzip. These checks establish compilation and the existing narrow unit coverage, not production correctness. PHP is unavailable locally. No authenticated browser walkthrough, screenshot comparison, live database test, or production probe was performed. Browser and database validation are required implementation tasks.

## Approaches considered

| Approach | Benefit | Cost / risk | Proposal |
|---|---|---|---|
| Patch each defect and restyle each tab separately | Small first changes | Repeated markup and inconsistent behavior remain | Reject as the long-term approach |
| Improve existing stack with server services, explicit API models, and shared UI primitives | Preserves workflows and hosting; staged migration | Requires coordinated API/client releases | Recommended |
| Rewrite frontend and backend around a new framework | Clean starting point | Highest migration and regression risk; delays fixes | Outside this plan |

The recommendation is the planner's proposal, not a previously approved product decision. This request authorizes planning only. Do not implement, migrate a live database, publish, or change legal clauses from these documents alone.

## Fixed constraints

- Keep React 19, TypeScript, Vite, Tailwind, PHP sessions, and MySQL/cPanel.
- Keep database credentials server-side; never commit real credentials or uploads.
- Preserve Dari and English and the existing currencies USD, AFN, and EUR.
- Preserve existing contract IDs, receipt history, document references, and legal wording during migration.
- Edit source files; generate `dist/` through the build.
- Preserve document-specific A4 formatting and 3x4 buyer photographs.
- Use existing Lucide icons and fonts unless a verified missing requirement warrants a change.
- Use the current teal/navy/brass identity with semantic tokens and opaque application surfaces.
- All seven tabs share the same shell, heading, toolbar, content surface, controls, status styles, and feedback patterns.
- Print documents use a separate presentation layer; shared application chrome must not change their legal layout.
- No new hosting service, UI framework replacement, dark theme, or marketing homepage is required.

## Proposed authorization model

Implement the matrix once on the backend and mirror it for UI affordances. Existing `permissions` arrays must not override these role boundaries.

| Capability | Public | Sales (`user`) | Finance | Admin |
|---|---|---|---|---|
| Verify minimal public record | Yes | Yes | Yes | Yes |
| Read full contracts | No | Own only | All | All |
| Create contract | No | Own | No | Yes |
| Edit contract content | No | Own draft/rejected, unlocked | No | Unlocked draft/rejected |
| Submit contract | No | Own draft/rejected | No | Yes |
| Review, approve, reject, lock, unlock | No | No | No | Yes |
| Read payments | No | No | Yes | Yes |
| Record/correct payments | No | No | Yes | Read only |
| Manage projects/apartments/users | No | No | No | Yes |
| Read durable audit history and technical settings | No | No | No | Yes |

Finance-only payment writes follow the current UI intent; the current API also allows admin writes, so this is an explicit proposed policy change. Admin payment read-only behavior must be confirmed when the plan is approved. Sales receives no financial ledger through nested contract fields or public verification. Price and agreed installment schedule remain part of its own contract workflow.

## Proposed contract workflow and inventory rules

- Sales creates drafts and submits own unlocked drafts or rejected contracts.
- Admin moves submitted to under_review; under_review to approved or rejected. Rejection requires a reason.
- Approval locks content; admin can move approved to signed, signed to active, and active to completed.
- Admin cancellation is allowed from any non-archived state; contracts with receipts require a finance reconciliation reference before cancellation.
- Admin can archive cancelled or completed records. Archiving retains financial records and allocation for completed sales.
- Unlock is a distinct audited action and does not itself change status. To amend approved content, admin explicitly reopens to draft; preserve approval history as events.
- Restrict physical deletion to unpaid drafts owned by the actor or an admin. Retain paid or approved contracts; do not cascade-delete receipts.
- Drafts do not reserve apartments. Submission allocates the apartment atomically; active allocation is retained through submitted, under_review, approved, signed, active, completed, and archived-completed states.
- Rejection and cancellation release allocation; completed apartments become sold. One apartment has at most one active allocation. Reopening an allocated contract preserves its allocation until explicitly rejected/cancelled.
- Conflicting concurrent updates return 409 and prompt reload without discarding unsaved form input.

## Data, money, and history rules

- Add durable `created_by_id`, record version, and allocation fields/tables with migrations. Unattributable legacy owners remain admin-only until assigned; never infer ownership from a name substring.
- API returns camelCase DTOs and correctly typed schedule fields. Persisted payment ledger is authoritative for collected money and installment paid amounts.
- Monetary database values use DECIMAL. Validate decimal input and use integer minor units in frontend calculations; no cross-currency addition and no implicit conversion.
- Reject nonpositive, nonfinite, malformed, excessive-precision, or over-balance payments. Require the selected installment to belong to the selected contract.
- Retry-safe payment writes use an idempotency key; reusing a key with different content returns 409.
- Issued receipts are immutable. Finance corrections append a reversal with a reason, then a replacement receipt if necessary. No public hard-delete or overwrite of issued receipts.
- Audit events are created server-side inside business transactions, with authenticated actor IDs and UTC timestamps. The UI cannot supply the actor identity. IP is optional and obtained only from a trusted server/proxy configuration.
- Public verification returns only a permitted summary: contract number, serial, project name, status, and verification timestamp. It excludes identities, contact details, photos, prices, schedules, and document links. A found record means record lookup, not cryptographic authenticity.
- Public lookup accepts existing QR identifiers for compatibility, has rate limits, and uses the same generic not-found response for unknown/ineligible records. Draft and rejected records are not publicly verifiable.

## Shared application page contract

Every tab renders inside:

```text
AppShell: brand / navigation / language / account / connection status
  PageHeader: title + short description + one primary action
  Context row: project/contract selector or breadcrumb when applicable
  MetricGrid: optional, same card geometry
  FilterBar: optional search + filters + result count + reset
  ContentCard: table, form, details, timeline, or document viewport
  Pagination / workflow footer when applicable
Toast region + accessible dialog layer
```

Consistency means shared geometry, hierarchy, and behavior, not forcing a wizard, ledger, and printed deed into identical content structures. Reserve setup/database administration for admin Settings inside the Developer tab; remove it from the global operational toolbar. Never claim a database is connected because a mock route returns success.

## Delivery sequence

1. Capture reproducible fixtures, tests, and migration backups.
2. Enforce API security and ownership; constrain public verification.
3. Repair contract DTOs, monetary rules, and payment persistence.
4. Add atomic workflow/allocation and durable audit history.
5. Build shared visual foundations and migrate the Contracts tab as the reference.
6. Migrate Inventory, Payments, Wizard, Preview, Audit, Developer, and all dialogs.
7. Validate browser behavior, RTL, accessibility, PDF output, deployment, and rollback.

Shared visual primitives may be built while backend work proceeds. Finance and workflow screens cannot pass final acceptance until their authoritative APIs work.

## Release acceptance

- Permission matrix tested with direct API requests, not only hidden buttons.
- Public verification contains no sensitive fields; no unsupported integrity claim appears.
- Payments, installments, balances, ownership, allocation, and history survive refresh and a new login.
- Two simultaneous submit/payment requests cannot double-allocate or overpay.
- All seven tabs and dialogs pass the shared UI checklist in English/LTR and Dari/RTL.
- All source checks, integration tests, role journeys, and print/export checks pass in staging.
- Migration report accounts for every source record; rollback and database restoration are rehearsed.
- No source changes or deployment are implied by completion of this planning work.
