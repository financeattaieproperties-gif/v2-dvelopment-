# Native Customer Android design

Date: 2026-12-02
Status: Approved for native implementation; owner accepted the implementation plan and selected subagent-driven execution on 2026-12-02.
Scope: customer-android/ only.

## Intent and owner decisions

Replace the browser-hosted app experience with native Kotlin/Jetpack Compose screens. Improve the complete customer experience rather than merely changing the launcher.

The owner selected **company catalog plus customer account**: native company properties, projects and apartments, alongside the existing customer marketplace and account workflows. Frontend Design and Apple Design guide visual clarity and restraint. Android components, gestures, lifecycle and accessibility remain the platform authority.

## Verified starting point

- MainActivity currently extends AttaieWebsiteActivity. The launcher therefore opens a WebView; authenticated portal routes use Custom Tabs.
- MainActivity.kt retains all 24 customer Compose routes, the AttaieAppState contract, AttaieAppViewModel, protected-route checks and mutation/session safeguards.
- WebsiteCatalogActivity already provides native company property/apartment browsing, details, gallery and receipt-confirmed inquiries. It does not yet provide a complete project overview flow.
- CustomerApiRepository implements native email/password registration, login, email verification, password reset, profile/preferences, listing uploads, saved customer listings, agency applications, inquiries and notifications.
- WebsiteCatalogApi and the customer API use different record identifiers and inquiry contracts. They must remain distinct.
- Public project list/detail endpoints exist in parent source. Consume those APIs without editing backend source.
- Git checkout was clean on feature/customer-android-production-prep-20261128 when inspected.
- The deployment baseline check passed for 107 saved files against deployment/baselines/2026-12-02-project-controls. This is source evidence, not hosted verification.

## Approaches

1. **Extend the retained native app (selected engineering approach).** Restore its Compose launcher, enhance shared controls and all 24 routes, and integrate the native company catalog through a separate state holder. This preserves existing behavior and safeguards while making the app native.
2. **Rewrite navigation, models and screens together.** This provides more freedom but adds unnecessary authentication, draft and catalog migration risk. Defer major framework replacement unless implementation reveals a concrete blocker.
3. **Restyle the existing browser shell.** Does not satisfy the owner's request.

## Experience and navigation

Use the existing five top-level destinations: Home, Search, Saved, Dashboard and Profile. Projects are a prominent Home and company-catalog destination, with their own native list/detail screens. Add property remains accessible from Dashboard/My Properties; notifications remain accessible from Home.

Home and Search expose an explicit source selector: **Attaie catalog** and **Community listings**. Default to Attaie catalog for company inventory. Community listings retain the existing customer API, filtering, detail, save and owner-contact behavior. Switching sources resets incompatible filters without changing the other source's records.

Public browsing must not require sign-in. Opening a protected account action routes through native sign-in, verification and account setup as required. Do not repeatedly show welcome/onboarding when returning to a running session.

Compact Home sketch:

    Attaie logo                       Language  Notifications
    Find your next property
    [ Search location or property                    ]
    [ Attaie catalog ] [ Community listings ]
    [ Buy ] [ Rent ]                       Filters
    Projects                              View all
    [ Project photograph + name + location ]
    Properties
    [ Photograph ]
    Price
    Property title
    Location             Beds / Baths / Area
    ------------------------------------------------
    Home      Search      Saved      Dashboard      Profile

Detail sketch:

    Back                                      Photo count
    [ Native swipeable image gallery                    ]
    Property title
    Price and availability
    Location
    Beds                 Baths                Area
    Description / verified fields / project units
    -----------------------------------------------------
    [ Inquire with Attaie / Contact owner                ]

Use the action and data source appropriate to the record. Never send a company-property ID to the customer listing API or imply that company listings support customer favorites when the API does not.

## Visual foundations

The palette uses existing official logo colors, semantic roles and checked text contrast:

| Role | Light value | Purpose |
| --- | --- | --- |
| Primary | #0072BC | Primary actions, selected navigation and focus |
| Positive accent | #14A850 | Positive status and limited accents, paired with text/icons |
| Muted brand | #818285 | Decorative icons; use darker semantic text for readable metadata |
| Canvas | #F8FAFC | Main background |
| Surface | #FFFFFF | Forms, sheets and content surfaces |
| Ink | #1E293B | Main text |

Keep dark mode through corresponding semantic surface/ink roles, with adjusted readable primary and positive tones. Do not hard-code light surfaces into dark screens.

Use Android system sans-serif with suitable Dari fallback, scaled in sp. Establish a clear hierarchy: large page title, property price/title, section heading, body and metadata. Body starts around 16sp; dense metadata remains legible. Preserve user font scaling and RTL. Do not bundle San Francisco or SF Symbols.

Use an 8dp spacing rhythm, 20–24dp screen gutters, 12–20dp corner radii selected by component role, fine dividers and minimal elevation. Let actual API property/project photos carry the visual identity. Missing images show a neutral meaningful placeholder, not fabricated property imagery.

One prominent action per screen. Group related form fields, use clear field labels and inline validation, and keep long forms scrollable above the keyboard. Loading actions retain their label and prevent duplicates.

## Screen coverage

| Screens | Native enhancement |
| --- | --- |
| 01 Welcome | Bright branded entry, concise introduction, clear browsing and account choices |
| 02–05 Account access | Native sign-in, registration, verification and account type; consistent labels, password controls and validation |
| 06–09 Browse/search | Company/community selector, company properties/projects, native search, source-specific filters, honest loading/empty/error states |
| 10 Property detail | Photo gallery, clear price/location/specification hierarchy and source-specific inquiry |
| 11 Saved | Retain server-backed customer favorites with clear source labeling |
| 12–15 Owner workspace | Clear listing summaries/status, native add/edit/photos and review feedback |
| 16–20 Agency | Guided registration, contacts, document upload, status and correction/resubmission |
| 21–22 Inquiries | Readable conversation list/detail, native composing and confirmed delivery states |
| 23 Notifications | Read/unread hierarchy, timestamps and authorization-checked target navigation |
| 24 Profile/settings | Editable profile, language, preferences and sign-out in coherent groups |
| Additional company screens | Native project list, project detail, unit list/detail and company inquiry confirmation |

Keep all 24 AttaieRoute values and the existing state/ViewModel contract. Additional company navigation uses separate company models/state rather than adding routes to the legacy 24-route enum. Maintain route-to-test synchronization.

## Architecture and state

- Restore MainActivity as a native ComponentActivity with lifecycle-owned ViewModels, configured repository injection, official logo and Compose root.
- Keep business mutations and authorization in the existing repositories/ViewModels. Extract UI files where useful without replacing their contract.
- Integrate company catalog state into the native shell. Extend its API adapter for projects and units using existing public endpoints.
- Keep receipt identity, retry payload locking and duplicate-prevention behavior for company inquiries.
- Preserve navigation, filters, selections and scroll across rotation. Retain in-progress non-sensitive form state without persisting credentials or private document bytes into saved-state bundles.
- Remove browser-specific configChanges from the native launcher. Use normal Activity recreation and lifecycle state ownership.
- No WebView or Custom Tabs for app-owned catalog/account screens. External phone, email, maps and WhatsApp actions may use their Android handlers. Email verification links still arrive through the user's email app.
- Browser-host regression coverage must be explicitly retired or isolated to a non-launcher legacy host if source remains. Replace its production-entry assertions with native launcher tests.

## Responsive behavior, accessibility and motion

Phone portrait is the first target, followed by narrow windows, landscape and tablets. Use width-aware content limits and multi-column property grids where space allows. Preserve the navigation/state contract rather than migrating the whole app to Navigation 3 solely for a visual refresh.

Use at least 48dp interactive hit targets, readable labels, meaningful image descriptions and screen-reader status messages. Check large font sizes and Dari on narrow screens. Status must not rely on color alone. Respect system insets and keyboard visibility.

Keep transitions brief and connected to navigation or an action. Existing forward/back motion must mirror correctly in RTL, preserve state and honor disabled/reduced animation settings. No decorative logo entrance or perpetual animation.

## API configuration and external boundaries

Owner clarification (2026-12-02): keep the current backend and fetch app data from https://attaieproperties.com. The native conversion changes the Android client, not the backend, database, authentication project or business rules.

- Company properties, projects, apartments, images and company inquiries use the existing main-domain API and media routes under https://attaieproperties.com/.
- Customer account, customer-owned listings, uploads, saved listings, inquiries and notifications use the existing customer API contract at https://attaieproperties.com/customer-api/v1. Preserve the existing Firebase identity project and verification flow; do not create a separate authentication system.
- The current CUSTOMER_API_BASE_URL default still points to https://website.attaieproperties.com/customer-api/v1. Change the Android production default and any stale origin fallback to the owner-selected main domain during implementation. Keep production company and customer origins aligned; no silent fallback to the old subdomain or synthetic data.
- Explicit test/build overrides may support isolated tests, but they must not silently change the delivered app's owner-selected data source.
- Preserve existing records, identifiers, endpoint paths, request/response contracts, permissions and receipt behavior. Company and customer records remain separate API namespaces within the same current backend.
- Verify main-domain endpoint responses before claiming hosted integration works. If the existing backend lacks a needed capability, report it and adapt the native UI to supported behavior; do not change or replace the backend as part of this work.

Before any authenticated hosted test, verify the exact V2 target and use disposable owner-approved accounts/records. Build/install authority does not authorize backend deployment, database changes or real inquiry submission.

No sibling application, website, PHP, schema, deployment baseline or hosted record changes belong to this implementation.

## Scope limits

This scope covers native company catalog and customer workflows. Staff workspaces, careers submissions and a page-for-page recreation of unrelated website sections are outside this change.

Native account access currently supports email/password and email-link verification. Google sign-in is not part of the retained native adapter; do not present a nonfunctional Google button. Any added identity provider requires explicit implementation and separate validation.

Map browsing must use actual location data and an implemented native map; do not add a map control that displays an imitation.

## Validation and acceptance

1. Build unit tests, debug APK, instrumentation APK and lint for the final candidate.
2. Test native launcher and navigation with intercepted/fake test repositories; assert no browser-host view or automatic browser intent on app launch.
3. Keep and run all 24-route English/Dari coverage, guest navigation, session-safety, credential retry and mutation regression tests.
4. Add company project/property/unit parsing and navigation tests, source separation checks, inquiry receipt/retry regression coverage and recreation checks.
5. Inspect representative Home, search, project/detail, account, listing form and inquiry screens on a real device/emulator in English and Dari, including dark mode, large text and keyboard-visible forms.
6. Record source/build/fixture/device/hosted verification separately. A passing fixture is not proof of authenticated backend acceptance.
7. Report any unsupported server behavior or blocked hosted acceptance rather than simulating successful saves, uploads or authentication.

## Next step

After owner approval of this design, write the implementation plan, implement the native conversion, and verify the final app candidate. No product code has been changed for this proposal.
