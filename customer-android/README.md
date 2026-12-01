# Attaie Properties V2 Customer Android

This independent Kotlin and Jetpack Compose application contains the original 24 customer screens in English and Dari. Open `customer-android/` in Android Studio with JDK 17 and Android SDK 35. The checked-in Gradle 8.9 wrapper supports Windows and Unix shells.

## Configure the V2 test app

The build defaults to `https://website.attaieproperties.com/customer-api/v1` and reads the public Firebase `apiKey` and `projectId` fields from `../firebase-applet-config.json`. In an isolated checkout, set these Gradle properties or matching environment variables for the same V2 environment:

- `ATTAIE_CUSTOMER_API_BASE_URL`
- `ATTAIE_FIREBASE_WEB_API_KEY`
- `ATTAIE_FIREBASE_PROJECT_ID`

Enable Firebase Email/Password authentication and configure Firebase's verification and recovery emails. The APK contains public Firebase client configuration. Keep service-account credentials, passwords, database connection details, and release signing material private. The matching V2 customer API must be reachable over HTTPS and use the same Firebase project. See [Customer API v1](../docs/api/customer-v1.md) and the [production handoff](docs/production-handoff.md).

## Run and verify

```powershell
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:lintDebug
.\gradlew.bat :app:connectedDebugAndroidTest
adb install --user 0 -r app\build\outputs\apk\debug\app-debug.apk
```

Keep one customer launcher on the owner's phone: install explicitly for the main Android profile (`--user 0`), using a freshly discovered ADB serial when multiple devices are connected. Unrestricted installs can also install the package into Samsung's Dual App profile and create duplicate icons. The debug Gallery Studio activity is disabled and has no launcher intent; keep it disabled unless the owner explicitly requests that development preview. For physical-phone instrumentation, use the explicit profile-scoped APK installation below.

Run the connected test with an emulator or test device attached. The test renders all 24 routes in English and Dari with fictional fixtures. It checks a visible screen element and saves each PNG under the app cache. Gradle may uninstall the test application after the run, removing that cache. To retain the screenshots, install the already built APKs and run the same instrumentation suites directly before extracting the cache:

```powershell
adb install --user 0 -r app\build\outputs\apk\debug\app-debug.apk
adb install --user 0 -r -t app\build\outputs\apk\androidTest\debug\app-debug-androidTest.apk
adb shell am instrument -w -e class com.attaieproperties.v2.CustomerScreenCoverageTest com.attaieproperties.v2.test/androidx.test.runner.AndroidJUnitRunner
cmd /c "adb exec-out run-as com.attaieproperties.v2 tar -cf - -C cache test-screens > customer-test-screens.tar"
tar -xf customer-test-screens.tar
```

The Android 17 emulator requires the Espresso 3.7.0 input manager compatibility fix. The version is pinned for instrumentation tests. [AndroidX Test release notes](https://developer.android.com/jetpack/androidx/releases/test#espresso-3.7.0)

The screen fixtures exercise Compose rendering and navigation. Hosted end-to-end testing uses disposable Firebase accounts and the approved V2 test backend. Check email verification and recovery, cross-device preferences and favorites, listing media and review, agency evidence, inquiries, and notification read state on that deployment.

## Customer workflows

- Sign in with email and password. Verification and recovery use Firebase email links. A remembered session is encrypted with Android Keystore and can refresh its Firebase ID token. Log out clears the local session.
- Browse customer-owned published listings. **Browse Attaie website listings** opens a separate native Compose catalog inside the app, with properties and project apartments from the website API. Customer saves and seller conversations retain their customer record IDs and customer API.
- Save and resume listing drafts. The app uploads the selected image bytes, uses server IDs and revisions, submits changes for moderation, and supports the owner transitions allowed by the API.
- Submit separate Tazkira, portrait, and licence files for agency review. An independent business registration file is optional.
- Manage buyer conversations and seller replies, in-app notifications, contact profile, and English/Dari preferences. The V2 API returns the review and notification records.

## Native Attaie website listings

The Explore shortcut launches the app's private `WebsiteCatalogActivity`, without a browser or WebView. It uses the HTTPS origin of `ATTAIE_CUSTOMER_API_BASE_URL` and the existing `/api/get-properties.php`, paginated `/api/get-project-units.php?all=1`, and `/api/submit-lead.php` endpoints. Firebase tokens are never sent to these public website endpoints.

Search properties and project apartments, view their details and gallery, and send an inquiry with a name, email, phone, and message. Successful website submissions create Website Admin Leads through the existing website service; they are separate from customer marketplace conversations. Regular property inquiry IDs remain numeric strings. Project apartment inquiry IDs use `unit-<id>`, matching the website inventory card namespace, and include the apartment reference in the message.

The form shows success only after a validated server receipt. An unconfirmed submission keeps its original payload and UUID for manual retries, including activity recreation. Submitted fields stay locked while delivery is unconfirmed. Input rejected by HTTP 400/422 can be corrected. Saved instance state supports system recreation; this is not a durable background outbox after the user closes the task or clears app storage.

Tests: `WebsiteCatalogApiTest` covers endpoint contracts and pagination; `WebsiteCatalogViewModelTest` covers retries and saved state; `WebsiteCatalogFlowTest` exercises native navigation and English/Dari forms using fictional HTTP fixtures. See `docs/website-catalog-verification-2026-11-30.md` for current evidence and hosted limitations.
