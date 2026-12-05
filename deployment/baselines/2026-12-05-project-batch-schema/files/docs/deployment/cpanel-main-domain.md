# Attaie Properties V2 on attaieproperties.com

This package targets **https://attaieproperties.com**. The public website opens at `/`, the customer app at `/customer/`, and the admin and staff panels at their existing root paths. The archives have separate public and private destinations.

1. In cPanel **Domains**, find the exact document root for `attaieproperties.com`. If that root already serves the live site, back up its files, uploads, configuration and databases. Prepare and test the new site in an isolated document root before switching live traffic. Keep the existing live databases and credentials separate from V2. Plan any transfer of existing listings or accounts before switching because fresh V2 databases start without those records.
2. In **SSL/TLS Status**, verify HTTPS for the domain. In **MultiPHP Manager**, select PHP 8.3 with mysqli/mysqlnd, PDO MySQL, OpenSSL, cURL, fileinfo, mbstring and sessions. Allow an 8 MiB identity file plus multipart overhead and confirm that the database supports a packet size of at least 16 MiB. Rehearse the supplied SQL on the host's actual database engine and version.
3. In **Database Wizard**, create separate V2 databases and runtime users for WEBSITE, INTERNAL CRM, SUBMISSIONS and CUSTOMER. In **phpMyAdmin**, select each new empty database and import its corresponding file from `database/fresh/`. Use the instructions under `database/upgrade/` for existing V2 databases. Keep all SQL outside the document root.
4. In **File Manager**, enable **Show Hidden Files**. Extract `UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip` outside every domain's document root. If an existing private folder serves the live site, extract the new folder alongside it and keep the live folder intact. Inside the new folder, copy `website-db.example.php` to `website-db.php`, `config.example.php` to `config.php`, and `customer/config.example.php` to `customer/config.php`. If the new folder uses a different name or parent path, update every absolute private path in the configs and pointers. Set V2 database credentials and Firebase public project settings. Keep `ATTAIE_MANUAL_SCHEMA` enabled. Set the active CRM intake branch and the Individual listing allowance when available. Leave local HTTP disabled.
5. Extract `UPLOAD-WEBSITE-CONTENTS.zip` directly into the intended V2 document root, including `.htaccess` and `.user.ini`. The root should contain `index.html`, `customer/`, `customer-api/`, `api/`, `staff-api/` and the staff panels. Set the private paths in `api/db.php`, `staff-api/paths.php` and `customer-api/paths.php`. Keep secrets out of these path-only files and delete the uploaded ZIP from the document root after extraction.
6. In the V2 Firebase project, add `attaieproperties.com` to Authentication **Authorized domains**. Enable Email/Password and any intended Google sign-in. If serving `www`, redirect it to `https://attaieproperties.com` or configure it separately in Firebase. Provision the CEO with the exact Firebase UID using `database/04-firebase-owner.template.sql` in INTERNAL CRM. Set the separate Website Admin Firebase UID allowlist in private website configuration.
7. Before switching live traffic, verify HTTPS and reload deep links for the customer, admin and staff apps. With disposable accounts in the isolated V2 environment, test email verification, sign-in, customer listing and company review, inquiries and staff role access. Confirm the root page canonical URL and `/sitemap.xml` use `https://attaieproperties.com` when served from that domain. Check that raw private files are inaccessible and that API errors return JSON. The package ships with click-to-call and AI chat disabled.
8. After a successful rehearsal, switch the domain to the verified V2 document root with your hosting provider. Keep the previous document root and configuration available for rollback. If you roll back, restore matching files, configuration and databases from the same backup or switch back to the preserved previous site.

## Preserve the current website content

The package ships the V2 design and Signature Projects interface. The fresh SQL deliberately contains no live projects, units, or public branch records. The staff schema contains an initial CRM branch; it does not contain your existing branch directory or staff assignments. Before any switch, keep a private backup of the current website database, uploaded media, and any published visual configuration at `visual-config/data/published.json`. Record the public website branch list separately from any CRM branches and staff assignments.

Rehearse migration on a copy. Compare the current website schema with the V2 schema before transferring project, unit, property, or public branch rows. Preserve relationships and existing media URLs or update their references together. Check any published hero or explorer settings alongside their referenced images, floor plans and project IDs. Compare the current and replacement home, project explorer and branch pages before switching traffic.

## Test accounts and panel access

Use test mailboxes you control. Create a separate Firebase Email/Password identity for each line below, including separate identities for roles listed on the same line. Save the email, UID and panel path in your own test-account list. Keep unique passwords in your password manager.

| Panel | Account or role to test |
| --- | --- |
| `/ceo/` | CEO (`ceo`) |
| `/management/` | Branch Manager (`manager`); CEO also has access |
| `/callcenter/` | Call Center Agent (`callcenter`) |
| `/sales-leader/` | Sales Team Leader (`sales_leader`) |
| `/sales/` | Sales Agent (`sales`) |
| `/finance/` | Finance Manager (`finance_manager`) |
| `/marketing/` | Marketing Manager (`marketing_manager`), Videographer (`videographer`), Editor (`editor`) |
| `/engineering/` | Architect (`architect`), Graphic Designer (`graphic_designer`), 3D Visual Designer (`visual_designer_3d`) |
| `/dashboard/` | Reuse each staff account to check the dashboard's role routing |
| `/admin/` | Separate Website Admin Firebase identity |
| `/customer/` | Register one Individual and one Company account through the customer app and verify both emails |

For a fresh CRM, use the authorized CEO identity to bootstrap access with `database/04-firebase-owner.template.sql`. In `/ceo/`, create or select a dedicated test branch. In Staff, add each other staff test account with its matching Firebase email and UID, exact role, and test branch. Use the branch assignment controls for the Manager and assign the Sales Agent to the test Sales Leader when testing the team workflow. The dedicated Website Admin UID belongs in the private website configuration's `ADMIN_FIREBASE_UIDS` allowlist.

Use separate private browser sessions, or sign out between accounts. Verify each intended panel opens and that a lower-privilege or customer account cannot open an unauthorized panel. Use fictional listings, companies, and leads in the isolated V2 environment. Disable temporary privileged accounts in both Firebase and V2 when testing is finished.

To rebuild locally, run `node scripts/package-dashboard-completion.mjs --production` from the checkout. The command creates archives under `releases/` and performs no hosting or database operations. For Android, use the separate Android Studio guide. Any existing test APKs still use their original API settings until rebuilt.
