# Independent QA: V2 cPanel API recovery package

## Verdict

**PASS — local package integrity, contents, configuration layout, routing source, and manual handoff only.** No actionable defects found in this scope. **Hosted acceptance remains BLOCKED** pending owner upload, configuration, schema verification, and real server checks. This review does not authorize deployment.

Reviewer was a fresh subagent that did not implement this candidate. Review performed read-only except this report. No `.env.local`, installed `db.php`, real private configuration, credentials, hosted data, V1 files, uploads, or databases were read or changed. Only generated path-only pointers and example configurations were inspected.

## Exact candidate

- Prepared directory: `releases/manual-staging-dashboard-completion-20261201T072940Z`.
- Source anchor: `2eac752f584f05e6f79499b610a78763c689cb15` plus local changes; package identity below supersedes ambiguous dirty-tree identity.
- Public ZIP SHA-256: `f5301ae823ca89fd7d56fc2d36c3d2c336e01ce28a0f76e549f72c6de337a47b`.
- Private ZIP SHA-256: `4341acdc32cb25e3c149c0b5b878863803befba4f8f12fdf71d62dd26360157d`.
- `BUILD-STATUS.json` records testing target and `serverUploaded`, `databaseImported`, `serverVerified` all false.
- Deployment baseline checked: `deployment/baselines/2026-11-30-api-recovery`, 84 saved files; original dated reference preserved.

## Requirement-to-check matrix

| Requirement | Independent check | Result |
| --- | --- | --- |
| Exact public/private archive contents | Python `zipfile.testzip()`, complete path-set comparison, SHA-256 byte comparison with prepared trees | PASS: 250 public files, 24 private files |
| Release manifest integrity | Recomputed byte sizes and SHA-256 for every listed file | PASS: 295 entries |
| Listing/inquiry/Admin dependencies | Required-file audit, static PHP `__DIR__` include closure, endpoint source-byte comparison | PASS: 29 mandatory public files, 7 mandatory private files, 68 static include references; 7 target PHP files identical to tested source |
| Public/private path alignment | Read actual archived website pointer, staff locator, customer locator, and packaged service/bootstrap files | PASS: website private `website-db.php`; staff `app/` and `config.php`; customer `customer/` and `customer/config.php` |
| PHP syntax | `php -l` against every prepared public/private PHP file; archive byte identity established separately | PASS: 73 files, PHP 8.3.36 |
| No setup/private files in web root | Scanned all public ZIP names for SQL, private/database/node_modules directories, real config, environment files, source maps, backups, logs; scanned public code for private-key PEM headers | PASS; path-only public `api/db.php` is intentional |
| Private archive contains templates only | Enumerated actual ZIP names and inspected applicable templates | PASS: no real `config.php` or `website-db.php`; private storage placeholders included |
| API and SPA routing | Read generated root `.htaccess` and service front controllers | PASS by source review; `/api/` bypass and customer/staff API routes precede public SPA fallback; role/Admin deep-link routes present |
| Fresh project/unit catalogs empty | Inspected generated fresh SQL INSERT/REPLACE destinations and empty `deployment/v2/project-showcase.json` | PASS: no catalog inventory inserts; only website SEO and internal framework/migration rows seeded |
| Missing-only receipt upgrade | Read actual packaged migration, preflight, upgrade README, and recovery guide | PASS: eight additive columns, two unique indexes, event table; apply-once and partial-install stop instructions present |
| Manual cPanel boundaries and rollback | Read candidate `START-HERE.md`, `LISTINGS-AND-INQUIRIES.md`, upgrade README | PASS: verified testing root, separate databases, backups, preservation of rows/uploads/config, private ZIP destination, hidden files, no extra `dist/` layer, manual phpMyAdmin, rollback and hosted acceptance instructions |
| Contract regression tests | `node --test tests/deployment/manual-staging-contract.test.mjs` | PASS: 5 tests |
| Deployment baseline drift | `node scripts/check-deployment-baseline.mjs` | PASS: 84 files match current selected baseline; no uncaptured SQL inputs |

## Commands and evidence

Executed `node scripts/manual-staging-contract.mjs releases/manual-staging-dashboard-completion-20261201T072940Z`, the five deployment contract tests, and the baseline check. Used independent Python standard-library scripts through stdin for archive CRCs, path sets, hashes, manifest validation, unsafe public-file names, PEM private-key markers, fresh-SQL insert targets, endpoint byte parity, and static PHP dependency closure. Ran installed PHP 8.3.36 syntax lint across all 73 prepared PHP files. No archive extraction or product edit was needed.

Narrow evidence references within the candidate:

- `dist/.htaccess:45`: missing `/api/` paths bypass SPA HTML; lines 48 and 50 dispatch customer/staff APIs; line 62 dispatches Admin; line 71 is the final public fallback.
- `dist/customer-api/paths.php:4`: corrected `customer` private directory; line 5 points to `customer/config.php`.
- `dist/api/db.php:3`: path-only external website configuration pointer.
- `private/website-db.example.php:2`: `ATTAIE_MANUAL_SCHEMA` true; packaged `dist/api/bootstrap.php:442` gates runtime schema mutation with that constant.
- `database/upgrade/website/2026-11-13-inquiry-receipts.sql:4`: additive apply-once ALTER; `database/upgrade/README.md:11` states missing-only, partial-install, and fresh-install rules.
- `LISTINGS-AND-INQUIRIES.md:46`: owner must stop for partial receipt installation and rehearse on a disposable copy.

The four retained `assets/aistudio/` images are referenced by `src/components/sections/PopularLocationsSection.tsx:7`, rather than packaged retired project catalogs. No project/unit seed records were found in fresh package SQL.

## Runtime and hosted exclusions

Producer reports 90 Android-shaped catalog/inquiry and 67 concurrency/migration/Admin assertions against local PHP 8.3.36/MariaDB 11.4.4. Those fixture suites were not independently rerun because this assignment prohibits database mutations. Seven target packaged PHP implementations were independently compared byte-for-byte with fixture source. This is supporting producer evidence, not an independent live-runtime verdict. Full staging builds/typechecks were also producer evidence and were not repeated.

Apache/LiteSpeed rewrite execution, actual host MySQL/MariaDB compatibility, real configuration, Firebase authentication, visual/responsive/RTL behavior, browser Admin acceptance, uploads, and performance are outside this package-only verdict. The producer's Admin browser test was still pending when this report was written.

Parent supplied hosted observations of root HTTP 403 and index/API HTTP 404. This reviewer made no hosted calls. The observed state means the owner must verify cPanel Domains, upload the exact prepared archives to their distinct destinations, configure private pointers, inspect existing schema, and record hosted read/auth/inquiry checks before claiming the APIs are fixed on the server.

## Findings

No P0–P3 defects identified in the independently verified local packaging scope. Missing hosted evidence is a separate acceptance blocker, not proof of a local package defect. Any archive/content change invalidates the digest-bound verdict and requires affected checks again.
