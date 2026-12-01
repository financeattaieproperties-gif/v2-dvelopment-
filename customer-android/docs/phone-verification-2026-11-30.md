# Customer Android phone verification

Verification date: 2026-11-30 America/Los_Angeles (JUnit timestamps are 2026-12-01 UTC).

## Candidate and preserved work

- Project: `C:/Users/RoheenAhmadi/OneDrive/Desktop/PROJECTS/ATTAIEWEBV2MAINDOMAIN/v2-dvelopment-/customer-android`.
- Application: `com.attaieproperties.v2`; explicitly launched activity: `com.attaieproperties.v2/.MainActivity`.
- Branch: `feature/customer-android-production-prep-20261128`; HEAD: `2eac752f584f05e6f79499b610a78763c689cb15` plus existing local changes.
- Preserved existing modification in `app/build.gradle.kts`: debug assets from `../../docs/previews/gallery-studio/photos`.
- Preserved untracked debug manifest and `GalleryStudioActivity.kt`. Debug APK includes two launchers; all real-app startup checks explicitly named MainActivity.
- No app source, build configuration, backend, credentials, database, or user data was changed by this verification. This report is the only authored file. No uninstall, data clearing, commit, push, or deployment occurred.

## Toolchain and build state

Android Studio MCP tools performed reads, shell commands and phone UI inspection. No prior managed shell session existed. Process inspection found one Gradle daemon; `gradlew --status` reported it IDLE, not an active build. Previous lost build completion was not recovered or relied on.

Verified `C:/Users/RoheenAhmadi/.jdks/jbr-21.0.11/bin/java.exe`, version JBR 21.0.11. Wrapper Gradle 8.9; compile/target SDK 35; Java/Kotlin bytecode target 17. Read current AGENTS, deployment compatibility guide, selected baseline README and customer-v1 contract.

Read-only `node ../scripts/check-deployment-baseline.mjs`: PASS, 80 saved files match baseline 2026-11-30; no uncaptured SQL inputs. Hosted state not checked.

## Executed checks

| Check | Result | Evidence |
|---|---|---|
| `:app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug --no-daemon --max-workers=2 --console=plain` | Passed | BUILD SUCCESSFUL in 59s; 80 tasks, 8 executed / 72 up-to-date. Unit test task initially reused output. |
| `:app:testDebugUnitTest --rerun :app:lintDebug --no-daemon --max-workers=2 --console=plain` | Passed | BUILD SUCCESSFUL in 23s. Explicit test rerun. |
| SessionSafetyTest | Passed | 20 tests, 0 skipped / failures / errors. Fresh XML timestamp 2026-12-01T05:34:41 UTC. |
| CustomerCredentialRetryTest | Passed | 2 tests, 0 skipped / failures / errors. Fresh XML timestamp 2026-12-01T05:34:40 UTC. |
| Lint | Passed with warnings | 0 errors, 7 warnings and an informational primitive-state suggestion. |
| App update installation | Passed | `adb -s <freshly discovered phone> install -r app/build/outputs/apk/debug/app-debug.apk`: Success. |
| Test APK update installation | Passed | `install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk`: Success. |
| CustomerScreenCoverageTest on phone | Passed | `am instrument -w -e class com.attaieproperties.v2.CustomerScreenCoverageTest com.attaieproperties.v2.test/androidx.test.runner.AndroidJUnitRunner`: OK (2 tests), 52.274s. |
| English route coverage | Passed with fixtures | 24 routes; each route state and expected visible text asserted, screenshot written to target cache. |
| Dari route coverage | Passed with fixtures | 24 routes; language/route state and expected text asserted, screenshot written to target cache. |

Lint warnings: synchronous SharedPreferences commit, four dependency-version notices, data-extraction configuration, and missing default application icon. No unrelated upgrade or visual change was made. These warnings do not prove release readiness.

## Physical device and real entry point

Fresh discovery identified Samsung SM-A137F, Android 14 / API 34, wireless ADB serial `adb-R58T70JAV1P-A3jLzu._adb-tls-connect._tcp`. ADB was initially empty and the phone appeared during local verification; no historical serial was reused.

Three explicit force-stop / MainActivity cold launches returned Status ok. Observed TotalTime: 3020 ms, 2327 ms, and 2513 ms. Screenshots and UI hierarchy showed the actual logo, transparent-dealings welcome heading, Explore Properties, Sign In and Create Account. Focus identified `com.attaieproperties.v2/.MainActivity`, not Gallery Studio or the separate starter app.

| Real-app check | Outcome |
|---|---|
| Welcome after cold start | Passed; content rendered and buttons responded. |
| Welcome to Sign In | Passed; email/password fields visible. |
| Empty login submission | Passed; valid-email and minimum-password messages shown. No real credentials submitted. |
| Welcome to Create Account | Passed; full name, email, phone, password/confirmation and consent controls visible. No account created. |
| System Back from registration | Passed; welcome visible again. |
| English to Dari | Passed; translated welcome and RTL alignment observed in screenshot/hierarchy. |
| Return toward English | English registration was subsequently visible, but intervening phone interaction prevents treating this as an isolated switch-back assertion. Both language rendering suites passed independently. |
| Final state | Full customer app installed; explicit MainActivity cold launch followed by screenshot/hierarchy showing Dari welcome in foreground. |

A system assistant overlay and intervening screen changes interrupted some early manual actions; those observations were rechecked where stated. They were not classified as app defects.

The IDE logcat helper did not return promptly, so a bounded ADB logcat read filtered to the current app PID was used. The sampled warning/error output contained device graphics/library/runtime messages and a disabled predictive-back-callback warning. No fatal AndroidRuntime crash appeared in that sample. This is not a full historical crash/ANR audit.

## White-screen finding

No persistent white screen, crash or startup hang was reproduced in the correct app. Correcting the installed target and explicitly launching MainActivity produced the real customer welcome screen. The separate `com.example.attaie_cusotmer` starter app was not modified, uninstalled, tested or presented as the customer candidate. The previous wrong-project diagnosis was user-provided context, not independently re-audited here.

## Artifact identity

- APK: `app/build/outputs/apk/debug/app-debug.apk`
- Size: 19,135,666 bytes.
- SHA-256: `80F501E1BCCDC7BC2A0A2062F1BC910BCE958EEA86F86B6E7FE3487D4C3C26F8`.
- Installed `/data/app/.../base.apk` SHA-256 was independently read on the phone and exactly matches the local APK hash above.
- Application ID: `com.attaieproperties.v2`; versionCode 1 / versionName 0.1.0; debug variant.
- Instrumentation APK: `app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk` (`com.attaieproperties.v2.test`).
- MainActivity source SHA-256 at final inspection: `042CC4AF6ACC1C30D0CD9BC58F07396881654602B455D4AC594D1D9197DF36A6`.
- Existing app/build.gradle.kts SHA-256: `AC143361B278C9F4A65EC81B628F829A71C153AA8F5A78BC3EACBF013F9E4C74`.

Raw command results remain in this Android Studio conversation shell logs: shell-2 (toolchain/baseline), shell-3 (combined build), shell-4 (fresh unit run), shell-5 (device/app install), shell-9 / shell-13 / shell-17 (cold launches), shell-11 (test APK install), shell-12 (instrumentation), shell-19 (final Git/source identity/package path).

## Limits and remaining work

Authenticated Firebase/V2 backend login, email verification/recovery, actual registration, cross-account authorization, real listing/media/agency/inquiry mutations, notification persistence, release signing/distribution, API 24/35 devices, accessibility audit and other physical models were not tested. Fixture rendering is not authenticated integration or production readiness. No real customer-data mutations or V1 operations were performed. No source repair was necessary for the verified startup/route scenarios.
