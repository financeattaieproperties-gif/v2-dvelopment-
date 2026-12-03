# Website-based Android polish design

Status: Scope and design approved in conversation: polish the current website-based Android experience.

## Intent and approach
Improve the Android shell visible during loading and failures while keeping the official website as the launch experience. Use the existing logo, blue/green brand accents, white surfaces, and native Android controls. The native marketplace mockup is not the launcher redesign for this pass; changing website pages is outside this app-only scope.

## Design
- Initial loading: static official logo and localized status, with real progress rather than an artificial delay. Preserve an already displayed page during ordinary navigation.
- Recovery: centered, scrollable branded content with a clear heading, helpful message, primary Retry button and secondary Open website action. Bound content width on tablets and support large fonts/landscape.
- Motion: brief opacity changes for shell layers and progress; no logo entrance animation, looping decoration, or minimum splash duration. Respect disabled system animations.
- Language: English default and Dari Android resource translations; recovery controls follow device locale. The website retains its own language preference.
- Accessibility: 48dp minimum button height, readable contrast, native control roles, polite error/status announcements, system/keyboard/cutout insets.
- Lifecycle: a late progress/finished callback must not dismiss a failure. Retry explicitly starts a new loading attempt; loading remains distinguishable from usable page content.

## Boundaries and validation
Keep all 24 retained native routes, ViewModel contracts, navigation policy, portal Custom Tabs, receipt/download bridge, uploads, TLS rejection, and website content intact. No dependency, backend, schema, or deployment changes. Unit-test the loading/retry/error lifecycle, build the app and instrumentation APK, run lint, and obtain a fresh source review. Device and screenshot checks require a connected target and remain unverified if none is available.
