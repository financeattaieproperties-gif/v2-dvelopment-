# Attaie Properties Android

The official Android app opens the complete Attaie Properties company website at launch. It keeps the existing package `com.attaieproperties.v2`, official icon/name and user data. It does not substitute the native customer marketplace welcome for the company homepage.

Public pages, projects, properties, details, galleries, About, agents, careers and contact use the deployed website's own content and responsive English/Dari design. Customer-owned listings use the website's **Customer account** portal, including its login, registration, verification, account setup and Add listing workflow.

## Website configuration

`ATTAIE_WEBSITE_HOME_URL` (Gradle property or matching environment variable) defaults to `https://attaieproperties.com/`. Use an HTTPS origin root without credentials, path, query or fragment. Staging must be selected explicitly when needed; do not redirect the app to V1 development services.

Public company pages stay in a restricted WebView. The authenticated `/customer` and `/workspace` flows use a secure browser-backed in-app tab so their existing Firebase popup authentication, uploads and private document downloads keep their normal browser session. An enabled Custom Tabs browser is required for those workflows. Website and portal retain their own existing language toggles/preferences; there is no invented language query or native token/cookie bridge.

The host supports Back/history, public-page file selection, user-triggered popup links, fullscreen video, phone/email/maps/WhatsApp links, and browser-handled public HTTPS documents. Public HTML inquiry receipt Blob downloads use a top-frame, exact-origin message channel and Android's Save document picker. A bounded temporary receipt payload in private cache survives picker recreation; completed/cancelled files are removed and stale orphan payloads expire after24 hours. No broad storage permission is needed. Modern Android System WebView with origin-aware WebMessage support is required for receipt saving.

Load failures have Retry and Open website actions. TLS errors are rejected. Rotations/resizes retain the WebView; bounded saved browsing state restores history on process recreation, with current-page fallback if serialized state exceeds256 KiB. Unsaved website forms and every server workflow still require device/UAT acceptance.

## Build and verify

Open `customer-android/` in Android Studio. The project uses Gradle8.9, SDK35 and JVM17 bytecode; the existing local JBR21 toolchain can build it.

```powershell
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug --no-daemon --max-workers=2 --console=plain
adb devices -l
adb install --user 0 -r app\build\outputs\apk\debug\app-debug.apk
```

Use a freshly discovered explicit ADB serial when more than one connection exists. Keep one launcher on the owner's Samsung phone: install only for Owner profile0. Unrestricted installs can create a second installation in Samsung's Dual App profile. Gallery Studio is disabled and has no launcher intent; do not enable it without the owner's request.

For owner-profile fixture instrumentation:

```powershell
adb install --user 0 -r -t app\build\outputs\apk\androidTest\debug\app-debug-androidTest.apk
adb shell am instrument -w -e class com.attaieproperties.v2.WebsiteHostTest,com.attaieproperties.v2.CustomerScreenCoverageTest,com.attaieproperties.v2.WebsiteCatalogFlowTest com.attaieproperties.v2.test/androidx.test.runner.AndroidJUnitRunner
adb uninstall com.attaieproperties.v2.test
```

Use Gradle's connected-device tests on an emulator or isolated test device. `WebsiteHostTest` serves fictional HTML through exact-URL, main-frame GET interception with no-store responses and delegates navigation/security callbacks to the real production client. Browser/file/document intents are intercepted; it does not establish authenticated hosted workflows. These seven host tests require API26+ to retrieve the real WebViewClient; API24–25 device behavior remains unverified. `CustomerScreenCoverageTest` preserves all24 legacy native routes in English and Dari with fictional fixtures. `WebsiteCatalogFlowTest` checks the preserved native catalog against fictional HTTP responses. Tests may issue read-only homepage GETs on Activity launch; they must not submit real applications, inquiries or listings.

The Espresso3.7.0 pin supports newer Android emulator input handling. [AndroidX Test release notes](https://developer.android.com/jetpack/androidx/releases/test#espresso-3.7.0)

## Preserved native customer implementation

The original24 Compose routes, ViewModel/state contract and native catalog remain in source and regression tests. They are not the production website-first entry experience.

Their retained HTTPS adapter defaults to `https://website.attaieproperties.com/customer-api/v1` and reads public Firebase client fields from `../firebase-applet-config.json`. Optional Gradle/environment overrides are `ATTAIE_CUSTOMER_API_BASE_URL`, `ATTAIE_FIREBASE_WEB_API_KEY` and `ATTAIE_FIREBASE_PROJECT_ID`. These native fields do not replace the website portal's deployed Firebase configuration. Keep service accounts, passwords, database credentials and signing material private.

Native customer-owned listing IDs and legacy website IDs remain separate. The preserved `WebsiteCatalogActivity` uses public website properties/project apartments and receipt-confirmed inquiries. Its retry UUID and payload remain locked while delivery is unconfirmed; this is not a durable background outbox. See [native catalog verification](docs/website-catalog-verification-2026-11-30.md) and [Customer API v1](../docs/api/customer-v1.md).

## Release evidence

Use the current website-first run record under `.workflow/runs/2026-12-01-website-first/` for candidate status. Earlier native-motion/launcher reports describe earlier candidates. A successful build or synthetic fixture test does not establish Google sign-in, customer uploads, publishing, agency approval, receipt delivery, careers/workspace submissions or production readiness. Validate those with disposable owner-approved accounts and records on the confirmed V2 target. No website/backend deployment is performed by building or installing this APK.
