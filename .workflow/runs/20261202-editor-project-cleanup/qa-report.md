# Independent QA: Editor submission and dashboard cleanup

Date: 2026-12-02. Reviewer: fresh independent QA agent; no product implementation edits.

**Scoped local verdict: PASS. Hosted cleanup: BLOCKED.** No open P1, P2, or P3 findings remain within this review's scope. This is not deployment authorization or proof of hosted installation.

## Candidate and environment

- Candidate SHA-256: `ae4cc9839e07228a0e8218c9d87bf95992a04152e4e791dcfc42554d54bad3d3`.
- Manifest: `.workflow/runs/20261202-editor-project-cleanup/candidate-manifest.json`.
- Source commit: `089c78707d084bad02e7ab9acf1aa03f384bd29b` plus the manifest's dirty source inputs.
- Independently verified all **212 source file hashes**, **106 active build file hashes**, and the aggregate SHA-256 of `JSON.stringify({files,builtFiles})` against the manifest.
- Authorized test environment: local checkout, isolated fictional MySQL fixtures on `127.0.0.1:3397`, ephemeral loopback PHP/Chrome fixtures. Tests guarded their generated database names and removed their own fixtures.
- Owner-corrected deployed origin is `https://attaieproperties.com`. Hosted application/database identity was not verified. No host access or database deletion was attempted by this reviewer.

## Requirement coverage

| Requirement | Result | Evidence |
| --- | --- | --- |
| CEO creates a valid project without sales agents or team leader | PASS locally | Database assertions and Chrome project flow |
| Sales assignments can be added later without changing inventory identities | PASS locally | Project/unit IDs preserved; existing sold row unchanged; invalid-role and other-branch assignments roll back |
| Editor can submit a finished property post directly beside the existing workflow | PASS locally | Direct submission and the original filming/editing path both reach the review queue |
| Exactly five private, actor-owned marketing photos; correct role and active branch | PASS locally | PHP database/HTTP invalid input, ownership, role, branch, and permission checks |
| Durable retry and idempotency without automatic public publication | PASS locally | Pending outbox survives unavailable bridge; retry creates one review queue entry; `Submitted` status and no website property/publication |
| Runtime dashboards use authenticated services without fixture login or fabricated PHP success | PASS within inspected scope | Runtime fixture client removed; API proxy and failure propagation tests; URL role lens removed |
| Genuine offline work is preserved and synthetic work cannot replay under a colliding real numeric ID | PASS locally | Quarantine tests, storage failure tests, and independent transient-failure reproduction |
| Hosted test users and records removed while real records remain | BLOCKED | Computer Use Chrome access previously denied; target database and record identities remain unverified; no hosted mutation |

## Independent executions

- `staff-service/tests/direct-submission-database.php`: **42 assertions passed** using disposable databases.
- `node staff-service/tests/direct-submission-http.mjs`: **35 assertions passed** through actual local PHP HTTP handlers.
- `node --test tests/staff/browser/editor-project.mjs`: **6 Chrome component flows passed**, including direct submission, failed-request retry, role visibility, Dari RTL at narrow width, optional project assignments, and preserved unit IDs.
- `node --test tests/staff/domain/clean-runtime.test.mjs tests/staff/domain/direct-marketing.test.mjs`: **13 tests passed on the final source delta**: nine cleanup tests and four direct-form handler tests.
- `node scripts/check-deployment-baseline.mjs`: **PASS**, 100 saved files match `deployment/baselines/2026-12-02-editor-project-cleanup`; no uncaptured SQL inputs.
- Final active JS/HTML scan: all nine staff outputs (`callcenter`, `management`, `dashboard`, `ceo`, `sales-leader`, `sales`, `finance`, `marketing`, `engineering`) contain neither `presentation-role-switcher` nor `Switch presentation role lens`.

The **77 backend assertions** ran before the final client-only corrections; relevant backend files remain hash-identical. The **six Chrome component flows** last ran after the replay guard and address-length correction, before removal of the shell-only retired role lens. The final delta changed only `main.tsx` and the existing cleanup regression test among the previously manifested source files. Final focused tests and source/bundle inspection cover that delta; the unchanged backend and component flows were not rerun unnecessarily.

## Findings resolved and retested

1. **P2: transient storage failure could leave synthetic queued work eligible for replay.** Cleanup could exit before recording a blocked identity. After storage recovered, a real account with the same numeric ID could reach automatic replay. Final `canUseRuntimeOfflineCache` rechecks persisted identity and fails closed on unreadable storage at cache/replay boundaries. Independent reproduction covered an initial `Storage.length` exception and a later `getItem` exception: both block replay, preserve the original snapshot/outbox, and permit trusted storage only after successful quarantine.
2. **P3: direct form address limit differed from PHP.** Client maximum changed from 500 to 255, matching the backend. Source and focused tests verified the final candidate.
3. **P3: URL-triggered presentation role lens changed displayed role locally.** No backend authorization bypass was found, but the retired control could show misleading role controls. The entire control and its unused import were removed. Independent AST/source inspection, URL regression, and the final active-bundle scan confirm removal.

## Build evidence and limits

The root agent reports broader type checks, test suites, schema rehearsals, and builds separately. This reviewer inspected `build-role-clean.log`, which records PASS for all nine staff builds, fixture-content scanning, and successful local activation. Active artifact hashes and absence of the retired role lens were independently verified. The root's PowerShell wrapper reported exit code 1 despite the successful build/activation log; the wrapper's exit status was not independently diagnosed, and no clean exit claim is made for that wrapper.

Chrome checks used isolated component fixtures, not full authenticated staff-shell journeys. Live Firebase, hosted deployment/database cleanup, broad responsive/accessibility/performance coverage, native wrappers, and real production account behavior remain untested by this reviewer. No credentials or private server configuration were read. Only this QA report was written; no product code was edited by the reviewer.
