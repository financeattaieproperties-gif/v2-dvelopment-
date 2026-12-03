# Website-first Android verification and handoff — 2026-12-01

## Candidate and scope

Project: `C:/Users/RoheenAhmadi/OneDrive/Desktop/PROJECTS/ATTAIEWEBV2MAINDOMAIN/v2-dvelopment-/customer-android`.

Application ID: `com.attaieproperties.v2`. Main launcher: `com.attaieproperties.v2/.MainActivity`. Name/icon remain Attaie Properties and the supplied official artwork. The launcher opens `https://attaieproperties.com/`, the owner-confirmed V2 website target documented in the main-domain verification report. Website/backend/database files were not changed or deployed during this correction. No hosted accounts, inquiries, applications or listings were created.

Branch: `feature/customer-android-production-prep-20261128`. Starting HEAD was `2eac752f584f05e6f79499b610a78763c689cb15`; final observed HEAD advanced externally to `089c78707d084bad02e7ab9acf1aa03f384bd29b`. Existing changes were preserved. No commit, merge or push was performed by this agent.

APK: `app/build/outputs/apk/debug/app-debug.apk`, 24,732,068 bytes.

SHA-256: `0ACCE915CFA5D41515395CCEC8B7499DBD7798D97053DA310AA33905C06DAF0B`.

The production APK stayed unchanged during the test-harness repairs. Its hash was checked again after device tests and during final handoff. The final test source predates the rebuilt instrumentation APK. This is a debug candidate, not a signed production release.

## Result matrix

| Area | Result | Evidence and limits |
|---|---|---|
| Gradle build/debug APK/instrumentation APK | Passed | Combined build shell64 succeeded in5m8s; Gradle8.9, SDK35, verified local JBR21.0.11, Java17 bytecode. Final test-only rebuild shell98 succeeded25s. |
| Unit tests | Passed | 45 tests,0 failures,0 ignored in the combined build. |
| Lint | Passed with warnings | 0 errors,11 warnings. Dependency/version and hardcoded bilingual native error-label warnings remain; this is not a warning-free build. |
| Independent source QA | Passed | Separate website_qa and fresh website_final_review contexts found no open P1/P2 production defect; final test harness separately reviewed. |
| Full phone instrumentation suite | Passed | Final shell101: `OK (15 tests)`,94.001s. All15 completion codes were success, with no ignored cases. |
| Website host regression | Passed with fixtures | 7 cases: official root/restricted settings, public Back history, customer portal dispatch, chooser cancellation/retry, HTML receipt save-picker dispatch, interrupted receipt retry, SPA workspace dispatch/return. |
| Preserved native routes | Passed with fixtures | All24 screens captured in English and Dari; guest forward/back motion and disabled loading action tested. Five screen/motion tests total. |
| Preserved native catalog | Passed with fixtures | Three cases covering English/Dari catalog/detail/inquiry retry/Back and explicit native customer entry. These are not hosted inquiry submissions. |
| Owner-profile update installation | Passed | Freshly discovered Samsung SM-A137F, Android14/API34, transport24 at test time. `install --user 0 -r` succeeded; no uninstall or data clear of the main app. |
| Correct company home/cold start | Passed on phone | MainActivity cold-start status OK; actual Attaie logo, company homepage and deployed content inspected in screenshot and hierarchy. Native activity launch1957ms is not a website load benchmark. No white screen/crash/hang observed. |
| Live property browse/Android Back | Passed read-only | Homepage Explore properties opened the deployed listing/filter page; system Back returned to the company homepage. |
| Public English/Dari | Passed on phone | Website menu language switch translated company text and mirrored layout; English restored afterwards. |
| Website customer account | Passed read-only | My account opened the official portal in Chrome Custom Tab; guest home, Profile-to-sign-in, registration, and Dari/RTL rendered. Closing the tab returned to the retained company page. |
| Customer listing entry | Fixture dispatch passed | `/customer/listings/new` stays in the existing browser-backed website workflow. Authenticated account setup, verification and listing publication were not exercised. |
| Launcher cleanup | Passed before disconnection | Package query returned only `.MainActivity`; profile95 package query was empty. Gallery remains disabled. Test package removal succeeded; main app retained. |
| Final screen refresh | Blocked | Last device action closed the menu to leave the English homepage open. A later ADB device list and mDNS discovery were empty, so the screen could not be refreshed after disconnection. |
| Deployment baseline | Passed locally |84 saved files match `2026-11-30-api-recovery`; hosted state was not checked. `git diff --check -- .` was clean. |

## Test failures investigated and repaired

The initial15-test run failed four website-host cases while their synthetic pages were loading. A strict JavaScript evaluation was queued across document replacement and timed out before the intended navigation action. Native document readiness now precedes the strict fixture-marker checks.

The Back fixture also originally created history with injected JavaScript rather than a user action. It now opens its About fixture with a real Espresso tap and retains the URL, fixture state, native Back and resumed-activity assertions.

A remaining workspace dispatch failure was isolated with test-only diagnostics: JavaScript reported `/workspace`, but native WebView still reported the homepage and a `data:` history entry. `loadDataWithBaseURL()` was therefore unsuitable for verifying native SPA history routing. The final fixture harness loads a unique official-origin HTTPS URL and intercepts only its main-frame GET, returning fictional UTF-8 HTML with `Cache-Control: no-store`. A thread-safe map preserves earlier fixture responses. All eight navigation/security callbacks overridden by production are delegated to the real client; the real Chrome client, settings, download listener and receipt bridge remain in place. No production origin exception, SSL bypass or fixture hook was added.

The isolated regressions passed, followed by the final complete15-test pass. Intermediate failures remain recorded; they are not counted as successful runs. The seven website-host cases require API26+ to retrieve the real WebViewClient; API24–25 were not covered. The inspected public website declares `/workspace` but currently has no public menu/footer link to it, so the synthetic SPA case does not establish a reachable authenticated workspace journey.

## Implementation and files

- `MainActivity.kt`: website-first entry point; original24 native routes and ViewModel/state contract retained in source and regressions.
- `AttaieWebsiteActivity.kt`: official public website host, trusted navigation, browser-backed customer/workspace workflows, Back, file chooser, fullscreen content, error UI and bounded browsing-state persistence.
- `WebsiteNavigationPolicy.kt` and its unit tests: trusted HTTPS origins, portal classification and external/unsafe URL handling.
- `WebsiteReceiptDownloads.kt`: exact-origin/top-frame bounded HTML receipt bridge, private temporary payload, Android Save document picker and cancellation/error handling.
- `website_ids.xml`, `app/build.gradle.kts`, main `AndroidManifest.xml`: host resources, URL configuration/dependencies and activity setup. Gallery debug launcher remains disabled.
- `WebsiteHostTest.kt`: final realistic HTTPS fixture harness and seven host regressions.
- `README.md`, website-first `run-record.md`, this report: usage, candidate evidence, test limits and handoff.

The final resumed work changed the test harness and documentation; the production APK did not need a further code repair. Existing logo, motion, transport, session-safety and catalog work was preserved.

## Repeat verification

Use the current freshly discovered phone connection, not a serial copied from this report. Keep the Owner profile installation and existing app data.

```powershell
$env:JAVA_HOME='C:/Users/RoheenAhmadi/.jdks/jbr-21.0.11'
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug '-PATTAIE_CUSTOMER_API_BASE_URL=https://attaieproperties.com/customer-api/v1' --no-daemon --max-workers=2 --console=plain
adb devices -l
adb -s <current-serial> install --user 0 -r app/build/outputs/apk/debug/app-debug.apk
adb -s <current-serial> install --user 0 -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb -s <current-serial> shell am instrument -w -r -e class 'com.attaieproperties.v2.WebsiteHostTest,com.attaieproperties.v2.CustomerScreenCoverageTest,com.attaieproperties.v2.WebsiteCatalogFlowTest' com.attaieproperties.v2.test/androidx.test.runner.AndroidJUnitRunner
adb -s <current-serial> uninstall com.attaieproperties.v2.test
adb -s <current-serial> shell am start -W --user 0 -n com.attaieproperties.v2/.MainActivity
```

Read the instrumentation summary and per-test status; ADB process exit0 alone does not prove JUnit success.

## Remaining release acceptance

Release readiness is not established by these results. Use disposable owner-approved identities and records on the confirmed V2 environment to verify email/Google sign-in, verification/reset, account roles, agency approval, listing quotas/payments if enabled, actual upload bytes, draft/submission/publication, and cross-account server authorization. Credentials must remain private.

Also untested: actual selected public download output bytes, receipt recovery across process recreation, offline/TLS-error UI on device, every website detail/map/media/contact action, careers/workspace submissions, unsaved forms across process death, API24–25 and other form factors, accessibility/performance budgets, and release signing/Play distribution. Receipt and file-picker fixtures cancelled external operations and do not prove real file delivery. No destructive data reset, live customer-data mutation or website deployment was performed.
