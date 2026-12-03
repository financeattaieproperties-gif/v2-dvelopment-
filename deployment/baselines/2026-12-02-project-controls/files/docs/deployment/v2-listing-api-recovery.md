# Restore the V2 listing APIs through cPanel

Target: **https://website.attaieproperties.com only**, using its separate document root and V2 WEBSITE database. The customer Android APK already targets this hostname; a working upload does not require rebuilding that APK.

## What the current errors mean

Observed on 2026-11-30: the testing root returned LiteSpeed HTML 403; `/index.html`, `/api/get-properties.php`, `/api/get-project-units.php?all=1&page=1&limit=100`, `/api/submit-lead.php` and `/customer-api/v1/catalog` returned LiteSpeed HTML 404. PHP JSON errors were not reached. This is consistent with missing upload contents or a different document root. The actual cPanel root must be checked in Domains; its path has not been inspected remotely.

The prepared public archive includes those PHP endpoints and their helpers. Root routing keeps `/api/` out of the SPA fallback. Customer private pointers now match the private archive's `customer/` directory. Existing-site SQL includes the previously omitted inquiry receipt/follow-up upgrade, outside the document root.

## 1. Confirm the testing destination and back up

In cPanel **Domains**, locate `website.attaieproperties.com` and record its exact **Document Root**. Confirm this is different from every V1/main-domain root. Open that exact directory in File Manager. Enable **Show Hidden Files** in Settings.

Back up its current files, uploads, V2 database, public path pointers and private configuration outside the web root. Export the V2 WEBSITE database through phpMyAdmin. Keep original private configuration and real listing/media records. Do not empty the database or delete uploads to fix an HTTP 404.

## 2. Upload the two archives to their different destinations

- Extract **UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip** in your cPanel account home, outside every document root. It creates `attaie-v2-private/` containing `website-db.example.php`, staff `app/`, and `customer/`.
- Extract **UPLOAD-WEBSITE-CONTENTS.zip** directly into the verified testing document root. The root must contain `index.html`, `.htaccess`, `.user.ini` and the `api/`, `admin/`, `customer-api/` and other app directories. Do not create an extra `dist/` or ZIP-name folder around these files.
- Keep existing real private `website-db.php`, staff `config.php`, customer `customer/config.php`, sessions, vault/chat storage and uploads. The archive supplies example configuration, not real passwords.
- Keep SQL, `START-HERE.md`, `LISTINGS-AND-INQUIRIES.md`, manifests and verification reports outside the web root.

If `api/get-properties.php` is not visible inside this exact document root after extraction, the upload is in the wrong folder or incomplete.

## 3. Align the path-only public files and private configuration

Replace `CPANEL_USER` in the three public pointer files with the actual cPanel account name. They contain only paths:

| Public file | Required private target |
| --- | --- |
| `api/db.php` | `/home/CPANEL_USER/attaie-v2-private/website-db.php` |
| `staff-api/paths.php` | `.../attaie-v2-private/app` and `.../attaie-v2-private/config.php` |
| `customer-api/paths.php` | `.../attaie-v2-private/customer` and `.../attaie-v2-private/customer/config.php` |

For a new installation, copy private example files to those real configuration names. For an existing installation, compare and edit the existing configuration instead of overwriting it. Set the website `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS` to the **separate V2 WEBSITE database**. Keep `ATTAIE_MANUAL_SCHEMA` true so HTTP requests never perform schema upgrades. Configure existing private storage directories and distinct submission credentials as documented in `START-HERE.md`.

The native company catalog and Website Admin Leads both use this website database. Do not point `api/db.php` at the customer or internal CRM database. Staff/customer Firebase configuration remains separate. Never put passwords in the public pointer files, SQL, APK or frontend assets.

Use cPanel MultiPHP Manager to select PHP 8.3 and enable `mysqli`/mysqlnd, JSON and sessions, plus the extensions listed in `START-HERE.md`. Keep display_errors disabled. Use the testing hostname's valid HTTPS certificate.

## 4. Check the schema without changing existing records

In phpMyAdmin select the verified **V2 WEBSITE** database and run `database/upgrade/website/00-read-only-preflight.sql`. Check the selected database and engine before proceeding. Compare its catalog table definitions with the saved baseline/current schema.

- **Existing database:** preserve all catalog/lead rows. The app needs `properties`, `projects`, `project_units` and the current lead receipt fields. If ALL eight receipt/follow-up columns and both unique indexes are absent, review `database/upgrade/website/2026-11-13-inquiry-receipts.sql` on a disposable copy, then apply it once after backup. If partially installed, stop and resolve the exact missing changes; the complete ALTER is not safe to repeat. The migration leaves legacy lead values intact and adds `website_inquiry_events`.
- **New empty database only:** use `database/fresh/01-website.sql`. Do not also run the receipt upgrade. Fresh packages contain empty project/unit catalogs; add real records through Website Admin after setup.
- Do not import another database's fresh SQL into WEBSITE. Follow `START-HERE.md` for the separate internal CRM, submissions and customer databases. Do not use a fresh schema as an upgrade or import fictional test fixtures.

## 5. Read-only checks after upload

Open these exact HTTPS URLs:

1. `/index.html`: website HTML, no LiteSpeed 404.
2. `/api/get-properties.php`: HTTP 200 and a JSON array. `[]` means no website properties in the configured database.
3. `/api/get-project-units.php?all=1&page=1&limit=100`: HTTP 200 and a JSON object with `items`, `page`, `limit`, `total`, `has_more`.
4. `/api/submit-lead.php` in a browser GET: HTTP **405 JSON** is expected because submission requires POST. HTTP 404 HTML still indicates a missing file/root.
5. `/api/admin/leads.php` while signed out: HTTP **401 JSON** is expected. Sign into the existing V2 Website Admin and open Leads to verify authorized reads.

If files exist but still return HTML 404, ask the host to confirm this hostname's document root/vhost and `.htaccess` handling. A PHP 500/503 after upload is a different error: inspect the private server error log for configuration/schema/extension issues. Do not expose diagnostics or credentials publicly.

## 6. Verify real listing and inquiry behavior

Real listings must already exist in the V2 WEBSITE database or be created using Website Admin. A new empty database truthfully returns an empty catalog. Historical V1 inventory is not copied automatically; any migration requires a separate reviewed data/media import.

In the customer Android app open Explore, then **Browse Attaie website listings**. Confirm properties and project apartments load inside the app. For an owner-controlled acceptance test, use a fictional contact on a chosen V2 listing, send one inquiry, note the receipt and verify that same receipt in **Website Admin → Leads**. The source is `Website`; apartment inquiry identifiers start with `unit-`. Retry an unconfirmed inquiry using the same form/request ID and confirm there is only one lead. Do not test with real customer personal data.

## 7. Rollback

Retain the previous public files and private configuration outside the web root. If file/config checks fail, restore that matching pair without replacing uploads or database rows. Receipt upgrades are additive and preserve legacy rows; keep the added columns for compatible rollback. Do not drop receipt/event tables or restore an old database over newly received inquiries. Investigate partial SQL failures against a copy before further imports.

Package preparation and local fixture checks do not prove hosted installation. Record the owner's upload/import result and these server checks before calling the V2 APIs fixed on the host.
