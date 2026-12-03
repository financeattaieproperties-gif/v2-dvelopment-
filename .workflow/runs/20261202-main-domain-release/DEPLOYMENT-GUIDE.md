# Manual deployment — attaieproperties.com

This packet is for **https://attaieproperties.com**. It contains rebuilt website/dashboard files, matching PHP services, database SQL and configuration examples. Preparation is local; the server, installed schema and Firebase sign-in still need the checks below. No cPanel Terminal or automatic installer is required.

## 1. Choose the correct database path

**For the existing V2 application, use the upgrade path.** The latest Editor direct-submission and optional sales-assignment changes require **no additional SQL migration**. Earlier task/duplex fixes require `120-task-exchange-duplex.sql` only when its changes are missing. Do not import fresh schemas over existing data and do not recreate existing accounts.

| File or folder | Use |
| --- | --- |
| `UPLOAD-WEBSITE-CONTENTS.zip` | Public website, all dashboards and public API entry points; extract its contents into the verified domain document root |
| `UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip` | Matching PHP service source and configuration examples; extract outside **every** domain document root |
| `database/fresh/` | Four schemas for four **new empty** databases only |
| `database/upgrade/` | Missing-only upgrades for existing databases; read its README before importing |
| `database/04-firebase-owner.template.sql` | First CEO mapping for a fresh installation only; no password in SQL |
| `database/05-website-admin.template.sql` | Optional legacy admin template; not required for Firebase Website Admin sign-in |
| `00-read-only-schema-preflight.sql` | Metadata-only phpMyAdmin inspection; changes no records |

Keep SQL, setup guides, archives and private configuration outside the public document root. The database ZIP is a delivery container; extract it privately, then import only the selected `.sql` file into the correct database.

## 2. Back up and identify the target

In cPanel **Domains**, record the actual document root for `attaieproperties.com`; do not assume `public_html` or the former testing subdomain. Confirm that the four configured database connections belong to this application. A domain name alone does not identify its databases.

Before changing anything, download a private backup of:

- Current document root, including hidden files and uploaded media.
- Current private PHP source/configuration, session/chat/Vault storage and customer/staff private files.
- Each existing WEBSITE, INTERNAL CRM, SUBMISSIONS and CUSTOMER database, including structure and data.
- Published visual configuration, especially `visual-config/data/published.json`, and its referenced images/plans.

Record the previous package/version and verify the backups can be opened/imported into an isolated copy. Pause affected writes during the actual upgrade. Rehearse the selected SQL and files on a disposable copy before replacing the main-domain installation.

## 3. Existing installation: inspect and apply only missing SQL

Open phpMyAdmin. Select each verified database separately and run `00-read-only-schema-preflight.sql` using the **SQL** tab or **Import**. Save the result privately. Record `DATABASE()`, engine version and engine name. The report lists schema definitions and migration-120 features; it does not decide whether a migration is safe.

| Database | Existing-install action |
| --- | --- |
| INTERNAL CRM | Review missing migrations in order **090 → 095 → 100 → 103 → 110 → 120**, under `database/upgrade/internal-crm/`. Skip already installed changes. |
| WEBSITE | Use `database/upgrade/website/00-read-only-preflight.sql`. Apply `102-website-submission-map.sql` only when its publication-ledger table is missing. Apply inquiry-receipt upgrade only under the conditions below. |
| SUBMISSIONS | Apply `101-submission-assets.sql` only if `sub_post_assets` is missing. |
| CUSTOMER | Preserve the existing schema and records. If Customer has never been installed, create a separate empty CUSTOMER database and import only `fresh/04-customer.sql` into it. |

For migration **120**, inspect `core_management_tasks.progress_percent`, `progress_updated_at`, `progress_updated_by`, table `core_task_attachments` and `inv_apartments.secondary_floor`. If all are already installed with the supplied definitions, skip 120. If all are absent and prerequisites through 110 exist, rehearse and import 120 once. If only some exist, **stop**: prepare reviewed missing-only SQL against the actual schema instead of rerunning its full ALTER statements. A failed DDL import may already have applied part of the file.

Migration 110 includes `ADD COLUMN IF NOT EXISTS`; the host's MySQL/MariaDB version must support the actual SQL. It may deactivate branchless staff accounts: inspect `core_branch_assignment_issues`, then resolve exact active-branch assignments before reopening staff access. Preserve Firebase UIDs, account IDs, inventory IDs and historical records.

The WEBSITE receipt upgrade adds eight `leads` columns and two unique indexes. Run the full `2026-11-13-inquiry-receipts.sql` only if **all eight columns and both indexes are absent**, after backup and rehearsal. A partial installation requires reviewed missing-only changes. Fresh WEBSITE SQL already includes them.

`104-backfill-customer-property-leads.sql` is optional, not a routine upgrade. It requires the private read-only `lead_property_preflight(PDO)` report and explicit resolution of duplicate/phone/property/branch identities. Defer it unless that review has been completed; never guess matches or delete historical leads to pass a guard.

## 4. New installation only

Create four separate databases/runtime users in cPanel **Database Wizard**. In phpMyAdmin verify the selected database is empty, then import:

| New database | Import |
| --- | --- |
| WEBSITE | `database/fresh/01-website.sql` |
| INTERNAL CRM | `database/fresh/02-internal-crm.sql` |
| SUBMISSIONS | `database/fresh/03-submissions.sql` |
| CUSTOMER | `database/fresh/04-customer.sql` |

Fresh SQL already includes the upgrade changes; do not run the upgrade files afterward. These schemas do not transfer existing listings, projects, users or files. Preserve the previous installation until any required data transfer has been separately planned and verified. No test-user seed is required.

## 5. Configure PHP and private files

Use PHP **8.3** with mysqli/mysqlnd, PDO MySQL, OpenSSL, cURL, fileinfo, mbstring and sessions enabled. The delivered `.htaccess` handler blocks and `.user.ini` both request `upload_max_filesize=500M` and `post_max_size=512M`; `.user.ini` also requests `memory_limit=256M` and `max_execution_time=120`. Check the effective values for the actual PHP handler, not just the requested settings. Confirm the provider's webserver/proxy limits and timeout also permit the intended upload size. Task attachments remain limited to 8 MiB; the legacy JSON/base64 Vault path remains 20 MiB. The SUBMISSIONS database needs the capacity/packet settings for stored photo assets (at least the existing 16 MiB packet requirement). Hosted 500 MiB transfer is unverified.

Enable **Show Hidden Files** in File Manager. Extract the private archive into `/home/YOUR_CPANEL_ACCOUNT/`, so its folder becomes `/home/YOUR_CPANEL_ACCOUNT/attaie-v2-private/`, outside all document roots. For an existing installation, preserve its live configuration and private storage; replace matching application source together with the public client, and merge required settings from examples. Do not overwrite real configs with example values. A parallel private release folder is also possible if every pointer is updated consistently.

For a fresh installation copy examples to these real private files:

- `website-db.example.php` → `website-db.php`: WEBSITE `DB_*`, separate `SUBMISSION_DB_*`, private chat/Vault paths. Keep `ATTAIE_MANUAL_SCHEMA` true.
- `config.example.php` → `config.php`: INTERNAL CRM `dsn`, `database_user`, `database_password`; separate submission connection; Firebase project/API settings; main-domain origins; private `session_directory` and customer bridge paths.
- `customer/config.example.php` → `customer/config.php`: CUSTOMER connection, matching Firebase project/web API key and private verifier path, real active `intake_branch_id`, and owner-approved `individual_active_limit`. Keep `allow_local_http=false` in staff and customer configuration. List other hosted document roots in `other_document_roots` as applicable.

Replace every `CPANEL_USER` placeholder in all paths. Make the configured private storage directories writable by the PHP account without making them public. Use the hosting provider's recommended ownership/permissions; do not make them world-writable.

## 6. Install public files and match the pointers

Extract `UPLOAD-WEBSITE-CONTENTS.zip` **contents**, including `.htaccess` and `.user.ini`, into the domain's verified document root. Its root must contain `index.html`, `api/`, `staff-api/`, `customer-api/`, `admin/`, `customer/` and staff panel folders. Do not upload an extra enclosing `dist` folder.

Update these path-only files; keep secrets in private configuration:

| Public file | Private target |
| --- | --- |
| `api/db.php` | `/home/YOUR_CPANEL_ACCOUNT/attaie-v2-private/website-db.php` |
| `staff-api/paths.php` | `app_directory` → private `app/`; `config_file` → private `config.php` |
| `customer-api/paths.php` | `app_directory` → private `customer/`; `config_file` → private `customer/config.php` |

Deploy PHP and dashboard assets as one coordinated release. Preserve existing uploads, published visual configuration and private storage. Archive extraction updates packaged files but does not remove old files: compare obsolete executables/assets with the backup before retiring confirmed obsolete paths. Do not erase whole upload/data folders. Remove upload ZIPs from the public root after extraction.

## 7. Verify Firebase and account mappings

Use the same Firebase project and web API settings for the rebuilt clients and PHP verifiers. Add `attaieproperties.com` to Firebase Authentication **Authorized domains**; redirect `www` to the canonical domain or configure it explicitly. Preserve existing sign-in providers and real UID mappings.

For an existing installation do not rerun CEO bootstrap. For a fresh CRM, provision the owner in Firebase, fill the exact UID/email in `04-firebase-owner.template.sql`, import it once into INTERNAL CRM, then sign into `/ceo/` to establish active branches and staff mappings. Passwords never belong in SQL. Website Admin has a separate Firebase identity/allowlist: configure exact `ADMIN_FIREBASE_UIDS` (or the established explicit email allowlist) privately. Customer registration requires the existing email-verification flow; verify its email templates/redirect domain. Do not enable local fixture authentication.

## 8. Smoke checks before reopening access

Use the rehearsal environment and disposable records first. On the main domain use existing authorized accounts/read-only checks unless an actual business action is intended.

- HTTPS and deep-link reloads: `/`, `/admin/`, `/ceo/`, `/sales/`, `/marketing/`, `/customer/` and the other role panels. Confirm main-domain canonical/sitemap URLs.
- Sign-in and sign-out, intended roles, active branches and forbidden-role rejection; customer email verification.
- On the isolated copy: create a project with no sales assignments, then assign later without changing unit IDs; Editor submits five owned photos directly and sees Website Admin review; the original production workflow still works. Website Admin approval remains required for public publication.
- Task progress/files, duplex secondary floor, upload/download permissions and CEO-only Vault delete. Large hosted uploads require a real provider-limit check; local tests did not prove 500 MiB hosted transfer.
- APIs return JSON errors rather than SPA HTML. SQL/config/private service files cannot be downloaded. Existing listings, media, branch data and published visual settings remain present.
- Reload the Sales PWA and confirm it uses the new assets; do not clear genuine offline work indiscriminately.

Click-to-call and AI chat remain disabled by the package. Existing hosted test-user/data cleanup remains a separate unfinished task: no broad deletion SQL is supplied. Remove only positively identified test records after verifying their relationships and preserving real accounts/data.

## 9. Rollback and evidence

If sign-in, role isolation, existing records or API routes fail, keep writes paused and return traffic to the preserved matching code/private-configuration release. Schema additions may have received new records: do not blindly drop columns/tables or restore an older database over new writes. Reconcile new data and restore matching backups only after assessing that loss; a reviewed forward repair is often safer after partial DDL.

Record imported files, database names, schema results, package checksums, changed pointers, time of switch and smoke-check results privately. The supplied build/audit reports describe local evidence, not an already deployed or hosted-verified installation.
