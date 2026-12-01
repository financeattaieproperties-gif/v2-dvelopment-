# Website-first Android correction
- Run ID/date: 2026-12-01-website-first.
- Mode/scope: PROFESSIONAL / FEATURE.
- Owner: Attaie Properties; Android implementation and owner-profile update installation authorized. No website deployment or hosted data writes.
- Baseline: feature/customer-android-production-prep-20261128, HEAD 2eac752f584f05e6f79499b610a78763c689cb15 plus extensive existing user changes; preserve all changes.
- Environment: V2 Android root customer-android, Gradle 8.9, SDK35, Java17 bytecode with verified JBR21 local toolchain, Samsung SM-A137F. Official main-domain V2 target documented in docs/main-domain-verification-2026-12-01.md. No V1 backend operations.
- Goals: official website homepage immediately on app launch, all website pages/content/navigation, and the existing website customer portal for owner listings.
- Exclusions: rebuilding the website, a separate public-marketplace home, native customer forms as the default, website/backend/schema changes, publishing real records, production release/signing.
- Constraints: keep application ID com.attaieproperties.v2, name/icon, one launcher, main-profile-only installation. Preserve original 24 native route definitions and state/ViewModel contract internally.
- Candidate digest: pending implementation.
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
- Independent QA: pending candidate.

## Decisions
- Owner correction supersedes the prior native customer-marketplace launch experience.
- Owner explicitly selected the existing website customer portal over native listing forms.
- Website already links Customer account to /customer/. Owner listing entry /customer/listings/new redirects through login/account setup.
- Owner clarified to retain the current Android app while including every website feature. Public company site is embedded as the first screen; /customer opens a secure browser-backed in-app tab to preserve the existing Google popup authentication, customer uploads and blob downloads. No native-token/cookie bridge or new website language-query contract is introduced. Public HTML receipt Blob downloads use an origin-aware, top-frame-only bounded bridge to an Android Save document picker; it exposes no native file reads or arbitrary operations. Public page uploads use Android file picker, videos use custom-view fullscreen, external contact links go to their normal apps. Existing native24 routes remain in source/tests, not the default company homepage.

## Gates
- Scope: PASS for website-first product and portal choice; engine compatibility decision pending.
- Baseline: PASS84 saved files, 2026-11-30-api-recovery.
- Implementation/developer tests/QA/device acceptance: pending.
- Production deployment: N/A, not authorized.

## Handoff
- Changed files: this run record only so far.
- DEV_READY: pending.
- No global memory changes. No secrets, customer records or credentials stored.
