# Independent manual-release package QA

Date: 2026-12-02. Target: **https://attaieproperties.com**.

**Local package verdict: PASS. Hosted installation, existing-database compatibility and hosted test-data cleanup: BLOCKED / unverified.** No upload, hosted read, hosted mutation or credential inspection occurred during this review. No open P1/P2 package finding remains. This verdict covers the delivered local packet, not release authorization or hosted readiness.

## Exact reviewed artifact

Release folder: `releases/manual-production-dashboard-completion-20261202-release`.

- Core `manifest.json`: **304 files**, SHA-256 `852eed6b5d549b6e4321dff25a8017a3ce629718227a0bfffc4031ede7d6914a`.
- Independently matched every recorded file size and SHA-256 against disk.
- `SOURCE-CANDIDATE.json`: **215 source inputs** and aggregate SHA-256 `e752ec6323304000978f346ae774d6ab8a49fe20bff805daf48f7a62f61ce0c5` independently matched current files. This extends the previously reviewed implementation candidate with release configuration/reference inputs; it is not a clean Git commit.
- New deployment baseline: `deployment/baselines/2026-12-02-main-domain-release`; independent checker PASS for **100 saved files**, with no uncaptured SQL inputs. Earlier references remain preserved.

| Archive | Bytes | SHA-256 |
| --- | ---: | --- |
| `UPLOAD-WEBSITE-CONTENTS.zip` | 18,285,420 | `54060bf4a7789527384a63a5ce01314061c68d114a97feb3472d7aec87169b21` |
| `UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip` | 67,898 | `26faa79c0ae9dbbb231dd71b1963f7db61f6d2d29f8838a9fe569f115ea256ba` |
| `DATABASE-SQL-AND-PREFLIGHT.zip` | 36,092 | `ccdd32217c917daa257e2fa4cab50c10a80bed74669fc02bbce22a03b0a4366c` |

The future outer convenience archive and copied QA/checksum files are outside this immutable core review until separately checked.

## Independent artifact checks

| Area | Result and evidence |
| --- | --- |
| Public archive | **PASS:** 250 entries; CRC check, unique/safe archive paths, exact file-set parity with `dist`, and every member byte matched its disk file. Contents start at `index.html`, not an enclosing `dist` directory. |
| Private archive | **PASS:** 27 entries; CRC/path checks and exact private-tree/member parity. Entries use the `attaie-v2-private/` prefix for extraction outside every document root. |
| SQL delivery archive | **PASS:** 20 entries; CRC/path checks and every file matched its delivered counterpart. Fresh SQL, upgrades, templates, metadata preflight and guide remain outside the public archive. |
| Public/private boundary | **PASS:** no SQL, environment files, private/config directories, runtime `config.php`, service-account files or private-key PEM markers found in public output. Required hidden routing and upload/data-denial files are included. Only path locators are public; real configurations are not packaged. |
| PHP/source alignment | **PASS:** 19 private runtime source files and 50 distributable public PHP files match repository source exactly. Three generated public path locators passed the package contract. Private `DirectSubmission.php`, `App.php`, `Completion.php`, task/inventory/auth dependencies and customer services are present. |
| Authentication/runtime cleanup | **PASS:** all nine staff outputs retain the Firebase `idToken` contract. Scans found no retired fixture markers, presentation role lens or legacy shared Sales API cache marker. Matching PHP requires `idToken`; no mixed username/password staff API contract was introduced. |
| Routing/configuration | **PASS:** public API rewrites precede SPA fallback; staff/customer pointers match the private directory layout; private-upload/AI-route denials remain. `ATTAIE_MANUAL_SCHEMA` is true in the private website example. Main-domain target and honest `serverUploaded=false`, `databaseImported=false`, `serverVerified=false` flags are present. |
| Upload requests | **PASS locally:** packaged `.htaccess` includes all three handler blocks at `500M`/`512M`; `.user.ini` matches. The old `20M`/`25M` overrides are absent. Actual host/proxy limits and a 500 MiB transfer remain unverified. |

Executed `node scripts/manual-staging-contract.mjs` against the final folder: PASS, **31 required public files**, **10 required private files**, customer paths aligned.

## SQL and manual guide review

- All four fresh SQL files explicitly require new empty databases. No bundled staff or property/project/unit record inserts were found. Bootstrap role/permission/HQ infrastructure seeds remain distinct from sample business data.
- Fresh WEBSITE SQL selects main-domain canonical URL and `robots_index=1`; fresh INTERNAL CRM includes migration 120. Latest Editor direct submission and optional sales assignments add no further migration.
- Guide distinguishes existing installations from fresh databases. Existing INTERNAL CRM changes are missing-only in order 090, 095, 100, 103, 110, 120. It warns against retrying partial DDL, explains migration 110 account/branch effects, and defers optional 104 until reviewed private lead/property preflight.
- WEBSITE receipt upgrade is guarded by all-eight-column/both-index absence; WEBSITE 102 and SUBMISSIONS 101 are conditional. Existing CUSTOMER data is preserved.
- General metadata preflight independently checked: **six SELECT-only statements**, no mutation verbs, no account/customer record selection. Its migration-120 detections apply only to INTERNAL CRM.
- `START-HERE.md` and `DEPLOYMENT-GUIDE.md` are identical. They require verified domain document root/database identities, private backups, PHP/Firebase/pointer configuration, coordinated client/PHP deployment, preservation of real records/uploads/configuration, missing-only schema work, isolated smoke checks, and rollback/data reconciliation.
- Guide explicitly states hosted test-user/data cleanup is unfinished and supplies no broad deletion SQL. No claim of hosted deployment or cleanup completion was found.

## Build and behavioral evidence boundaries

Reviewed builder completion record: **exit 0**. Packaging script executes four TypeScript checks and 12 fresh builds before final archive creation; completion log records successful contract/archive checks. Root separately reports packaged SQL rehearsal on disposable MariaDB 11.4.4: WEBSITE 24, INTERNAL CRM 47, SUBMISSIONS 4, CUSTOMER 13 tables, with empty catalogs, main-domain settings and migration-120 checks. Root also records 77 packaged PHP syntax passes and six deployment-contract test passes. These root executions were reviewed as evidence, not rerun or represented as independent hosted tests.

Earlier independent behavioral QA covered 42 database assertions, 35 HTTP assertions, six Chrome component flows and 13 final focused cleanup/form tests. PHP/client/SQL behavior remains unchanged for this release; the additional product configuration change aligns Apache upload limits. Those earlier fixture results are not full authenticated hosted journeys.

Unknown hosted schema/engine, cPanel paths, effective PHP/proxy behavior, real Firebase mappings, backup restorability, actual record preservation, integration smoke tests and hosted test-data cleanup remain unverified. Final deployment requires the manual checks in the delivered guide. Only this QA report was written by this reviewer; product and release files were not modified.
