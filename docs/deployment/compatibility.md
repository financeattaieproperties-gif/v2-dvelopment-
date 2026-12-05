# Deployment and database compatibility

Before adding a feature, changing an API, updating configuration, modifying database tables, or preparing a release, read this file and `deployment/CURRENT-BASELINE.json`. The dated baseline contains the saved deployment inputs, configuration templates, SQL, migration order, and checksums. Read the affected saved files alongside current source; Git history alone does not establish hosted state.

## Current reference

The current baseline is `deployment/baselines/2026-12-05-project-batch-schema/`, based on commit `8a2b04c0e05c26d009e47551f3d85c0696c38aac` plus the local batch-property and automatic-schema candidate. The previous `2026-12-02-project-controls` and earlier dated snapshots remain preserved. This revision adds transactional project batches and explicit opt-in schema startup across the four separate V2 databases. Fresh SQL composition and historical upgrade order remain unchanged, including migration 120. It records the **repository deployment contract**, not a cPanel backup or an export of installed tables. Private server credentials, live data, installed migration versions, cPanel account paths, and the actual database engine/version have not been collected or verified.

The snapshot includes source configuration templates and routing/build/package inputs under `files/`, four assembled fresh-install SQL files under `database/fresh/`, and `schema-inventory.json` listing tables declared by those fresh inputs. `manifest.json` records SHA-256 checksums with CRLF normalized to LF. The inventory is an index; the saved SQL contains the actual columns, constraints, indexes, and migration operations. Existing role/status/permission seeds are retained; the separate all-staff-user seed script is excluded. No real account or business records are exported.

Run from the repository root:

```sh
node scripts/check-deployment-baseline.mjs
```

The check is read-only. It detects changed/missing saved files, drift in captured source inputs, and new SQL files in the captured migration directories. It does not prove application compatibility or SQL engine support. Configuration or runtime DDL introduced in a new location must also be included in the next baseline and reviewed manually.

## Feature change procedure

1. Run the baseline check before work and account for any existing drift. Identify affected database, API consumers, role/branch boundaries, public/private paths, and configuration keys. Consult `docs/api/customer-v1.md` for customer contracts and the actual service code for other endpoints.
2. Preserve existing V2 rows, identifiers, Firebase UID mappings, uploads, and private configuration. Add an explicitly targeted upgrade migration for an existing installation. Update the fresh-install path as well. Match the real host's MySQL/MariaDB engine/version; rehearse on a disposable copy before a hosted import. Existing migration failures require inspection rather than a blind retry.
3. Update affected PHP and clients together: website, Website Admin, staff dashboards, customer web, and any consuming native/desktop wrapper. Keep configuration keys backward compatible or document defaults, transition steps, and required owner choices. Update templates, private-path pointers, routing, package generation, and deployment instructions when affected.
4. Validate affected workflows and build/package checks. Run `node scripts/package-dashboard-completion.mjs --audit-source` for its limited source audit. Use `node scripts/package-dashboard-completion.mjs --staging` only when preparing a new local upload package. Keep generated SQL, private configuration, and setup materials outside document roots. Test actual hosted auth, routes, uploads, and database behavior separately when authorized.
5. Run the baseline check after work. A drift report means review is required; it does not mean the old schema should be restored. For an intentional deployment change, create a **new dated baseline** (use a suffix for a second one on the same date), retain the old one, record the source commit and migration/configuration delta, copy the revised safe inputs, assemble fresh SQL in the current packager's order, regenerate the inventory/checksums, and update `deployment/CURRENT-BASELINE.json`. Include any new configuration/schema source locations. Finish when every reported change has a migration/configuration explanation and the new baseline check passes.

## Database and deployment boundaries

| Database | Fresh package file | Authoritative inputs |
| --- | --- | --- |
| Website | `01-website.sql` | `public/api/schema.sql` + `staff-service/database/102-website-submission-map.sql` + target-specific SEO settings |
| Internal CRM | `02-internal-crm.sql` | Ordered `freshInternal` list in `scripts/package-dashboard-completion.mjs`; exact order saved in baseline manifest |
| Submissions | `03-submissions.sql` | `staff-service/database/055-submissions-db.sql` |
| Customer | `04-customer.sql` | `customer-service/database/001-customer.sql` |

Use separate V2 connections and runtime users. Website Admin authentication remains distinct from staff/customer Firebase roles. Owner correction on 2026-12-02: the current deployed application is `https://attaieproperties.com` (main domain). Earlier snapshots describe `https://website.attaieproperties.com` as the testing target; do not assume it is the active deployment. Verify the actual document root and separate V2 database identities before external operations. The URL correction alone does not authorize deployment or changes to unrelated legacy data. The packager also contains a production mode; its presence is not deployment authorization.

For existing INTERNAL CRM databases, the current packager documents missing-only upgrades in order **090, 095, 100, 103, 110, 120**. Optional **104** backfill requires the read-only lead/property preflight and explicit identity/branch resolution first. Website **102** and submissions **101** apply only when missing. Older website migration files are saved for reference; inspect installed columns before deciding whether any is needed. Neither a fresh schema nor the historical root `schema.sql` or consolidated `deployment/v2/complete-v2-mysql-schema.sql` is a blanket upgrade script.

## Configuration alignment to preserve

- Build/package authority: `scripts/package-dashboard-completion.mjs`, `scripts/zip-v2-release.py`, and the saved Vite/build configurations. The manual packager builds fresh, disables preview behavior, and avoids loading `.env.local`. A repository build folder is not automatically the upload package.
- Public document root: website assets, `/admin`, `/customer`, staff department SPAs, `/api`, `/staff-api`, `/customer-api`, required `.htaccess` and `.user.ini`. Public pointer PHP files hold paths only. Preserve API routing before SPA fallbacks and private-upload access restrictions.
- Private root: `/home/CPANEL_USER/attaie-v2-private/` is a **placeholder** outside every document root. The package writes staff source to `app/`, staff configuration to `config.php`, website configuration to `website-db.php`, and customer source/configuration to `customer/` and `customer/config.php`. Session, chat, vault storage and the new `schema/` runtime stay private. Packaged examples retain manual mode by default; see the explicit automatic-schema opt-in below. Keep `allow_local_http` false on the host.
- **Customer pointer alignment:** the current template and packager both use private `customer/` and `customer/config.php`. The previous baseline preserves the historical `customer-service/` / `customer-config.php` mismatch. Replace `CPANEL_USER` with the verified account name in all three public pointer files; keep existing real private configuration. Package audit now rejects mismatched customer paths. This does not establish hosted path alignment.
- The packager changes staff session paths/origins and website private storage/defaults when producing templates. Raw templates and generated templates are not interchangeable. Customer configuration keys are the actual keys in `customer-service/config.example.php`; resolve documentation differences against that template and service code. Configure a real intake branch and owner-chosen Individual listing allowance; unset values intentionally block submission.
- Firebase public project/API configuration must match frontend and PHP verification. Preserve exact staff UID/role/branch mappings and the separate Website Admin allowlist. Service-account keys, database passwords, and signing credentials stay outside Git and uploadable frontend files.

For manual cPanel steps, consult `docs/deployment/2026-11-28-cpanel-and-android.md`. Its owner-confirmed V2 boundary takes precedence over older production-oriented setup notes. A real configuration backup and schema-only export must be obtained separately from the verified hosting account, stored privately, and compared with this repository baseline before relying on it as an installed-state record.

For the native Android website catalog and Website Admin inquiries, follow `docs/deployment/v2-listing-api-recovery.md`. Existing WEBSITE installations may need `public/api/migrations/2026-11-13-inquiry-receipts.sql`; it is an apply-once upgrade, not a blanket retry script. Run the packaged read-only preflight, inspect all eight target columns and both unique indexes, and apply only missing changes after backup/rehearsal. Fresh WEBSITE SQL already contains these fields. The prepared package contains no real listings; preserve current V2 catalog records and add actual inventory through Website Admin.

## Review fixes migration and runtime alignment - 2026-12-02

- INTERNAL CRM migration 120-task-exchange-duplex.sql is an apply-once additive upgrade after 110. Inspect task progress columns, core_task_attachments and inv_apartments.secondary_floor before importing. A partial application needs reviewed missing changes; never blindly rerun ALTER statements. Fresh SQL already includes 120. Preserve records, IDs, UID mappings, uploads and private configuration.
- Deploy matching staff PHP (including TaskExchange.php and InventoryRules.php) and staff client together. Task progress and attachments are persisted by authenticated task endpoints, with participant/branch checks. Task files use an 8 MiB limit and private authenticated download routes. There is no production local-data fallback.
- Vault file/folder DELETE requires a resolved CEO staff actor. Website Admin and other staff roles cannot delete. Multipart uploads allow 500 MiB, with upload_max_filesize 500M and post_max_size 512M; private storage and proxy/webserver request/time limits must also permit the requested size. The legacy JSON/base64 path remains bounded to 20 MiB. 500 MiB transfer on the host is not established by local policy tests.
- Upgrade recovery: back up the separate V2 INTERNAL CRM schema/data and private files first. Rehearse on a disposable database matching the host engine. Prefer a forward repair after partial DDL; do not drop task files or duplex columns containing new records. Coordinate restoring the matching source/schema backup before rolling back application versions.
- Existing package.json drift adds the Playwright test dependency; it does not change an API or database contract. Baseline metadata identifies the full dirty source candidate; it is not a commit or hosting backup.

The 2026-12-02 review-fixes-r2 reference adds current task authorization before idempotent replay and current active-branch enforcement. The first 2026-12-02 review-fixes snapshot remains preserved for review history. SQL is unchanged between these two references: do not import migration 120 again if it is already installed.

## Editor submission and runtime cleanup - 2026-12-02

The current reference adds Editor direct submissions through the existing Website Admin review queue, optional project assignment regression coverage, and removal of runtime preview users/data and fake development PHP login. No additional SQL migration is required. Include DirectSubmission.php with the staff PHP service.

Default and development staff dashboards now use authenticated APIs. Test-only preview fixtures are outside runtime source. Identified synthetic offline snapshots are removed; ambiguous queued work is quarantined outside automatic synchronization. Storage failures fail closed at cache, sign-out and replay boundaries. Genuine cached work is preserved. Generated local dashboard files must be rebuilt after this change; source edits alone do not replace stale public bundles.

The active deployed URL is https://attaieproperties.com. This repository reference and rebuilt LOCAL dashboard files are not proof of a hosted upload or hosted test-data deletion. Existing package --staging/--production modes remain explicit; choose the intended target when preparing a future package. Hosted cleanup requires authenticated target verification and exact synthetic record identities.

## Main-domain release upload configuration - 2026-12-02

The release reference preserves the previous editor-project-cleanup baseline and aligns all three Apache mod_php/lsapi upload overrides to upload_max_filesize500M and post_max_size512M, matching .user.ini and Vault multipart policy. No SQL changed. Effective host/proxy limits and large file transfer still require hosting verification. Main-domain packaging uses explicit --production.

## Project controls - 2026-12-02

The current project-controls reference preserves the previous main-domain-release snapshot. No SQL changes or new migration. It adds ProjectDeletion.php and matching client wiring, locks project/unit validation in LeadPropertyClaims.php, fixes unavailable branch selections, and derives live typical-unit quantities from validated copy operations. Package matching staffPHP and CEO-capable dashboards together. Deletion requires currentCEO permission, exactcode/currentversion and anunused draft/pre-sale project. Linked businesshistory, external-schema andalternate-key dependencies blockdeletion. Privatefiles/audithistory remain. No existing hosted database or records were changed. Read docs/api/project-controls.md and the narrow incremental updateguide.

## Project batches and automatic schema startup - 2026-12-05

Website Admin project POST/PUT accepts an optional batch of pending properties. Matching frontend/API/helper files save the project and rows atomically and preserve existing project properties. Batch entry requires no schema change. See `docs/api/project-batch.md`.

The website's legacy silent DDL, data rewrites and filesystem success markers are replaced by explicitly enabled schema startup. Existing private configurations with no opt-in keep manual mode. Staff, customer and submission connections have matching optional startup hooks. One-time configuration must bind each exact separate V2 database name, confirm V2 and point at the private schema bootstrap. Never overwrite real configuration with an example. `ATTAIE_MANUAL_SCHEMA` in old templates does not enable automatic mode; `ATTAIE_SCHEMA_ENABLED` is the explicit website choice.

The shared catalog, manager and bootstrap must ship together under private `schema/`, outside every document root. A named database lock serializes startup; a checksummed database ledger records recoverable per-step progress. Only reviewed additive definitions and missing system defaults are eligible. Existing configured values, business records and Firebase mappings remain. Incompatible existing definitions and business backfills require a separate reviewed repair/migration. MySQL DDL can partially commit: disabling automatic mode does not roll changes back.

Fresh SQL snapshots and historical migration order are unchanged. The private runtime catalog is an additional captured input. See `docs/deployment/automatic-schema-updates.md` for opt-in settings, required privileges, private failure diagnosis and recovery. Local MariaDB fixtures do not establish host engine compatibility, grants or installed state. No upload or hosted migration is authorized by this source reference.
