# Website shell polish source review

## Candidate and scope
Independent read-only reviewer: website_shell_review. Reviewed the initial uncommitted AttaieWebsiteActivity, WebsiteShellView, WebsiteLoadState, English/Dari resources and lifecycle tests against the app-only design and plan. No website/backend/database/deployment operations. Website-first launch and all 24 retained native routes remain the scope boundary.

## Findings and implementation response

| Finding | Severity | Response |
| --- | --- | --- |
| Restored page could retain an empty expected loading URL | Important | Initialize the expected URL before restoring, then update it from the validated restored history item. |
| Network finish can precede a drawable frame | Important | Use visible commit and a guarded WebView visual-state callback with navigation revision and current-view checks. |
| Stalled initial loading lacked a browser escape | Important | Add the localized Open website action directly to initial loading. |
| Generic error after TLS cancellation replaced the security message | Important | Preserve SECURITY_ERROR until a new attempt. New regression reproduced as 1 failure among 9 focused tests before the fix. |
| Hidden page could retain hardware-keyboard focus | Important | Hide covered content, block descendant focus and clear old focus; direct keyboard focus to the visible action on phase transitions. |
| Automatic dark-mode bar icons could disappear on light shell insets | Important | Use explicit light shell system-bar styles and an older-Android navigation fallback; switch to dark styling during fullscreen media. |
| Overlay ScrollView exposed an unlabeled click action | Minor | Remove its clickable flag; covered web content is now invisible and cannot receive the underlying touch. |

The implementer applied these corrections in one review-fix pass. This is not a second independent-review verdict.

## Visual finding after review
An actual Android Studio render showed clipped English text: the capped LinearLayout measured with AT_MOST, shrank around its fixed-width logo, then forced children narrower without recomputing their heights. Use the bounded available width with EXACTLY instead. This visual red case is separate from unit tests. Re-render the corrected English recovery, loading and large-text Dari landscape previews before declaring visual coverage.

## Review limits
The reviewer declined physical-device clipping, actual TalkBack announcements, effective theme button tint, system-bar appearance by Android version, builds, authenticated hosted workflows and release readiness. The implementer must report those separately.

## Intentional minor
Android lint reports ViewConstructor because WebsiteShellView requires explicit Retry/browser callbacks. The app constructs it programmatically, including in AndroidView previews; it is not an XML-inflated view. Keep this documented warning rather than add a no-op recovery constructor or suppress unrelated warnings.

## Validation
Final compilation, unit counts, lint counts, render results and APK identity are recorded in docs/website-shell-polish-verification-2026-12-01.md after the final run.

## Final local results
54 unit tests passed; debug and instrumentation APKs built; lint 0 errors/10 warnings. Corrected English loading/recovery previews render fully after an IDE build refresh. Dari 1.6x landscape renders with expected scrolling overflow; no device scroll, TalkBack or system-bar acceptance was performed. See the final verification report for the exact APK digest and remaining limits.
