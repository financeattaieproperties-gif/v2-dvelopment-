# Attaie Properties V2: cPanel, MySQL and Android Studio

This guide targets **https://website.attaieproperties.com**, its separate document root, and separate V2 databases. It does not authorize replacing the live V1 website. Build and fixture-test evidence belongs in the release's `BUILD-STATUS.json` and the run record; a successful local build does not establish a hosted installation.

## 1. Prepare the website on your Windows computer

1. Open this repository in a terminal. Install the supported Node.js version, PHP 8.3 and Python 3 locally. PHP needs `pdo_mysql`, `mysqli`, OpenSSL, cURL, fileinfo and sessions for the backend checks. None of Node, Python, Composer or a terminal is required on the cPanel server.
2. Run `npm ci`, `npm ci --prefix admin-panel`, and `npm ci --prefix apps/staff`. Do not copy `node_modules` to cPanel.
3. Run the verification commands recorded in the release handoff. Build the customer app with `npm run build:customer`. The staging packager builds from source independently; do not substitute a stale root `dist` folder.
4. Run `node scripts/package-dashboard-completion.mjs --staging`. Use the new `releases/manual-staging-dashboard-completion-*` directory printed by that command. If a command fails, stop packaging and repair the reported failure first.
5. Keep `database/`, this guide, the manifest and all setup material on your computer. The public archive and private archive have different destinations.

## 2. Confirm the testing domain and PHP

1. In cPanel **Domains**, find `website.attaieproperties.com`. Record its exact document root. It must differ from the live domain root.
2. Back up that testing root, all V2 databases, existing uploads and private configuration. Export SQL through phpMyAdmin. Keep a dated copy outside the web root.
3. In **SSL/TLS Status**, enable and verify HTTPS for the testing hostname.
4. Use **MultiPHP Manager** or the host's PHP selector to select PHP 8.3. Enable `mysqli`/mysqlnd, `pdo_mysql`, `openssl`, `curl`, `fileinfo`, `mbstring`, JSON and sessions. Ask the host to verify outbound HTTPS to Firebase/Google with a valid CA certificate store if authentication cannot reach Google.
5. Check PHP upload/post limits in **MultiPHP INI Editor**. Allow an 8 MiB customer identity document plus multipart overhead and at least 128 MiB PHP memory. Ask the host to confirm MySQL `max_allowed_packet` is at least 16 MiB for private document storage. Keep Apache directory indexing disabled. Do not display PHP errors to visitors.

## 3. Create isolated V2 databases

Use **Database Wizard** or **Manage My Databases**. cPanel often prefixes database and user names with the account name. Save exact names and passwords in your password manager.

| Database | Content | Runtime access |
| --- | --- | --- |
| V2 website | Public catalog, website inquiries, website admin, visits, SEO | Website runtime user only |
| V2 internal CRM | Staff identity/roles/branches, leads, inventory, finance, HR, engineering | Staff runtime user only |
| V2 submissions | Marketing/publishing handoff | Separate submission user, granted only where needed |
| V2 customer | Customer profiles, listings, company evidence, conversations, favorites, notifications | Customer runtime user only |

1. Create each database and a separate strong-password user. Add each user only to its intended database. Do not reuse V1 credentials.
2. For a **new empty installation**, open phpMyAdmin and select the intended database before each import. Run `SELECT DATABASE(), VERSION(), @@version_comment;` and compare the name with your written record.
3. Import `database/fresh/01-website.sql` into WEBSITE, `02-internal-crm.sql` into INTERNAL CRM, `03-submissions.sql` into SUBMISSIONS, and `04-customer.sql` into CUSTOMER. Never combine these files in one database.
4. Check each import result. Do not blindly retry a partly applied migration. Existing installations use reviewed missing migrations from `database/upgrade/`, after a backup and rehearsal on a copy. Fresh SQL is never an upgrade/reset script.
5. This code uses some MariaDB migration syntax, including `ADD COLUMN IF NOT EXISTS`. Confirm host engine compatibility before importing. Local MariaDB results do not prove compatibility with a different MySQL version.
6. Fresh project/unit catalogs must be empty. Add your actual inventory through the UI. Do not import the retired bundled project artwork or fictional test fixtures.

## 4. Upload private backend files first

1. Open cPanel **File Manager**, then **Settings**, and enable **Show Hidden Files**.
2. Go to your account home, for example `/home/CPANEL_USER`. This destination must be outside **every** domain document root.
3. Upload and extract `UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip` there. The resulting directory is `/home/CPANEL_USER/attaie-v2-private/`. Keep service sources, configuration, sessions and chat storage inside it.
4. Copy `config.example.php` to `config.php` for staff. Fill the INTERNAL CRM DSN/user/password, testing origin, Firebase project ID/web API key, private session path, and separate submission connection. Leave `allow_local_http` false on the host.
5. Copy `website-db.example.php` to `website-db.php`. Fill WEBSITE and separate SUBMISSION credentials. Keep `ATTAIE_MANUAL_SCHEMA` true. Configure chat and `WEBSITE_VAULT_STORE_DIR` storage outside every web root. The packaged private `vault_store/` directory must exist and be writable by PHP. Keep unused Etisalat and AI integrations disabled until separately configured and verified.
6. Copy `customer/config.example.php` to `customer/config.php`. Fill CUSTOMER credentials, Firebase project/API key, HTTPS origin and the private verifier path to `../app/src/FirebaseAuth.php` using its absolute server path. Follow the exact keys and comments in that version's template.
7. Configure a real active CRM intake branch in customer configuration. Set the owner-chosen Individual active-listing allowance. An unset allowance intentionally prevents Individual submission; accounts remain free. Company listing submission requires an approved company application. Do not invent billing details.
8. Give PHP access to private session/chat directories. Use account-owned restrictive permissions supported by the host (typically directories 700/750 and private files 600/640). Do not use 777. Customer upload bytes are stored in the private customer database, not exposed as raw public files.

## 5. Upload public website contents

1. Enter the **testing subdomain document root** recorded in step 2. Verify the path again before replacing files.
2. Upload `UPLOAD-WEBSITE-CONTENTS.zip`, extract its contents directly there, then remove the uploaded archive. `index.html`, `api/`, `staff-api/`, `customer-api/`, `customer/`, `admin/` and the department folders must sit directly under the document root.
3. Include hidden `.htaccess` and `.user.ini` files. Do not create an extra `dist/` nesting level.
4. Edit the path-only `api/db.php` pointer to your absolute private `website-db.php` path. Do not paste database passwords into public pointer files.
5. Edit `staff-api/paths.php` to point to private `app/` and private staff `config.php`. Edit `customer-api/paths.php` according to its template to point to private customer service/configuration. These files contain paths, not credentials.
6. Confirm SQL, `.env`, service-account keys, customer evidence, signing keys, backups, setup material and private configuration were not uploaded into the web root.
7. Retain writable website upload directories and existing files when upgrading. Do not delete historical uploads to make a fresh package look clean.
8. For an existing V2 Digital Vault, back up and copy its confirmed `stored_filename` files into the configured private `vault_store/` directory. Verify authenticated downloads and hashes before removing the old V2 public copies. Block raw public `/uploads/vault/` access during migration. This is an owner-run data migration; no live files are moved by the package. The vault API serves authorized downloads through `/api/vault.php?download_id=ID`.

## 6. Configure Firebase and provision staff

1. In the intended **V2 Firebase project**, enable Email/Password authentication. Enable Google only if you intend to offer it. Add `website.attaieproperties.com` under Authentication authorized domains.
2. Ensure the frontend public Firebase configuration and backend project ID/API key target the same project. Firebase web API keys are client configuration; service-account private keys never belong in web/Android bundles.
3. Create the first CEO in Firebase Authentication. Record the exact UID. Import the edited `database/04-firebase-owner.template.sql` into INTERNAL CRM. Never put passwords in SQL.
4. Sign in at `/ceo/`. Create/confirm the active intake branch and explicitly map Managers/staff to their real Firebase UIDs and branches. Agency customers never receive staff roles.
5. Website `/admin/` authorization is separate. Configure the existing `ADMIN_FIREBASE_UIDS` allowlist in private website configuration for an explicitly approved website admin. Do not assume a customer or staff signup grants catalog-admin access. Retain existing reviewed mappings on upgrade.
6. Create a fictional customer through `/customer/`, verify its email using the real Firebase email link, and test its own profile. Do not test mutations against V1 or with real customer documents.

## 7. Verify the hosted installation

Use an ordinary browser and a private window. Record results; this is required hosted evidence.

1. Load public home, property discovery and real existing project explorer. Confirm their current layout/navigation and empty-state behavior.
2. Reload deep links such as `/customer/listings`, `/admin/properties` and `/sales/leads`. They must load the intended SPA, not a 404 or public homepage.
3. Check that API failures return JSON errors, never HTML success pages. Unauthenticated private endpoints must reject access. An unconfigured backend must return an honest unavailable response.
4. Test customer registration, email verification, sign-in/out, recovery, profile, preferences and language persistence. Test English/Dari, keyboard focus, reduced motion and phone widths.
5. Use fictional listing photos. Save a draft, reload it, submit it, then review through an authorized CEO/Manager queue. Confirm a customer cannot approve their listing or read another customer's records. Only an approved listing appears in the customer public catalog.
6. Submit separate fictional Tazkira/portrait/licence files for a company. Check private downloads require owner/reviewer access. A company rejection and a listing rejection must remain separate.
7. Test buyer inquiry, owner reply, notifications, favorites, stale-update conflict and retry behavior. Confirm an unavailable service never reports delivery.
8. Test each staff role, branch isolation, public website inquiry, website admin uploads, submission publishing and finance/HR workflows with fictional data. Disable or clearly report integrations not configured.
9. Inspect browser console/network, Apache/PHP logs, response status codes and database counts. Logs must not contain tokens, passwords or document bytes.

## 8. Build the customer Android app in Android Studio

1. Install Android Studio, then open **the `customer-android` folder**, not the repository root or `sales-android`.
2. In SDK Manager install Android SDK Platform 35, Build Tools and Platform Tools. Create an API 35 emulator or connect a test phone running Android 7.0/API 24 or later. Enable Developer options and USB debugging on the phone and accept its computer authorization prompt.
3. Set Gradle JDK to the compatible JDK configured by this project (Android Studio's bundled JBR or the tested JBR 21). Java/Kotlin source target remains 17. Accept Gradle sync and install requested SDK components. Do not change AGP/Gradle versions merely to remove a warning.
4. Configure the customer HTTPS API base and Firebase public client configuration using the settings documented in the current `customer-android/README.md`. Keep signing passwords and private server credentials out of Gradle source. HTTPS production builds must not permit cleartext traffic.
5. Select the `app` debug variant, choose your device and click **Run**. For a shareable test APK use **Build > Build App Bundle(s) / APK(s) > Build APK(s)**. Menu wording varies by Android Studio version.
6. Equivalent PowerShell commands, from `customer-android`: `./gradlew.bat testDebugUnitTest assembleDebug --no-daemon --max-workers=2`. The APK is `app/build/outputs/apk/debug/app-debug.apk`. A debug APK is a test build, not a Play Store release.
7. Test the 24-route matrix in the app handoff: sign-in, signup, verification, recovery, home/discovery/filter/detail, favorites, dashboard, listing steps/edit/review/status, company application/evidence/review, inquiries/reply, notifications, account/profile/preferences and sign-out. Check LTR/RTL, system Back, rotation, keyboard/IME, offline/API errors, image loading and transitions. Keep original screens and route names.
8. Native Kotlin uses Compose transitions and pager gestures. GSAP/Motion/Swiper apply to the web and Sales WebView wrappers; adding JavaScript libraries does not animate native Compose screens.

## 9. Build the separate Sales Android wrapper

1. From repository root run `npm run build:sales-android`. This builds the staff Sales source with preview disabled and syncs local web assets.
2. Open `sales-android` as its own Android Studio project. Sync Gradle, choose a device and run it.
3. Or from `sales-android` run `./gradlew.bat assembleDebug`. Keep this staff app distinct from the customer app. Test real staff sign-in, role/branch access, navigation, offline queue and reconnect behavior.

## 10. Sign an Android release

1. In Android Studio select **Build > Generate Signed App Bundle or APK**. Choose AAB for Play Console or APK for authorized direct distribution.
2. Select an existing private upload keystore, or create one through the wizard. Save it outside the repository and back it up in a secure location. Store its passwords in your password manager. Losing the signing material can prevent updates.
3. Select the `release` variant, increase versionCode/versionName appropriately, and generate the artifact. Never commit `.jks`, `.keystore`, signing passwords or service-account keys.
4. Verify the signed artifact and install/test the release on a physical phone. A successful debug build does not prove release signing, hosted integration or store acceptance.
5. Keep release rollout separate from this local preparation. iOS native archives require macOS/Xcode and their own signing credentials.

## 11. Roll back an unsuccessful testing upgrade

1. Stop test users from writing while investigating. Keep the failed candidate's sanitized logs and version manifest.
2. Restore the previous testing web/private files from your backup. If a schema change is incompatible, restore all affected V2 databases and matching uploads/configuration from the same consistent backup. Do not apply an improvised destructive down migration.
3. Recheck auth, catalog, an inquiry and each affected staff workflow before reopening testing. Never use V1 as the rollback destination.

## Official references

- [Android Studio build and run](https://developer.android.com/studio/run)
- [Android command-line builds](https://developer.android.com/build/building-cmdline)
- [Android release signing](https://developer.android.com/studio/publish/app-signing)
- [cPanel File Manager](https://docs.cpanel.net/cpanel/files/file-manager/)
- [cPanel database tools](https://docs.cpanel.net/cpanel/databases/)
- [cPanel phpMyAdmin](https://docs.cpanel.net/cpanel/databases/phpmyadmin/)

Project-specific configuration keys, SQL order, paths and commands above must match the exact candidate. The release handoff records any remaining gap; documentation alone is not a deployment test.
