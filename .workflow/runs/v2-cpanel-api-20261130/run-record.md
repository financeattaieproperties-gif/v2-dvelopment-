# Development run record: V2 cPanel listing APIs

- Run ID / date: v2-cpanel-api-20261130 / 2026-11-30 America/Los_Angeles.
- Mode / scope: PROFESSIONAL / FIX and manual staging package.
- Owner / approval boundaries: prepare cPanel upload files and repair the V2 API packaging. Owner uploads manually to website.attaieproperties.com, its separate document root/database. No V1 deployment or hosted database changes. Preserve existing V2 rows, credentials, uploads and unrelated local Android/gallery changes.
- Baseline: HEAD 2eac752f584f05e6f79499b610a78763c689cb15 plus existing dirty working tree. Initial deployment baseline check passed (80 files).
- Stack/test environment: Windows, Node/Vite, PHP 8.3.36; isolated local MariaDB fixture planned. No private .env.local or installed server configuration read.
- Acceptance: public ZIP contains actual listing, inquiry and Admin PHP dependencies; pointers match private ZIP; missing-only inquiry upgrade included outside web root; fresh catalogs empty; local real-PHP/MySQL reads and POST-to-Admin tests pass; archives verified with instructions, checksums and rollback.

## Capability and delegation log

- Applied startup skills earlier in this session; now fullstack-development and diagnosing-bugs. Verification-before-completion remains active.
- package_contract_review: independent read-only PHP/schema review; identified omitted receipt upgrade; no edits or tests.
- listing_fixture_tests: owns only local catalog/Android-shaped inquiry fixture tests and support files. Parent owns package tooling, docs, baseline and artifact assembly.
- cPanel connector unavailable; scope uses local package preparation and public read-only HTTPS checks. No automated upload is attempted.

## Diagnosis and decisions

- Fresh public GET loop: LiteSpeed returns root 403 and /index.html plus website/customer API paths 404 with HTML. Existing source routes already preserve /api PHP; evidence supports missing/wrong document-root contents, not PHP query errors. Actual cPanel root remains unknown until owner checks Domains.
- Fix known package path mismatch: customer service is packaged under private/customer, so locator must use customer and customer/config.php.
- Include existing apply-once receipt migration and read-only schema preflight. Never import fresh SQL over existing data; do not invent an automatic migration for unknown hosted schema.
- Add artifact contract tests and validate the generated package before ZIP creation. Preserve original dated baseline and capture a new revision after intentional packaging changes.

## Phase and gate log

| Phase | Status | Evidence |
| --- | --- | --- |
| Discover / diagnose | PASS | Public error reproduction, source routing and private-path review |
| Architecture | PASS | Existing contracts retained; packaging/configuration only |
| UI design | N/A | No visual/frontend behavior change |
| Implementation / local tests | PASS | 5 contract tests; full manual staging builds; 90 listing/inquiry +67 concurrency/upgrade +7 browser +15 packaged schema assertions |
| Independent QA | PASS for local package | Fresh upload_qa review; CRC/hash/layout/includes and 73 PHP lint checks; no defects |
| Hosted deployment / acceptance | BLOCKED | Manual owner upload and real V2 configuration required |

## Tests and handoff

Prepared `releases/manual-staging-dashboard-completion-20261201T072940Z/`. Developer result is DEV_READY for local manual upload files; hosted acceptance remains BLOCKED until owner upload/configuration and smoke checks. See its VERIFICATION.md and this run's qa-review.md for evidence and exclusions.

Commands executed: package source audit, `--staging` (all four TypeScript project checks and fresh builds), contract test, listing-android-http.mjs (90), inquiries-http.mjs (67), inquiry-admin.mjs with installed Chrome (7), website-package-schema.php (15), artifact contract and baseline check. Browser bundled executable was missing; supported Chrome fallback passed. Tests use PHP8.3.36 and disposable MariaDB11.4.4 on localhost3397; official binary hash verified. No host credentials, private installed config or customer data read.

Deployment inputs changed: customer path template, manual packager/ZIP dependency checks, new artifact contract, read-only preflight, recovery guide and compatibility guide. Existing receipt migration is reused unchanged; no fresh schema delta or hosted table/data change. New `2026-11-30-api-recovery` baseline contains 84 safe files; preserved original 80-file baseline. Inquiry HTTP fixture extension owns only tests and is excluded from upload output.

Independent QA reported public ZIP SHA-256 f5301ae823ca89fd7d56fc2d36c3d2c336e01ce28a0f76e549f72c6de337a47b and private ZIP 4341acdc32cb25e3c149c0b5b878863803befba4f8f12fdf71d62dd26360157d. No product changes followed review. Owner must verify Domains document root, private paths and actual DB engine, preserve existing configuration/rows/uploads, then use manual JSON and receipt checks. No global memory edit, commit, push, hosted upload or hosted SQL operation occurred.

Delivery includes a CRC-verified KEEP-LOCAL-SETUP.zip and DELIVERY-CHECKSUMS.txt for all three archives. Automatic tool review rejected a command that combined delivery finalization with recursive deletion of the task-created temporary MariaDB data directory. Delivery finalization then succeeded separately. Database process 19336 was identity-checked and shut down cleanly through the local MariaDB admin client; temporary fixture files remain on disk. No deletion bypass or permission request was attempted.
