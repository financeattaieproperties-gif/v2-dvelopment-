# V2 panel presentation updates — 1 December 2026

- Mode/scope: professional presentation update, shared components and existing panels.
- Baseline: `089c78707d084bad02e7ab9acf1aa03f384bd29b`; pre-existing customer-android changes belong to another chat and are preserved.
- Authorization: user annotations for lead activity, review queue and tasks, expanded to all panels/tabs/components; latest instruction adds supplied logo across panels and removes users from overview.
- V2 only. No V1 deployment, database, schema, API, authentication or permission changes. Local fictional preview/fixture data only.
- Reuse existing palette, type, responsive navigation, English/Dari and RTL. No new dependencies.

## Acceptance criteria

1. Shared staff lead totals have descriptive SVGs and semantic count labels.
2. Customer review queue has clear request choices, preview/loading/empty/error states and usable selection/decision controls.
3. Tasks clearly label deadline, assigning user, assignee on team views, priority and status; same component in overview/personal/team queues.
4. Existing panel shells show supplied Attaie logo, desktop and mobile.
5. Overview pages do not show the staff directory; actual user-management routes remain intact.
6. Shared components and panel-specific headings/actions use consistent SVG cues, target sizes and readable text without changing workflows.

## Assignments

- Root: staff shell, shared controls, overview/tasks/reviews, common CSS, integration and browser checks.
- admin_panels: `admin-panel/src/**` shared Website Admin presentation and logo.
- customer_panels: `apps/customer/src/**` shared customer presentation and logo.
- staff_specialist_panels: finance, marketing, engineering, HR/contracts, profile, vault re-export, leaderboard and inventory components.

Workers were told they share the checkout and to preserve unrelated changes. Their file ownership is disjoint. Review and browser evidence will be added after integration.

## Verified so far

- Deployment reference: 84 saved files match `deployment/baselines/2026-11-30-api-recovery`; no uncaptured SQL inputs.
- Staff TypeScript: passed after shared overview/task/review edits and shell changes.
- Focused domain regressions: 10/10 passed (observed metrics and workflows).
- Staff dashboard production bundle with environment-file loading disabled: passed; existing large-chunk advisory remains.
- Browser: CEO task opening/closing; desktop layout; narrow English and Dari/RTL; request-kind selection; no horizontal overflow in observed narrow views. Preview remains fictional and live decisions are unavailable by design.
- Review interaction fixture: QA-only files in this folder; API methods replaced in that fixture. Not shipped in application bundles.

## Final verification

| Check | Environment | Result |
| --- | --- | --- |
| Staff role/tab navigation | Local fictional preview, 1440px override, 12 roles | PASS:96 combinations, matching headings, logos loaded, no page-level horizontal overflow |
| CEO mobile tabs |390px, English and Dari/RTL, keyboard menu/tab activation | PASS:13 tabs per language, matching routes and headings, logos loaded, no page-level horizontal overflow |
| Website Admin modules | Local mock API, fictional sign-in; desktop | PASS:13 module views, logos loaded and no page-level horizontal overflow |
| Admin narrow header |320px | PASS: mobile logo loaded and visible; no page-level horizontal overflow |
| Customer public views | Local empty API fixture, desktop English and320px Dari | PASS: home/search/results/filters/login/register/reset-password/welcome,8 per layout |
| Customer tablet navigation |850px, English and Dari | PASS: SVG+text links, logo, no horizontal overflow; screenshot inspected in Dari |
| Review decisions | QA-only fixture, no real network/data | PASS: listing/company selection, note validation/focus, request-changes success and transmitted fixture note, failed decision preserves item, approval success, next page remains after clearing a page, exhausted queue empty state |
| Task detail opening | CEO preview | PASS: correct details/deadline/assigner and modal close |
| Overview directory removal | CEO preview and shared page guard | PASS: no overview directory; separate department/team pages retained |
| Appearance preference | CEO with light/dark emulated preferences and reduced motion | PASS: required light dashboard retained in both; blue `#0072BC`, canvas `rgb(248,250,252)` |
| TypeScript | Staff, Website Admin, customer | PASS, exit0 |
| Production bundles | Staff callcenter/management/dashboard/sales, Admin, customer; envDir:false | PASS; dashboard rebuilt after final profile SVG adjustment |
| Domain regression checks | observed-metrics.test.mjs and workflow.test.mjs | PASS:10/10 |
| Deployment baseline | Current saved V2 reference | PASS:84 files; no schema/config drift |
| Whitespace | git diff --check | PASS |

## Independent static review and fixes

- Customer implementation worker independently reviewed root's staff edits. One P2 pagination regression was found: next-page action disappeared when all visible requests were decided. Root moved pagination outside the nonempty-items guard and distinguished a completed page from an exhausted queue. Browser fixture retest passed.
- Staff department worker independently reviewed Admin/customer edits; no P1/P2 findings. Requested narrow Admin and tablet customer checks were then executed as recorded above.
- Browser verification was performed by root. Static independent review is distinct from independent browser QA.
- A browser viewport override caused unreliable pointer coordinates during one trial. Those trial observations were discarded; final mobile navigation matrix used native keyboard activation and confirmed each resulting route and heading.

## Handoff and limits

- Application source candidate:44 files listed with SHA256 in `candidate-manifest.json`. Changes are uncommitted; baseline recorded above. Department specialist and shared-component ownership are recorded above.
- Development presentation checks: PASS. Independent static review: PASS after pagination correction. Release readiness is not asserted.
- CEO overview is left open locally in English, with supplied logo and without the user-directory strip.
- No hosted deployment, real database/authorization/credential checks, authenticated customer-screen browser checks, physical-device tests or native-wrapper rebuilds occurred. Local API fixtures and staff role lenses do not prove real backend permissions.
- Existing large-chunk build advisories remain; no new dependencies introduced.
- Existing customer-android work from another chat was preserved and is excluded from this candidate.
- No global memory updates made. Build outputs are ignored within this run folder; fixture files are QA-only and do not enter app build inputs.
