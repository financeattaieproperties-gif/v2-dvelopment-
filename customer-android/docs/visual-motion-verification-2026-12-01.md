# Customer Android visual and motion pass

Date: 2026-12-01. Project: customer-android. Application ID: com.attaieproperties.v2.
Branch: feature/customer-android-production-prep-20261128.
This report covers this presentation pass, not the complete application release.

## Direction and scope

- Product: bilingual property discovery and customer account workflows for Attaie Properties.
- Character: calm, clear, trustworthy.
- World: homes, property details, and clear transaction steps.
- Moments: retain the official logo and listing photography supplied by the catalog.
- Signature: existing blue/green identity, with navigation motion following reading direction.

Preserved all 24 routes, ViewModel and authentication ownership, customer and website catalog adapters, current launcher artwork/name, debug Gallery Studio and pre-existing user changes. No backend, schema, website source, secrets, hosted records, signing configuration or default API configuration changed.

## Audit and changes

The previous route host used only a short crossfade. Shared actions had no press transform, loading actions replaced their labels with a spinner, filter changes were abrupt, form text bypassed the theme's line-height, and heading/label tracking also applied to joined Dari text.

- MainActivity.kt: 260 ms forward/back fade and 24 dp horizontal travel, mirrored in Dari; neutral fades between top-level tabs and root replacements. Route content remains keyed by route, so typing/loading/language updates do not restart page motion.
- CustomerMotion.kt: presentation-only history classification and shared 100 ms press feedback using the same interaction source as Material buttons. Compose retains system animator-duration scaling.
- Shared actions: accessible blue/white primary color, 52 dp minimum height, subtle press feedback, visible action label while loading, disabled submission, contrasting spinner in both themes.
- Filter pills: 180 ms color changes, press feedback, and 48 dp touch height.
- Typography and forms: zero shared tracking, Dari-safe welcome tracking, 14 sp body-medium with 22 sp line height, themed 15 sp input text, larger validation text, and localized Back accessibility label.
- CustomerMotionTest.kt: history push/pop, root-tab replacement including Home/Search, and mirrored RTL signs.
- CustomerScreenCoverageTest.kt: retains two complete route capture tests and adds English/Dari guest navigation plus loading-label/disabled-state regression checks. All repositories and records in this test are fictional.

Polish principles informed by Unslop by Damir Sokolovsky (@heydamir), CC BY 4.0. Applied within the existing native Compose layout; no web UI was introduced.

## Final local candidate

Command:

```powershell
$env:JAVA_HOME='C:/Users/RoheenAhmadi/.jdks/jbr-21.0.11'
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug '-PATTAIE_CUSTOMER_API_BASE_URL=https://attaieproperties.com/customer-api/v1' --no-daemon --max-workers=2 --console=plain
```

Final build: SUCCESS in 3m 23s, 80 tasks (20 executed, 60 up-to-date).
Unit tests: 35, zero failures, zero ignored.
Lint: zero errors, six existing warnings. Existing compiler warnings concern Send/HelpOutline icon deprecations.

APK: app/build/outputs/apk/debug/app-debug.apk
Size: 20,057,611 bytes.
SHA-256: 8D93991FE47F1030BDAAF142A77612ED9C005F37F864701A7B8ACFC2162C49FA.
API override: https://attaieproperties.com/customer-api/v1, following the previously owner-confirmed V2 target recorded in main-domain-verification-2026-12-01.md. Source defaults remain unchanged. This pass performs no hosted writes.

Independent source review found two P2 issues (Home/Search tab direction and loading-spinner contrast); both were corrected and re-reviewed. Final scoped source verdict: no remaining P1/P2 blocker. This is source review, not a performance or backend verdict.

## Device acceptance

Verified on the freshly discovered Samsung SM-A137F wireless connection. Both APKs installed successfully with adb install -r (test APK also -t); no uninstall or app-data clear was used.

Instrumentation: OK (8 tests), 78.623 seconds:
- CustomerScreenCoverageTest: 5 tests passed, including all 24 routes in English and all 24 in Dari, forward/back guest flows in both languages, and loading-label/disabled state.
- WebsiteCatalogFlowTest: 3 tests passed, covering English/Dari catalog/detail/inquiry retry fixtures and explicit native catalog activity launch. These requests are intercepted in-process; no hosted inquiry is submitted.

Explicit real entry-point cold start: com.attaieproperties.v2/.MainActivity, Status ok, COLD, TotalTime 2315 ms. Screenshot and hierarchy showed the real customer welcome with logo, Explore Properties, Sign In and Create Account. Tapping Sign In opened the real customer form. No white screen or crash was observed in these checks. Animator duration scale was 1.0; device settings were not changed.

An initial manual Back check was interrupted by a foreground switch to debug GalleryStudioActivity and an ADB disconnect. After fresh device rediscovery (new wireless transport 23), repeated a force-stop/cold launch of explicit MainActivity (Status ok, COLD, TotalTime 2315 ms), tapped Sign In, verified the login hierarchy, sent system KEYCODE_BACK, and verified the real welcome hierarchy and MainActivity focus. The screen switch did not recur. Final manual Back check passed, and the full customer app was left installed and open on welcome. No uninstall, app-data clear, call control or accessibility-setting change was performed.

The bounded warning/error log sample for the current app PID contained graphics/vendor-library, debug Compose lock-verification, and disabled OnBackInvokedCallback messages. It contained no FATAL EXCEPTION or app crash stack. The app remained responsive; this sample does not establish sustained performance.

After testing, the deployment baseline still passed for 84 saved files. Scoped git diff --check passed (Git issued only a CRLF normalization notice). Metadata showed all four changed Kotlin source/test files predated the tested APK.

## Remaining limits

- Fixture rendering and navigation tests do not establish authenticated hosted sign-in, verification, uploads, agency review, publishing, or real inquiry delivery.
- Large-font, TalkBack, rotation/process recreation, tablet/foldable layouts and device animation-disabled settings require separate acceptance.
- No frame-time benchmark or sustained performance profile was recorded.
- These route transitions run after Back commits; gesture-progress predictive-back animation is not implemented in this pass.
- WebsiteCatalogActivity and debug Gallery Studio keep their existing screen-specific presentation; this change targets the original 24-route customer host and shared actions.
- This is a debug APK. Production signing and complete hosted UAT remain required before release.

## Subsequent launcher cleanup requested by owner

The four observed Attaie icons were two launchers (MainActivity and GalleryStudioActivity) installed in both Owner profile 0 and Samsung DUAL_APP profile 95. The test package had no launcher icons.

Removed only the cloned customer installation from profile 95 and the temporary com.attaieproperties.v2.test package. Preserved the Owner profile customer installation and data; its data-directory inode remained 1294661 before and after cleanup/update. Other apps and the Dual App profile itself were untouched.

Disabled GalleryStudioActivity and removed its launcher intent in app/src/debug/AndroidManifest.xml. Updated README.md to install customer and test APKs explicitly with --user 0, using a freshly discovered device. This prevents unrestricted installs from recreating profile duplicates.

Rebuilt assembleDebug + lintDebug with the same main-domain override: SUCCESS in 4m 13s; zero lint errors, six warnings. Kotlin implementation was unchanged and compileDebugKotlin was up-to-date. The 35 unit tests and eight instrumentation tests above belong to the preceding motion candidate; they were not rerun for this manifest-only cleanup.

Installed the new APK with install --user 0 -r. Owner profile now resolves exactly one launcher: com.attaieproperties.v2/.MainActivity. Profile 95 resolves none and reports installed=false. The test package is absent. App drawer hierarchy visibly contains exactly one Attaie Properties icon and no Gallery Studio icons. Tapping that icon opened the full welcome screen in MainActivity; left it open.

The current app/build/outputs/apk/debug/app-debug.apk supersedes the earlier APK hash above. Current SHA-256: A3BA389CBA183D4BCD932DBA03C8BF058A9FB19827DE4A6581C5A3AECCBA1DBE.
Deployment baseline: PASS 84 files. Scoped whitespace check passed. No backend, credentials or customer records changed.
