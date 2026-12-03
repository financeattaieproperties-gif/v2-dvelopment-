# Website-first Android correction
- Run ID/date: 2026-12-01-website-first.
- Mode/scope: PROFESSIONAL / FEATURE.
- Owner: Attaie Properties; Android implementation and owner-profile update installation authorized. No website deployment or hosted data writes.
- Starting baseline: feature/customer-android-production-prep-20261128, HEAD 2eac752f584f05e6f79499b610a78763c689cb15 plus extensive existing user changes. Final observed HEAD advanced externally to 089c78707d084bad02e7ab9acf1aa03f384bd29b on the same branch; preserved. This agent did not commit, merge or push. Candidate identity is the APK digest below.
- Environment: V2 Android root customer-android, Gradle 8.9, SDK35, Java17 bytecode with verified JBR21 local toolchain, Samsung SM-A137F. Official main-domain V2 target documented in docs/main-domain-verification-2026-12-01.md. No V1 backend operations.
- Goals: official website homepage immediately on app launch, all website pages/content/navigation, and the existing website customer portal for owner listings.
- Exclusions: rebuilding the website, a separate public-marketplace home, native customer forms as the default, website/backend/schema changes, publishing real records, production release/signing.
- Constraints: keep application ID com.attaieproperties.v2, name/icon, one launcher, main-profile-only installation. Preserve original 24 native route definitions and state/ViewModel contract internally.
- Candidate APK: app/build/outputs/apk/debug/app-debug.apk, 24,732,068 bytes, SHA-256 0ACCE915CFA5D41515395CCEC8B7499DBD7798D97053DA310AA33905C06DAF0B.
- Risks: Google popup authentication, browser/WebView restrictions, uploads and blob downloads, external schemes, session/state continuity, website availability, domain verification.

## Acceptance criteria
| ID | Criterion |
|---|---|
| WF-01 | Launcher opens official Attaie website root directly; no native marketplace welcome |
| WF-02 | Website navigation and English/Dari content stay intact |
| WF-03 | Customer account and add-listing path use existing website portal and server authorization |
| WF-04 | Back, external contact links, uploads/downloads and offline behavior have explicit behavior and verification limits |
| WF-05 | One owner-profile app icon; no Gallery launcher or Dual App installation |
| WF-06 | Build/relevant regression tests and independent QA cover exact candidate; no fixtures in shipped behavior |

## Capability/delegation log
- Studio MCP: live buffer reads/edits, Gradle commands, ADB inspection and device UI.
- fullstack-development skill: professional lifecycle and separate QA gates.
- website_flow explorer: actual website/customer routes, authentication and upload requirements, read-only parent source. Completed with evidence.
- Android Knowledge Base: WebView security/state and Trusted Web Activity guidance.
- Web research endpoint could not fetch website; local HTTPS HEAD checks returned200 for root and /customer/. No hosted writes.
- website_policy worker: policy/unit tests and seven fixture WebsiteHostTest cases, non-overlapping files. website_qa independent context: source gate PASS after receipt lifecycle/picker failure and workspace routing corrections. Fresh website_final_review independently passed production source and final HTTPS fixture harness; fixture_diagnosis independently reviewed the setup/history failures and repair.

## Decisions
- Owner correction supersedes the prior native customer-marketplace launch experience.
- Owner explicitly selected the existing website customer portal over native listing forms.
- Website already links Customer account to /customer/. Owner listing entry /customer/listings/new redirects through login/account setup.
- Owner clarified to retain the current Android app while including every website feature. Public company site is embedded as the first screen; /customer opens a secure browser-backed in-app tab to preserve the existing Google popup authentication, customer uploads and blob downloads. No native-token/cookie bridge or new website language-query contract is introduced. Public HTML receipt Blob downloads use an origin-aware, top-frame-only bounded bridge to an Android Save document picker; it exposes no native file reads or arbitrary operations. Public page uploads use Android file picker, videos use custom-view fullscreen, external contact links go to their normal apps. Existing native24 routes remain in source/tests, not the default company homepage.

## Gates
- Scope: PASS. Owner retained current Android app and requested full website content/features, with website customer portal.
- Baseline: PASS84 saved files, 2026-11-30-api-recovery.
- Developer build PASS: final shell64 combined unit+debugAPK+testAPK+lint build succeeded5m8s, 80 tasks (22 executed,58 up-to-date). Unit45 passed,0failed,0ignored. Lint0errors11warnings. Source QA PASS (no openP1/P2). Initial device gate was blocked by disconnection. Headless API37 emulator startup timed out after300s and remained offline. On resume, phone was freshly rediscovered as Samsung SM-A137F transport24; exact candidate hash matched and all relevant source timestamps predated the APK. Owner-profile update installation succeeded (shell73); app data was retained. Initial suite shell76 failed4/15 during synthetic-page JavaScript setup. Test-only repairs wait for the exact fixture document, use a real tap for history, and serve fictional HTML as intercepted HTTPS responses while delegating all production navigation/security callbacks. loadDataWithBaseURL had native data: history despite JavaScript /workspace. Isolated Back and workspace regressions passed. Final suite shell101: OK (15 tests),94.001s, no failed or ignored status codes; all7 website host cases plus5 native screen/motion and3 native catalog cases passed. Both24-route English/Dari fixture captures passed. Final test APK build shell98 succeeded25s; test source timestamp predates it. Production APK digest remained unchanged.
- Real-site read-only smoke PASS: official homepage after cold start, live property browsing and Android Back, mobile menu, public English/Dari/RTL, My account opens Chrome Custom Tab, guest portal home, sign-in, registration and portal Dari/RTL. No credentials entered or forms submitted. Cold native activity launch1957ms is not a complete website load measurement. No white screen, crash or startup hang observed in this candidate.
- Package verification PASS before disconnection: only com.attaieproperties.v2/.MainActivity resolves as owner-profile launcher; no matching package in Samsung profile95. Temporary test package uninstall succeeded (shell103); main app retained. Last device action closed the menu to leave the English company homepage open. Subsequent ADB devices and mDNS discovery returned no connected device; final refresh of the screen is BLOCKED by disconnection.
- Production deployment: N/A, not authorized. Authenticated workflows/release acceptance remain unverified.

## Handoff
- Changed files: MainActivity.kt entrypoint, AttaieWebsiteActivity.kt, WebsiteNavigationPolicy.kt + unit tests, WebsiteReceiptDownloads.kt, WebsiteHostTest.kt, website_ids.xml, app/build.gradle.kts, main AndroidManifest.xml, README.md, this run record.
- Development candidate: build, unit, lint, independent source review, fixture regressions and read-only device smoke verified. No remaining final test failures. Release readiness BLOCKED pending authenticated V2 UAT, actual selected upload/download bytes, process-recreation recovery, offline/error acceptance, API24–25/other devices and release signing. Seven website host tests require API26+. Full evidence and handoff: docs/website-first-verification-2026-12-01.md. Final screen recheck requires reconnecting the phone.
- No global memory changes. No secrets, customer records or credentials stored.
