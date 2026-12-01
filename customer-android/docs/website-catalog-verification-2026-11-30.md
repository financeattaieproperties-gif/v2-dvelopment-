# Native website listings: verification record

Date: 2026-11-30, America/Los_Angeles. Work completed in the existing `customer-android/` project on `feature/customer-android-production-prep-20261128`, based on HEAD `2eac752f584f05e6f79499b610a78763c689cb15` plus existing local changes. This is a debug candidate, not a production release approval.

## Result and hosted limit

Explore's **Browse Attaie website listings** now launches the private native `WebsiteCatalogActivity`, without Chrome or a WebView. Native screens support property and project-apartment inventory, search, source filtering, details, image galleries, inquiry validation, retry and receipt display in English/Dari with RTL layout.

Inquiries use the existing website `/api/submit-lead.php` contract. Its owning source, `public/api/inquiry-service.php`, saves to `leads` with source `Website`; `public/api/admin/leads.php` reads those same rows for Website Admin. Regular property identifiers remain numeric strings; project apartments use `unit-<id>` (the website inventory card namespace) and an apartment reference in the message. Customer marketplace inquiries remain on the separate customer API. No Firebase bearer token is attached to website requests.

Read-only HTTPS probes returned **404 Not Found** for both configured endpoints:

- `https://website.attaieproperties.com/api/get-properties.php`
- `https://website.attaieproperties.com/api/get-project-units.php?all=1&page=1&limit=100`

Therefore live catalog loading and a real Website Admin Leads row were **not verified**. No hosted inquiry was submitted. The installed app accurately shows a native load error and Retry on this host. Working V2 website endpoints and their matching Website Admin database are required before hosted acceptance. Do not redirect this candidate's writes to V1 to bypass the missing testing deployment.

## Build and unit checks

Toolchain: verified JBR `21.0.11`, Gradle wrapper `8.9`, compile/target SDK 35, Java/Kotlin bytecode target 17. No active build was running at initial inspection; the old Gradle daemon was idle. Existing source and Gallery Studio changes were preserved.

Command from `customer-android/` with the verified `JAVA_HOME`:

```powershell
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug --no-daemon --max-workers=2 --console=plain
```

Final combined run: **BUILD SUCCESSFUL in 3m 39s**. The final instrumentation source was then built with `:app:assembleDebugAndroidTest --no-daemon --max-workers=1 --console=plain`: **BUILD SUCCESSFUL in 48s**.

| Check | Result |
| --- | --- |
| SessionSafetyTest | Passed: 20 tests, zero failures/errors |
| CustomerCredentialRetryTest | Passed: 2 tests, zero failures/errors |
| WebsiteCatalogApiTest | Passed: 6 tests, zero failures/errors |
| WebsiteCatalogViewModelTest | Passed: 4 tests, zero failures/errors |
| Total unit tests | **32 passed** |
| Lint | **0 errors, 7 warnings** |
| Debug and instrumentation APKs | Passed |
| Deployment baseline, before and after | Passed: all 80 captured files match; no uncaptured SQL |

HTTP fixture checks cover property arrays, all apartment pages, property/unit ID collisions, required email, the website lead endpoint and payload, stable UUID/body on retry, invalid confirmations, incomplete inventory and absence of customer credentials. State checks cover duplicate taps, Back during submission, input validation, load retry, returning to an unconfirmed inquiry and restoration after the catalog title changes. A failing regression exposed changed-title retry payload drift; the final code retains the original submitted payload.

Raw JUnit XML: `app/build/test-results/testDebugUnitTest/`. Lint: `app/build/reports/lint-results-debug.txt`.

## Installed emulator checks

No physical phone was connected. Discovered and used `emulator-5554`, `sdk_gphone64_x86_64`, API 37, from the existing `Medium_Phone_API_37.0` AVD. Initial snapshot startup remained offline; a cold boot with no data wipe succeeded. Memory pressure during concurrent builds caused an emulator System UI nonresponse dialog; it recovered after Wait. Final tests ran after compilation, with no app fatal exception in the sampled log.

Installed both APKs with `adb install -r` (test APK also `-t`), preserving app data. Ran these classes directly through `AndroidJUnitRunner`:

| Suite | Result |
| --- | --- |
| WebsiteCatalogFlowTest | **3 passed**, 49.652 seconds |
| CustomerScreenCoverageTest | **2 passed**, 35.305 seconds; all 24 routes per language, 48 rendered fixture screens |

The new flow suite verifies the Explore shortcut targets the app activity, then exercises English and Dari catalog filtering/search, apartment details, inquiry validation, contact fields, an ambiguous first response, retry, receipt and Back. Its fictional HTTP fixture receives two attempts with one UUID and retains exactly one inquiry. This is not a MySQL or hosted Website Admin integration test.

Raw instrumentation output: `app/build/website-flow-instrumentation.txt` and `app/build/customer-screen-instrumentation.txt`. Receipt screenshots: `app/build/evidence/receipt-en.png` and `receipt-fa.png` (visually inspected). Existing route captures remain in the emulator app cache under `test-screens/`.

Also launched the real installed `com.attaieproperties.v2/.MainActivity` explicitly: cold start returned Status ok, TotalTime 2702 ms. Tapped Explore, then the website catalog shortcut. UI hierarchy and foreground activity confirmed **`.WebsiteCatalogActivity`** with the native load error/Retry on the configured 404 host. System Back returned to **`.MainActivity`**. This checks the actual activity/factory configuration separately from the fixture screen tests.

Stopped the task-started emulator after verification to free memory. Its app installation remains in the AVD; no uninstall or data clearing occurred.

## APK identity

- Output: `app/build/outputs/apk/debug/app-debug.apk`
- Size: **19,184,854 bytes**
- SHA-256: **E677DF79A12515C36E8F5F025304A2A906591E922E00F3D9708BAFDD85E50838**
- Installed emulator `base.apk` SHA-256 independently matched the local APK.
- Application ID: `com.attaieproperties.v2`; versionCode 1; versionName 0.1.0; min SDK 24; target SDK 35.
- `apksigner verify --print-certs`: passed, Android Debug certificate. Certificate SHA-256: `6844642a0635e86104fa25827d5823872f0faea516ecee2983f967fbdc8aee43`.
- Existing debug Gallery Studio launcher and assets remain preserved. Actual app checks explicitly used MainActivity.

## Files authored or changed in this task

- `MainActivity.kt`: replace external browser action; expose three existing UI helpers internally for reuse.
- `AndroidManifest.xml`: register the private native catalog activity.
- `CustomerTransport.kt`: add JSON-array response support while preserving the object response contract used by customer/Firebase requests.
- New `WebsiteCatalogApi.kt`, `WebsiteCatalogViewModel.kt`, `WebsiteCatalogActivity.kt`: website adapter, saved inquiry/navigation state, native UI.
- New `WebsiteCatalogApiTest.kt`, `WebsiteCatalogViewModelTest.kt`, `WebsiteCatalogFlowTest.kt`: HTTP, state and bilingual interaction coverage.
- `app/build.gradle.kts`: add JVM-test-only `org.json` dependency; preserve the existing debug asset change.
- `README.md`, `docs/website-catalog-plan.md`, this report: usage, implementation checklist and evidence.

Existing changes in `SessionSafetyTest.kt`, `CustomerScreenCoverageTest.kt`, MainActivity imports, the debug source set and Gallery Studio were not reverted. Sibling app/backend/deployment source was not modified. No commits, pushes, uploads or database operations occurred.

## Remaining uncertainty

Hosted V2 catalog and Website Admin inquiry acceptance remain blocked by the missing catalog endpoints. Physical-phone testing, minimum/target Android versions, TalkBack/large-font review and private release signing were not performed in this task. The lint warnings remain. Saved inquiry state supports Android's activity/process recreation while retained by the system; it is not a durable outbox after the user closes the task or clears app storage. See [Android's state-saving guidance](https://developer.android.com/develop/ui/compose/state-saving) for the distinction.
