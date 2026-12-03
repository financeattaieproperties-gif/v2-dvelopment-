# Website-based Android polish — verification

## Delivered behavior
- Website remains the launcher. The existing native 24-route host remains untouched.
- App-owned first-load screen uses the official logo, real loading progress, localized status and an immediate Open website in browser action.
- Connection recovery has a bounded, scrollable branded panel, styled native Try again and browser controls, 48dp minimum action height, and keyboard/screen-reader separation from covered webpage content.
- Loading/recovery text uses English default and Dari Android resources. These follow the device locale; the hosted website retains its own language preference.
- Shell layers use short opacity changes and respect disabled system animations.
- Existing page content remains during ordinary navigation. Late progress/finish cannot dismiss failure; TLS-specific recovery survives a subsequent generic network error.
- Restored history initializes the expected loading URL. Finished loads use guarded visual-state callbacks rather than assume a drawable frame. System-bar style follows the light shell and fullscreen media.

## Files changed for this pass
- app/src/main/java/com/attaieproperties/v2/AttaieWebsiteActivity.kt
- app/src/main/java/com/attaieproperties/v2/WebsiteLoadState.kt (new)
- app/src/main/java/com/attaieproperties/v2/WebsiteShellView.kt (new)
- app/src/main/res/values/strings.xml (official app name marked non-translatable)
- app/src/main/res/values/website_strings.xml (new)
- app/src/main/res/values-fa/website_strings.xml (new)
- app/src/debug/java/com/attaieproperties/v2/WebsiteShellPreviews.kt (new; network-free previews)
- app/src/test/java/com/attaieproperties/v2/WebsiteLoadStateTest.kt (new; 9 lifecycle cases)
- docs/superpowers/specs/2026-12-01-website-shell-polish-design.md
- docs/superpowers/plans/2026-12-01-website-shell-polish.md
- .workflow/website-shell-polish-progress.md
- .workflow/website-shell-polish-review.md
- This verification report.

Existing user and concurrent edits in README, WebsiteHostTest, workflow setup and sibling clients were preserved. No commits, merge, push, website deployment, backend/schema change or real hosted record mutation was performed.

## Verification matrix
| Check | Result | Evidence / limits |
| --- | --- | --- |
| V2 deployment baseline before and after | Passed | 84 saved files match 2026-11-30-api-recovery; hosted state not checked. |
| New lifecycle red tests | Passed as red checks | Initial stub: 6 run, 5 expected assertion failures. TLS follow-up: 9 run, 1 expected TLS-message assertion failure. |
| Final full unit suite | Passed | 54 tests, 0 failures, 0 ignored; includes all 9 new lifecycle cases. |
| Debug APK | Passed | Final combined build shell-15, BUILD SUCCESSFUL in 2m32s; IDE assemble also finished successfully with JBR21. |
| Instrumentation APK compilation | Passed | assembleDebugAndroidTest succeeded. Instrumentation tests were not executed. |
| Android lint | Passed with warnings | 0 errors, 10 warnings. ViewConstructor is new and intentional for the programmatic callback-based view; other findings concern existing dependencies, backup rules, SharedPreferences and Compose state. |
| Independent source review | Changes requested, then corrected | Six important and one minor initial findings recorded in .workflow/website-shell-polish-review.md; implementer applied fixes and verified through build/unit checks and renders. No second independent-review verdict is claimed. |
| English recovery and loading previews | Passed | Actual Android Studio views rendered at 360dp x 740dp. First recovery render exposed clipped text; bounded EXACTLY measurement fixed it. After an IDE build refresh, text and both actions render fully. |
| Dari large-text landscape preview | Rendered | 640dp x 360dp, fontScale 1.6; text shapes and wraps. Content is taller than viewport and requires scrolling. Physical scrolling/reachability was not exercised. |
| Native system bars / TalkBack / reduced motion on a device | Not tested | Source supports these paths, but no running device was found on the final refresh. |
| Authenticated hosted workflows | Not tested | Account login, uploads, publishing, receipts and other server workflows were outside this polish verification. |
| Tracked scoped whitespace | Passed | git diff --check for changed tracked runtime files. |

## Candidate APK
Path: app/build/outputs/apk/debug/app-debug.apk
Bytes: 19,558,067
SHA-256: 75983E20C04D62A3435A523C89C0C78C68E5A3359FD6C1A13A1AA8F5B5BB8BC6

## Reproduce
Use JBR21 rather than the current Android Studio JBR25, which this Gradle/Kotlin setup rejected before compilation:

```powershell
$env:JAVA_HOME = 'C:/Users/RoheenAhmadi/.jdks/jbr-21.0.11'
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug --no-daemon --max-workers=2 --console=plain
```

Open WebsiteShellPreviews.kt for network-free loading, recovery and Dari landscape renders. After external Gradle builds, refresh the IDE build if the preview renderer retains old dependency classes.

## Remaining acceptance
Connect a phone or emulator and verify cold start, slow/offline loading, Retry and browser actions, rotation/restoration, fullscreen media, keyboard navigation, TalkBack, disabled animations and system-bar contrast. Keep owner-phone installation limited to profile 0. This is an implemented and built polish pass, not release-readiness certification.

## Rulings and minor
- Kept the current Android feature checkout and app-local execution records to preserve existing edits and stay within writable scope; no worktree/commit automation in parent Git metadata.
- Native shell language follows Android locale independently of the website preference; switching website language alone does not switch native recovery copy.
- Used scenario tests for lifecycle behavior and actual renders for visual layout, rather than styling-only unit tests.
- Kept the documented ViewConstructor warning because an XML/no-op constructor would omit the required recovery actions.
- Device-only behaviors and authenticated service acceptance remain explicit verification limits.

The separate Matt Pocock workflow configuration remains locally installed; its GitHub repository/label activation still needs completed GitHub authentication.
