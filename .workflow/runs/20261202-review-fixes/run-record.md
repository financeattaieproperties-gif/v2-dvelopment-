# V2 review fixes - 2 December 2026

- Mode/scope: PROFESSIONAL / FIX. User authorized fixing six findings from the preceding Matt Pocock review.
- Baseline: 089c78707d084bad02e7ab9acf1aa03f384bd29b plus 160 tracked changes and 30 untracked files. Existing presentation, Android, Playwright and QA-artifact changes preserved.
- Environment: Windows, local checkout; V2 testing target https://website.attaieproperties.com. No V1, hosted SQL, deployment, credentials, commit or push operations.
- Initial baseline check: drift in package.json (existing Playwright test dependency).
- Skills: Matt Pocock review carried forward; fullstack-development professional FIX and independent-qa.

## Repair design and execution plan

1. Replace task localStorage and silent local file fallback with authenticated server persistence. Task participants can read files; only assignee can update active-task progress. CEO and branch manager review follows existing role/branch rules.
2. Add task exchange and duplex fields through additive migration120. Preserve ordinary apartments on classified commercial floors as the existing UI intends. Validate both duplex floors and response identity.
3. Enforce CEO-only Vault deletion in PHP. Support500MiB multipart uploads with bounded MIME inspection and512MiB POST allowance; bound legacy JSON/base64 separately to20MiB.
4. Preserve project and unit references when completing existing lead drafts. Capture form before asynchronous attachment submission. Confirm server writes before success UI.
5. Append migration120 to fresh and missing-only upgrade package paths. Preserve old deployment baseline and capture a new dated baseline with checksums.
6. Run focused unit/component, PHP policy, database/API, type and build checks. Freeze a source manifest for fresh independent review; resolve findings and retest.

## Delegation

- fix_backend owns staff-service PHP task/inventory contract, migration120 and backend tests.
- fix_frontend owns staff task client/UI/types/preview and lead regression tests.
- fix_vault owns Vault PHP/UI/limits and Vault tests.
- Root owns integration, packager, deployment baseline/docs and developer verification.
- All workers instructed to preserve shared checkout changes and avoid private files/external state.

## Acceptance

- A1: Tasks share persisted progress and files between authenticated participants; rejected writes remain failures; unrelated roles/branches cannot access them.
- A2: Duplex and mixed-floor inventory round-trips through PHP/SQL; existing rows preserved during upgrade.
- A3: Non-CEO Vault DELETE returns403; CEO retains deletion.
- A4: Multipart500MiB limit matches frontend/server configuration without loading file content into PHP memory; base64 path bounded.
- A5: Existing project/unit drafts complete without losing identity.
- A6: Attachment submission resets a captured form after await; retry does not duplicate created task.
- A7: Fresh/upgrade SQL composition and dated baseline reflect exact safe inputs.

## Verification

Pending. Hosted engine compatibility and actual hosting request limits remain separate from local tests.

## Developer verification results

- Candidate SHA256: a778a92d0b3b6727f1f4574688ce8596fbf7500a0cb8509084f31a7c7de161f0; 140 source/test/contract files listed in candidate-manifest.json. Existing dirty changes are included where they participate in the tested runtime.
- Four TypeScript project checks passed: public, Website Admin, staff, customer.
- Staff/deployment Node regressions:107/107passed. Vitest contract regressions:29/29passed.
- Chrome component fixture:3/3passed (real React DOM with fictional transport; deferred upload/reset, rejected progress/completion, project/unit draft preservation).
- Existing Vault Chrome lifetime regressions:3/3passed (logout, leaving view, account switch).
- PHP task policy rules:26passed. Real MariaDB service assertions:63passed; task HTTP assertions:44passed.
- Vault pure policies:31passed; realHTTP/MySQL suitepassed including20MiB+1 multipart upload, CEO-only deletion, rollback, auth/CSRF and bounded base64.500MiB exact boundaries tested without allocating a500MiB file.
- Production builds with configFile:false,envDir:false:staff callcenter/management/dashboard/sales, Website Admin, customer allpassed. Staff rebuilt after final download cancellation; existing large-chunk warnings remain.
- Source packaging audit and whitespace checks passed.
- New baseline2026-12-02-review-fixes contains94safe checksummed inputs. Previous dated baselines preserved. Baseline check passed.
- Fresh SQL rehearsal on disposable MariaDB11.4.4 passed allfour databases:website24tables, internal47, submissions4, customer13. Catalog/account emptiness and new task/duplex fields verified.
- Upgrade regression preserves existing tasks and sold inventory records before migration120.

## Independent review

Fresh independent_fix_qa reproduced a P2 branch-transfer metadata leak, which was repaired in listing/count/DTO/status authorization. Independent retest reported63DB+44HTTPpasses and a separate transfer probe returning taskCount0,activeCount0,status404,fileAllowedfalse. Final candidate verdict pending manifest verification.

## Handoff boundaries

Local source fixes only. No hosted upload, actual Firebase login, production/hosted SQL, cPanel request-limit acceptance, native wrapper rebuild, commit, push or global memory update. Future deployment needs matching frontend/PHP and missing-only INTERNAL migration120 after backup/schema inspection. Keep existing V2 records/private configuration and use the separate testing environment.

## Candidate revision after independent review

Candidate a778a92d is superseded. Independent QA reproduced cached idempotency responses exposing former-branch attachment metadata after access revocation. Task routes now require current authorization before cached replay; active/version checks remain operation-only for valid retries. Root also requested current active-branch enforcement for existing sessions. Backend is adding negative replay/branch-activation regressions. The first2026-12-02baseline and initial manifest remain preserved; final reference will be2026-12-02-review-fixes-r2. No additional schema migration is required beyond120.

## Final candidate and developer result

- Final candidate SHA256: 073e8e54ea81df6c91deb8eab59c47d6064d5a2c217cce5c477cdc2dd858cefa; 140 current source/test/contract files. This supersedes the initial manifest.
- Latest backend evidence: 84 real MariaDB assertions and 67 real HTTP assertions passed, plus 26 pure PHP rules. Tests include current authorization before idempotent replay, revoked task permission, inactive branch, task reassignment, transferred users and demoted CEO; authorized successful retries after completion still pass.
- Final deployment reference: deployment/baselines/2026-12-02-review-fixes-r2. All 94 inputs match. Previous snapshots independently checksum-verified unchanged.
- All four fresh SQL files are byte-identical to the successfully rehearsed first revision (24/47/4/13 tables); r2 changes runtime authorization only. Migration 120 must not be repeated when already installed.
- Final packaging source audit and whitespace check passed.
- Local developer checks PASS. Fresh independent QA final manifest verification pending. Hosted deployment/acceptance remains outside this request.

## Final independent QA and cleanup

- Independent local QA: PASS for candidate 073e8e54ea81df6c91deb8eab59c47d6064d5a2c217cce5c477cdc2dd858cefa. Reviewer verified all 140 hashes, repeated 84 database and 67 HTTP assertions, 31 Vault policy assertions, Vault HTTP workflow, 24 focused Node tests and 3 Chrome component checks. No unresolved P1/P2 findings remain in this scope. See qa-report.md.
- Task-owned MariaDB PID 3068 was identity-checked against the named temporary data directory, shut down through its admin client, and port 3397 confirmed closed. No fixture directories were recursively deleted by root.
- Modern Web Guidance forms guide was searched, retrieved and read in full; submission/error handling retains native forms, busy controls and accessible success announcements.
- Result: DEV_READY for local source fixes; hosted deployment and release acceptance remain unverified. No commit, push or upload occurred.
