# Native Customer Android Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver an enhanced native Android company catalog and customer account experience using the existing backend at https://attaieproperties.com.

**Architecture:** Restore the Compose launcher and retain all 24 customer routes, existing AttaieAppState/AttaieAppViewModel behavior and repository contracts. Compose a separate company catalog state holder into the same native shell; retain separate company/customer identifiers and inquiry delivery contracts. Improve shared controls and each screen group incrementally without rewriting the backend or replacing navigation frameworks.

**Tech Stack:** Kotlin, existing Jetpack Compose/Material 3 BOM 2024.12.01, lifecycle 2.8.7, coroutines, OkHttp 4.12.0, Coil 2.7.0, existing Firebase REST authentication, JUnit and Compose instrumentation. Retain Gradle 8.9, compileSdk/targetSdk 35, minSdk 24 and JVM 17 bytecode unless a demonstrated blocker requires a separately reviewed dependency change.

**Spec:** [Native Customer Android design](../specs/2026-12-02-native-customer-design.md), including the owner's same-backend/main-domain clarification.

**Status:** Implementation in progress. The owner accepted this plan and explicitly selected subagent-driven execution on 2026-12-02. Mark implementation steps only when their actual work and required review/verification are complete. Candidate evidence and task progress live in .workflow/runs/2026-12-02-native-customer/progress.md.

## Global Constraints

- Work ONLY inside customer-android/. Do not modify website, sibling apps, PHP, database schema, deployment baselines or hosted records.
- Production company origin: https://attaieproperties.com/. Production customer API: https://attaieproperties.com/customer-api/v1.
- Keep the current backend, data, identifiers, permissions, Firebase identity project and request/response contracts. No replacement backend, database or authentication system.
- Preserve all 24 AttaieRoute values, screen numbers, existing state properties and existing ViewModel/repository entry points; optional backward-compatible parameters are permitted.
- Do not use WebView or Custom Tabs for app-owned catalog or customer account screens. External phone/email/maps/WhatsApp handlers and the user's email verification link remain legitimate external actions.
- Company property keys remain property:<positive integer>; company apartment keys remain unit:<positive integer>. Customer IDs remain opaque and separate.
- Keep all fixtures, synthetic records and credentials in test sources. Never fabricate production catalog results or mutation success.
- Keep the official drawable-nodpi/attaie_logo.png, package com.attaieproperties.v2, installed user data and a single launcher. Keep Gallery Studio disabled and unexported.
- Preserve English/Dari, RTL, dark mode, text scaling, native Back, keyboard/system insets, and at least 48dp interactive hit targets.
- Use #0072BC primary, #14A850 positive accents, #818285 decorative/muted brand, #F8FAFC canvas, #FFFFFF light surface and #1E293B ink. Apply semantic dark equivalents and measured readable text colors.
- Keep system typography with Dari fallback; body starts around 16sp. Do not bundle SF fonts/SF Symbols. Use 8dp spacing, 20–24dp gutters and 12–20dp radii by component role.
- No Google sign-in button without a working native implementation. Retained authentication is email/password with email-link verification.
- Do not add a map toggle without real location data and a native map implementation.
- Modern Web Guidance remains available if web code is later authorized; this implementation is native Compose and requires no HTML/CSS/browser-JavaScript work.
- Before feature execution, reread the current compatibility guide/baseline and run the read-only baseline check. The planning-session check passed for 107 files; recheck the execution candidate.
- Verify changes on a feature branch, preserving unrelated edits. Do not merge/push/deploy as part of this plan's preparation.

## Review Focus

1. Same numeric ID in company property, apartment and customer catalogs: preserve source and route each action to its correct API. Pin in Tasks 3, 4 and 8.
2. Response lost after inquiry submission: retain the exact request identity/payload across retries and recreation; never send a duplicate with a new identity. Pin in Tasks 5 and 12.
3. Delayed authenticated response after logout or another draft opens: never restore private state, overwrite the newer draft or navigate the newer session. Pin in Tasks 9–11; retain SessionSafetyTest.
4. Partial pagination, null fields, unavailable records and unsafe image URLs: never show incomplete data as complete, invent prices or send tokens to arbitrary origins. Pin in Tasks 1, 3 and 5.
5. Rotation, process recreation, Dari and 200% font scale during forms: retain safe user work, respect authorization and keep controls reachable; never save passwords/tokens/document bytes into Bundle state. Pin in Tasks 7, 10 and 12.

## Inspected source and execution prerequisites

All paths below are relative to customer-android/, unless explicitly marked read-only parent references.

Current MainActivity.kt is approximately 5,860 lines: theme/shared controls, models/repository interface, ViewModel, launcher and all 24 screens. MainActivity currently extends AttaieWebsiteActivity. CustomerApiRepository.kt already contains native authentication and customer mutations. WebsiteCatalogApi.kt and WebsiteCatalogViewModel.kt already handle native company property/apartment inventory and receipt-confirmed inquiries.

Read-only parent references: ../docs/deployment/compatibility.md; ../deployment/CURRENT-BASELINE.json and its selected baseline; ../docs/api/customer-v1.md; ../public/api/get-properties.php, get-property.php, get-projects.php, get-project.php, get-project-units.php; ../src/lib/dbService.ts for existing public fields. These references do not authorize modifying their files.

Before Task 1: inspect git status, active branch, current instructions and existing Gradle/device sessions. Run one Gradle process at a time. Read/write files with Android Studio tools so unsaved editor buffers are preserved. Use studio_run_shell_command for commands.

## Planned file structure and interfaces

Keep files in the existing com.attaieproperties.v2 package under app/src/main/java/com/attaieproperties/v2/; do not perform a package/module migration.

| File | Responsibility |
| --- | --- |
| NativeAppConfiguration.kt — new | Validate HTTPS origins and construct the production company/customer configuration |
| NativeCustomerApp.kt — new | Lifecycle factory, root native integration and catalog binding |
| NativeCatalogViewModel.kt — new | Company source/navigation/filter/project state; independent of legacy 24-route enum |
| CompanyProjectApi.kt — new | Public project list/detail contracts and safe field/media parsing |
| CompanyCatalogScreens.kt — new | Company Home/search/project list/project detail and unit entry points |
| CompanyPropertyScreens.kt — new | Native company property/unit gallery, detail and inquiry/receipt UI extracted from existing catalog UI |
| CustomerTheme.kt — new | Move the existing theme/palette/typography here, then refine it |
| CustomerComponents.kt — new | Move shared UI controls here; retain signatures and comments, use internal visibility where shared |
| NativeStateSnapshot.kt — new | Versioned whitelist for safe UI restoration; no credentials or document bytes |
| MainActivity.kt — modify | Retain legacy models/routes/ViewModel/screens; replace launcher, connect new root and refine screen groups |
| WebsiteCatalogApi.kt, WebsiteCatalogViewModel.kt — modify only as needed | Reuse catalog and inquiry behavior; add detail/loading safeguards without merging ID spaces |
| CustomerApiRepository.kt — narrow changes | Consume validated main-domain config; preserve existing auth/upload/mutation semantics |
| CustomerMotion.kt — narrow changes | Preserve forward/back/RTL behavior and system animation scaling |
| app/build.gradle.kts, main/AndroidManifest.xml — modify | Main-domain defaults, explicit lifecycle dependencies if needed, native launcher lifecycle |
| README.md — modify | Current native launch/config/build/device/UAT instructions |
| docs/native-customer-implementation-report.md — new | Final candidate, route matrix, evidence and unresolved hosted acceptance |

File shorthand in task ownership: a bare Kotlin production filename resolves to app/src/main/java/com/attaieproperties/v2/<filename>; test/<filename> resolves to app/src/test/java/com/attaieproperties/v2/<filename>; androidTest/<filename> resolves to app/src/androidTest/java/com/attaieproperties/v2/<filename>; main/AndroidManifest.xml means app/src/main/AndroidManifest.xml. Test fixture helpers belong in test source sets, never in main source.

For each named JVM test class use ./gradlew.bat :app:testDebugUnitTest --tests "com.attaieproperties.v2.<TestClass>" --console=plain. For each named instrumented class use ./gradlew.bat :app:connectedDebugAndroidTest "-Pandroid.testInstrumentationRunnerArguments.class=com.attaieproperties.v2.<TestClass>" --console=plain on the selected isolated device. Substitute the class named in that step. Expected green result: BUILD SUCCESSFUL with zero failed tests; inspect the generated report/count, since a skipped or NO-SOURCE run is not a pass.

### Locked new contracts

- NativeAppConfiguration(companyOrigin: HttpUrl, customerApiBase: HttpUrl); parseNativeAppConfiguration(websiteHome: String, customerApiBase: String): Result<NativeAppConfiguration>. Reject HTTP, user info, queries, fragments and unexpected paths. Company root path must be /; customer path must be /customer-api/v1 with optional trailing slash. Production defaults match the owner domain; explicit isolated test overrides must be intentional.
- CompanyProject(id: Int, name: String, location: String, description: String, status: String, deliveryDate: String?, totalUnits: Int?, availableUnits: Int?, images: List<String>, masterplanUrl: String?).
- CompanyProjectService: suspend fun projects(): List<CompanyProject>; suspend fun project(id: Int): CompanyProject. CompanyProjectApi(origin: HttpUrl, transport: CustomerTransport) implements it.
- CatalogSource enum: COMPANY, COMMUNITY. CompanyDestination enum: HOME, RESULTS, PROJECTS, PROJECT_DETAIL.
- CompanyCatalogFilter(query: String = "", deal: DealType? = null, category: String? = null, minPrice: String = "", maxPrice: String = "", currency: String? = null, projectId: Int? = null). A numeric price range requires an explicit USD or AFN currency; reject a range without currency. Unknown price/currency cannot match a numeric range.
- NativeCatalogState: source defaults COMPANY; destination defaults HOME; selectedProjectId: Int?; filters: CompanyCatalogFilter; projects: List<CompanyProject>; selectedProject: CompanyProject?; loading: Boolean; error: String?. Use defaults for all fields.
- NativeCatalogViewModel(service: CompanyProjectService, saved: SavedStateHandle): state: StateFlow<NativeCatalogState>; selectSource(source: CatalogSource), updateFilters(transform: (CompanyCatalogFilter) -> CompanyCatalogFilter), openProjects(), openProject(id: Int), showProjectUnits(id: Int), retry(), back(): Boolean.
- filterCompanyListings(items: List<WebsiteListing>, filters: CompanyCatalogFilter): List<WebsiteListing>. Decimal values use BigDecimal; absent price is not zero. Invalid price ranges yield an explicit UI error before application.
- NativeCatalogUi(source: CatalogSource, onSelectSource: (CatalogSource) -> Unit, renders: (AttaieRoute) -> Boolean, onBack: () -> Boolean, content: @Composable (AttaieRoute) -> Unit). This public UI binding exposes no internal repository or ViewModel types.
- Extend AttaiePropertiesV2App(viewModel: AttaieAppViewModel, logoResId: Int? = null, nativeCatalog: NativeCatalogUi? = null). Existing two-argument callers remain valid and keep legacy route rendering.
- NativeCustomerApp(customer: AttaieAppViewModel, inventory: WebsiteCatalogViewModel, catalog: NativeCatalogViewModel, logoResId: Int) is internal and composes that binding.
- NativeStateSnapshot.capture(state: AttaieAppState): NativeStateSnapshot; snapshot.restoreInto(state: AttaieAppState): AttaieAppState; snapshot.toSavedValues(): Map<String, Any?>; NativeStateSnapshot.fromSavedValues(values: Map<String, Any?>): NativeStateSnapshot?. Use schema version 1 and an explicit whitelist of route/back-stack names, language, search/recent searches, public record selections, filters/sort and listing step/public text/numeric fields. Do not serialize AttaieAppState wholesale. Account-specific draft identity/version and pending restoration are bound to the validated UID, never restored into another account. Agency private fields are reloaded from the server. Existing WebsiteCatalogViewModel separately retains its inquiry identity/payload for safe retries. Reject unsupported snapshot versions. State restoration must not bypass server-validated authentication.

## Delivery order

Tasks 1–2 establish configuration and visual foundations. Task 3 adds project data; Tasks 4–5 make the company experience work. Task 6 switches the production launcher only after those pieces are testable. Tasks 7–11 improve every retained customer workflow. Task 12 completes restoration/adaptation. Task 13 validates and records the final candidate.

Dependencies: 1 → 3; 2 + 3 → 4; 2 + 4 → 5; 1 + 5 → 6; 2 + 6 → 7–11; 4 + 7–11 → 12; all → 13.

Each implementation task ends with a focused diff review and a commit containing only its owned changes. Suggested commit messages appear below. Preserve comments when moving code. Do not combine unrelated refactors with behavior changes.

---

### Task 1: Lock the native client to the existing main-domain backend

**Files:** Create NativeAppConfiguration.kt and test/NativeAppConfigurationTest.kt. Modify app/build.gradle.kts and CustomerApiRepository.kt.
**Interfaces:** Produce NativeAppConfiguration and parseNativeAppConfiguration as defined above; keep configuredCustomerRepository(context: Context): AttaieRepository and customerWebsiteUrl(path: String): String callable by current code.

- [x] Write failing NativeAppConfigurationTest.productionDefaultsUseMainDomain(): assertEquals("https://attaieproperties.com/", config.companyOrigin.toString()); assertEquals("https://attaieproperties.com/customer-api/v1", config.customerApiBase.toString()). Additional cases: default company origin equals https://attaieproperties.com/; customer base equals https://attaieproperties.com/customer-api/v1; reject HTTP, embedded credentials, query/fragment, unexpected paths and silent fallback to the old subdomain. Explicitly configured test origins remain distinguishable from production defaults.
- [x] Run ./gradlew.bat :app:testDebugUnitTest --tests "*NativeAppConfigurationTest" --console=plain. Expect the new cases to fail before implementation.
- [x] Implement parser and change CUSTOMER_API_BASE_URL's fallback to the main domain. Use validated company origin for company/media paths rather than deriving company origin from an unrelated customer override. Invalid production config fails closed in parser/repository here; native visible configuration handling remains a required Task 6 integration check.
- [x] Add only the existing-version lifecycle runtime-compose/viewmodel-savedstate dependencies needed by native ownership; do not upgrade the whole stack.
- [x] Rerun the focused tests and compileDebugKotlin. Inspect generated production defaults without printing Firebase keys. Expect pass and both configured production origins on attaieproperties.com.
- [x] Review: approved; commit omitted because Git metadata is read-only. Snapshot diff and six focused/60 full unit results are recorded in task-1-report.md and task-1-review.md.

### Task 2: Establish shared native visual foundations

**Files:** Create CustomerTheme.kt and CustomerComponents.kt; modify the existing theme/control sections in MainActivity.kt, CustomerMotion.kt and related Compose test callers.
**Interfaces:** Move AttaieV2Theme, BrandPalette, AttaieTypography, shared buttons/fields/top bar and needed shared card/status controls without renaming their public/internal call contracts.

- [x] Record baseline captures of representative current native screens using existing fixture route coverage, not live accounts. Keep captures separate from the final candidate.
- [x] Move shared code without behavior changes; compile and run CustomerMotionTest plus the loading-action instrumentation case. Expect no duplicate declarations or missing private helper references.
- [x] Apply the spec palette, readable typography, 48dp targets, semantic surfaces and consistent spacing. Native password toggles, loading labels, validation and selected semantics must remain functional.
- [x] Add NativeComponentTest.loadingActionKeepsItsLabel(): compose.onNodeWithText("Send inquiry").assertIsDisplayed().assertIsNotEnabled(). Other assertions: loading primary action retains text and is disabled; selected chips expose selected state; error text is not color-only; dark-mode fields remain readable; primary/secondary action hierarchy is clear.
- [x] Run affected unit tests and instrumented component tests on one isolated device. Visually inspect light/dark and Dari captures; measure text contrast rather than trusting color names.
- [x] Review: cleared after scoped rendered-text contrast fix round1; screenshot export completeness remains a deferred minor in the ledger. Commits omitted under read-only Git metadata; see task-2-report.md and task-2-fix-1-review.md.

### Task 3: Add native project data on existing public APIs

**Files:** Create CompanyProjectApi.kt and test/CompanyProjectApiTest.kt; retain WebsiteCatalogApiTest.kt and extend its null/media/ID assertions where needed.
**Interfaces:** Produce CompanyProject, CompanyProjectService and CompanyProjectApi; reuse WebsiteListing, WebsiteCatalogService and CustomerTransport.

- [x] Add failing CompanyProjectApiTest.projectsIncludeEveryPage(): assertEquals(101, api.projects().size). Use an OkHttp interceptor; additional cases: 101 projects require two page requests; /api/get-project.php?id=2 returns only matching project 2; missing/invalid IDs and 404 fail; relative images resolve to the company origin; unsafe schemes/user info are rejected.
- [x] Add assertions that all project/property/unit GETs are unauthenticated; property:7 and unit:7 remain separate; nullable price/area/room counts remain unknown rather than becoming zero-priced inventory.
- [x] Run ./gradlew.bat :app:testDebugUnitTest --tests "*CompanyProjectApiTest" --tests "*WebsiteCatalogApiTest"; expect new functionality to fail before implementation.
- [x] Implement projects() using /api/get-projects.php?page=N&limit=100 until a short page; cap at 20 pages and report a bounded-load failure if exhausted, rather than claiming completeness. Reject repeated IDs/non-progress. Detail uses /api/get-project.php?id=N and validates the returned ID.
- [x] Map existing name/location/status/description/delivery_date/total_units/available_units/image_url/gallery_images/masterplan_image fields. Unknown statuses get a neutral textual label. Resolve media safely; never add auth headers to arbitrary public image origins.
- [x] Retain the existing property array fetch and unit all=1 pagination checks, including total/has_more consistency. Rerun focused tests; expect pass.
- [x] Independent spec/quality review approved task-3-diff.md. Source remains uncommitted under the Git restriction; task-3-report.md records 21 focused and 77 full passing unit tests.

### Task 4: Implement independent native company navigation and filtering

**Files:** Create NativeCatalogViewModel.kt and test/NativeCatalogViewModelTest.kt.
**Interfaces:** Produce CatalogSource, CompanyDestination, CompanyCatalogFilter, NativeCatalogState, NativeCatalogViewModel and filterCompanyListings.

- [x] Add failing NativeCatalogViewModelTest.defaultsToCompany(): assertEquals(CatalogSource.COMPANY, vm.state.value.source). Other cases: default source COMPANY; source switching does not rewrite inventory IDs; project detail ID survives SavedStateHandle reconstruction; Back traverses project detail → project list → company Home.
- [x] Add tests for query matching title/location/reference, Buy/Rent mapping to sale/rent, category, min/max decimal price and project-specific units. Require an explicit USD/AFN currency whenever a numeric price range is applied; reject invalid/reversed ranges or missing currency. Unknown prices/currencies and other currencies do not match that range. Never perform an invented currency conversion.
- [x] Run ./gradlew.bat :app:testDebugUnitTest --tests "*NativeCatalogViewModelTest"; expect failure before implementation.
- [x] Implement source/navigation/filter state with saved primitive values. Cancel or generation-guard project loads so a delayed response for project A cannot overwrite B. A deleted project produces an unavailable state.
- [x] Keep source-specific filters: switching source clears incompatible active filters and preserves the other source's independent selection/history. Do not change AttaieRoute or customer ViewModel behavior.
- [x] Rerun tests including delayed-A/selected-B and malformed saved-state tests; expect pass.
- [x] Independent review approved task-4-diff.md; 11 focused tests and full unit regression passed. Source remains uncommitted under the Git restriction. Semantic saved-state test suggestions carried to Task12.

### Task 5: Build native company Home, projects, details and inquiries

**Files:** Create CompanyCatalogScreens.kt and CompanyPropertyScreens.kt; extract reusable UI from WebsiteCatalogActivity.kt; extend androidTest/WebsiteCatalogFlowTest.kt and create androidTest/NativeCompanyCatalogTest.kt.
**Interfaces:** CompanyCatalogContent(route: AttaieRoute, customer: AttaieAppViewModel, inventory: WebsiteCatalogViewModel, catalog: NativeCatalogViewModel) renders native company content; keep WebsiteCatalogViewModel.select/openForm/edit/send/back behavior intact.

- [x] Add failing NativeCompanyCatalogTest.projectUnitInquiryShowsConfirmedReceipt(): compose.onNodeWithText("INQ-NATIVE-FIXTURE").assertIsDisplayed() only after a valid matching receipt. Exercise both languages: company Home → project list → project detail → associated apartment → gallery/detail → inquiry → confirmed receipt. Include an empty project, missing photo, nullable price and unavailable selected item.
- [x] Extend WebsiteCatalogViewModelTest for selecting another record while an ambiguous inquiry exists, then returning and retrying. Assert requestId and every payload field remain identical, duplicate taps send once, and an invalid/mismatched receipt never shows success.
- [x] Run the affected unit tests and instrumented flow class; expect new native project flow assertions to fail before implementation.
- [x] Build a photo-led Home, searchable company results, responsive project cards, project detail and real associated unit list. Show only returned project facts and actual units; no invented availability, sample artwork or duplicate properties in project lists.
- [x] Extract and restyle native gallery/detail/inquiry UI. Keep native swipe/back, explicit price/status and a fixed reachable primary action. Company inquiries still use /api/submit-lead.php with property ID or unit-<id>, clientRequestId and validated receipt.
- [x] Keep inquiry payload locking and receipt recovery across navigation/recreation. Show "delivery unconfirmed" on ambiguity. Do not expose customer-only favorite/owner-reply controls on company records.
- [x] Both language flows and receipt tests passed; 12 final captures inspected. Independent review and receipt-envelope fix re-review approved. Source remains uncommitted under the Git restriction; task-5-report.md records candidate-specific evidence.

### Task 6: Replace the browser launcher with the integrated native app

**Files:** Create NativeCustomerApp.kt and androidTest/NativeLauncherTest.kt; modify MainActivity.kt and main/AndroidManifest.xml; retire androidTest/WebsiteHostTest.kt's browser-host suite and replace the old activity-launch assertion in WebsiteCatalogFlowTest.kt.
**Interfaces:** Produce NativeCatalogUi and NativeCustomerApp; extend AttaiePropertiesV2App with the default-null binding; retain two-argument compatibility.

- [x] Add failing NativeLauncherTest.launchRendersNativeRoot(): compose.onNodeWithTag("native-root").assertIsDisplayed(). Also assert MainActivity is a ComponentActivity using native Compose; welcome/browse/login are native nodes; view tree contains no WebView; opening account/catalog screens emits no browser ACTION_VIEW/Custom Tabs intent.
- [x] Add integrated source/navigation tests: all five tabs remain available; Home/Search render COMPANY by default; COMMUNITY delegates to the original route screens; Saved/Dashboard/Profile always use customer behavior.
- [x] Run focused launcher/source tests and compile instrumentation; expect browser launcher assertions to fail before implementation.
- [x] Restore native onCreate, tag the Compose root native-root, enable edge-to-edge and lifecycle-owned customer/inventory/catalog ViewModels. Inject configuredCustomerRepository, WebsiteCatalogApi and CompanyProjectApi; use the official logo.
- [x] Remove browser-specific configChanges from MainActivity. Register only the intended launcher. Keep Gallery Studio disabled/unexported.
- [x] Define Back precedence: active company inquiry/detail via inventory.back(); project navigation via catalog.back(); legacy back stack via customer.navigateBack(); at a top-level non-Home destination return Home; at root delegate to system. Running inquiry submission keeps its existing guarded behavior.
- [x] Scope source selector to HOME/SEARCH/SEARCH_RESULTS, render it once, and do not nest duplicate Scaffolds or apply system insets twice. Hide bottom tabs on full details/forms consistently.
- [x] Replace the old "Browse Attaie website listings" activity-jump assertion with inline native source navigation. Remove browser-host test claims from the active acceptance suite; preserve still-relevant pure security tests until cleanup.
- [x] Rerun launcher, source switching, guest Back and existing 24-route tests; expect pass. Independent review and intent-monitor fix re-review approved. Source remains uncommitted under the Git restriction; task-6-report.md records candidate-specific evidence.

### Task 7: Enhance welcome and native account access — screens 01–05

**Files:** Modify Screen01Welcome through Screen05AccountType in MainActivity.kt; add androidTest/NativeAccountFlowTest.kt and test-only fixtures.
**Interfaces:** Keep existing updateLoginForm, performLogin(), requestPasswordRecovery(), submitCreateAccount(), updateVerificationForm, submitVerification(), account-setup and repository authentication entry points. No browser authentication bridge.

- [ ] Add NativeAccountFlowTest.guestBrowseDoesNotAuthenticate(): assertNull(model.state.value.session); assertEquals(AttaieRoute.HOME, model.state.value.route) after browsing. Other fixture tests: guest browses without signing in; email/password login; password visibility toggle; invalid fields focus/error; registration → email verification → account type; resend/reset failures stay actionable.
- [ ] Add assertions for unverified users and missing profile: protected screens stay gated, verification email does not falsely mark a user verified, and there is no unsupported OTP/Google control.
- [ ] Run focused UI tests; preserve current expected headings used by route coverage or update matching assertions deliberately when approved visible copy changes.
- [ ] Replace the dark decorative welcome grid with the bright branded entry from the spec. Use one prominent browsing action and clear native sign-in/create-account alternatives.
- [ ] Refine grouped auth fields, IME actions, inline validation and loading states; allow external email-app verification without routing app screens through a browser.
- [ ] Run native account flows in English/Dari and CustomerCredentialRetryTest/SessionSafetyTest. Verify passwords do not enter saved state or logs.
- [ ] Review/commit: "feat(android): polish native welcome and customer authentication".

### Task 8: Enhance community discovery, details and saved — screens 06–11

**Files:** Modify Screen06HomeExplore through Screen11SavedProperties in MainActivity.kt; create androidTest/NativeCommunityFlowTest.kt.
**Interfaces:** Retain customer openProperty, toggleFavorite, search/filter/sort and saved-list methods; source binding from Task 6 controls company delegation.

- [ ] Add NativeCommunityFlowTest.saveUsesCustomerRecordOnly(): assertTrue(model.state.value.savedIds.contains("7")) after a fixture-confirmed save; assertFalse(model.state.value.savedIds.contains("property:7")). Other fixture tests: community Home/search/filter/result/detail/gallery/save/unsave flow; guest save gates sign-in; private/draft records never appear in public results; unavailable selected records do not leak stale detail.
- [ ] Add a collision test where company property:7, company unit:7 and customer record "7" coexist. Saving/contacting the customer listing must call only the customer repository; company inquiry must call only the company service.
- [ ] Run new flows and existing guest navigation tests; verify the tests expose source/action mistakes before correcting them.
- [ ] Apply the shared property card hierarchy, readable price/specifications, meaningful empty/error/retry states and real public images. Preserve localized listing text fallbacks and numeric display/currency.
- [ ] Keep price/area sorting numeric. Do not label unknown values as zero. If coordinates are absent, use list browsing and omit unsupported map controls.
- [ ] Rerun both language flows and SessionSafetyTest; review/commit: "feat(android): enhance native discovery details and saved listings".

### Task 9: Enhance owner workspace and property submission — screens 12–15

**Files:** Modify Screen12CustomerDashboard through Screen15ListingReviewStatus and their shared controls; extend SessionSafetyTest.kt and create androidTest/NativeListingFlowTest.kt.
**Interfaces:** Keep startNewListing, updateDraft, saveListingDraft and submitListing, current version/operation IDs and existing server status transitions.

- [ ] Add NativeListingFlowTest.serverRejectionKeepsDraftEditable(): assertFalse(model.state.value.isSubmittingListing); assertNotNull(model.state.value.draft.validationError) after a rejected fixture submission. Cover new/edit/resubmit flows and each six-step section: bilingual text, location, USD/AFN price, specifications, photos, review. A server-rejected submission must stay editable with a clear error.
- [ ] Assert at most 12 total retained/new photos; invalid type/oversize/dismissed picker does not advance to success; selected local photos show real previews; saved private photo IDs remain removable entries without invented public image URLs.
- [ ] Add delayed-save/new-draft and logout-during-submit tests. Assert no newer draft overwrite/navigation and no stale private state after logout.
- [ ] Run the focused tests before modifying UI; preserve existing safeguards and add failing regression cases for uncovered paths.
- [ ] Refine dashboard metrics from real owner data, status filters, listing rows, step progress, field grouping, upload feedback and visible server review notes. Native SAF pickers must remain cancellable.
- [ ] Preserve PHOTO MIME/size validation, pending/published allowance rules, account/agency eligibility, server versions and idempotency. Do not invent a local Published success.
- [ ] Rerun listing flow and all SessionSafetyTest cases. Review/commit: "feat(android): enhance native owner listings and review workflow".

### Task 10: Enhance agency registration and evidence — screens 16–20

**Files:** Modify Screen16AgencyRegistration through Screen20AgencyCorrection and AgencyEvidenceFields; create androidTest/NativeAgencyFlowTest.kt; extend test cases around agency session races.
**Interfaces:** Keep updateAgencyApp, saveAgencyDraftAndNavigate, uploadAgencyDoc(purpose, uri), submitAgency and refresh status.

- [ ] Add NativeAgencyFlowTest.optionalRegistrationIsNotRequired(): assertTrue(application.areRequiredDocsUploaded) when only the three required uploads succeed. Other fixture tests: draft → contacts → distinct Tazkira/portrait/licence selection → submit → status → requested corrections → resubmit. Optional registration evidence must remain optional.
- [ ] Test MIME/size boundaries: listing/portrait 5 MiB; Tazkira/licence/registration 8 MiB; invalid or inaccessible content URI gives a clear recoverable error; no filename-only simulated upload.
- [ ] Run focused tests; add failing assertions for evidence confusion, repeated submit and stale responses after logout.
- [ ] Refine step layout, contact fields, required/optional evidence labels, file/progress states, review history and correction notes. Keep system picker permissions minimal and evidence private.
- [ ] Continue showing the server's actual draft/submitted/approved/rejected/changes-requested status; UI completion cannot grant agency or staff privileges.
- [ ] Rerun English/Dari flows plus session tests. Review/commit: "feat(android): enhance native agency onboarding and corrections".

### Task 11: Enhance inquiries, notifications and profile — screens 21–24

**Files:** Modify Screen21Inquiries through Screen24ProfileSettings; create androidTest/NativeWorkspaceFlowTest.kt; extend session regression coverage.
**Interfaces:** Retain inquiry detail/reply, markNotificationRead, updateProfile, toggleLanguage, preference and sign-out behavior.

- [ ] Add NativeWorkspaceFlowTest.logoutClearsPrivateWorkspace(): assertNull(model.state.value.session); assertTrue(model.state.value.inquiries.isEmpty()); assertTrue(model.state.value.ownerListings.isEmpty()). Other fixture tests: sent/received inquiry distinction, owner-only reply, failure/retry without false delivery, read/unread notification and target access recheck, profile validation, language/preferences round-trip and logout.
- [ ] Assert delayed notification/profile/reply responses after logout cannot restore private state. A customer's company approval never enables staff screens.
- [ ] Run focused tests and existing SessionSafetyTest cases before UI changes.
- [ ] Build readable conversation rows/bubbles, accessible compose controls, clear timestamps/status, notification hierarchy and grouped profile/preferences. Keep one main action and explicit error recovery.
- [ ] Keep email change within existing re-verification behavior; do not claim a changed email until the current auth flow confirms it. Show server preference failures and preserve truthful UI state.
- [ ] Rerun English/Dari workspace flows. Review/commit: "feat(android): enhance native messages notifications and profile".

### Task 12: Preserve state and finish adaptive/accessibility behavior

**Files:** Create NativeStateSnapshot.kt, test/NativeStateSnapshotTest.kt and androidTest/NativeStateAndLayoutTest.kt; modify MainActivity.kt and shared/new UI files where findings apply.
**Interfaces:** Produce NativeStateSnapshot.capture/restoreInto. Add an optional SavedStateHandle parameter to AttaieAppViewModel only if needed; preserve existing constructor calls and state fields.

- [ ] Add failing NativeStateSnapshotTest.restoresSafeSearchOnly(): assertEquals("Kabul", restored.searchQuery); assertEquals("", restored.loginForm.password); assertNull(restored.session). Other cases: safe search/filter/selected-record/form-step/public listing-text fields restore; malformed/old-version maps fall back safely; passwords, auth/refresh tokens, agency evidence and document bytes are absent.
- [ ] Reconcile protected restoration only after auth/session refresh and server record validation. Do not replay mutations on restore. Clear account-scoped pending restoration on sign-out/account changes.
- [ ] Add ActivityScenario.recreate tests for search, selected project/apartment, inquiry retry and listing form. Add process-state reconstruction tests separately; rotation passing does not prove process recovery.
- [ ] Preserve supported SAF URI read grants for selected documents when allowed; otherwise discard unreadable selections with a clear reselection message. Do not save document bytes into Bundle state.
- [ ] Use keyed saveable lazy-list/grid/pager state and bounded UI snapshots; retain drafts already owned by ViewModels. Never opt out of recreation to hide state loss.
- [ ] Test 320dp compact width, landscape and 800dp tablet width at normal and 200% text scale, English/Dari, light/dark, keyboard open and system animation scale zero. Restore temporary device settings after checks.
- [ ] Apply adaptive columns/content limits, wrapping headings/status, reachable sticky actions and one-time inset application. Keep UI navigation identity during resize; no Navigation 3/experimental Grid migration is needed.
- [ ] Check TalkBack labels/order, selected tabs/chips, read/unread semantics, >=48dp targets, contrast and motion reversal. Use existing CustomerMotionTest plus new project/back cases.
- [ ] Rerun state/layout and affected flows. Review/commit: "fix(android): preserve native state and adaptive accessibility".

### Task 13: Verify the complete candidate, clean unreachable browser entry points and document delivery

**Files:** Modify README.md and affected test expectations; create docs/native-customer-implementation-report.md. Audit production AttaieWebsiteActivity.kt, WebsiteShellView.kt, WebsiteNavigationPolicy.kt, WebsiteLoadState.kt, WebsiteReceiptDownloads.kt; debug/WebsiteShellPreviews.kt; related test files, app/src/main/res/values/website_*.xml and values-fa/website_strings.xml; app/build.gradle.kts; main/AndroidManifest.xml and app/src/debug/AndroidManifest.xml. Delete only verified unreachable browser-specific files and dependency entries; keep shared helpers and independent Gallery Studio source.
**Interfaces:** Final launcher remains MainActivity and package com.attaieproperties.v2. Test matrix below is the acceptance authority.

- [ ] Search manifest/source/usages for WebView, CustomTabs, AttaieWebsiteActivity, WebsiteShellView and website-first previews. Remove unreachable browser shell components/resources/dependencies when no native feature uses them; otherwise document why they remain and prove they are unreachable from shipped app navigation. Do not remove shared helpers still referenced by tests/native code.
- [ ] Keep Gallery Studio disabled/unexported and one launcher. Update or remove website-first debug previews so Android Studio shows the native app; never enable a second installed launcher.
- [ ] Run the full local candidate command from customer-android/: ./gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug --no-daemon --max-workers=2 --console=plain. Record exact candidate/diff, exit code, counts, warnings and APK paths.
- [ ] Run ./gradlew.bat :app:connectedDebugAndroidTest on an emulator or isolated device, with explicit fresh serial selection if necessary. Fixtures must intercept test traffic and never submit actual inquiries/listings.
- [ ] Verify every retained route in English/Dari plus the new company/project/source/recreation flows. Capture representative final screens and compare them with the design, not the former browser host.
- [ ] For an owner-requested physical-phone update: rediscover online devices, install the fresh APK with adb -s <serial> install --user 0 -r app/build/outputs/apk/debug/app-debug.apk, then explicitly start com.attaieproperties.v2/.MainActivity. Preserve data, use Owner profile 0 and verify there is one launcher.
- [ ] Read-only hosted acceptance: verify HTTPS/JSON and actual property/project/unit responses from attaieproperties.com, plus the production build's origins. Do not describe a redirect, HTML error page or fixture as successful backend integration.
- [ ] Authenticated hosted acceptance requires disposable owner-approved credentials/records and confirmed V2 target. Verify sign-in/verification, profile/preferences, real upload/submission/review feedback, agency correction, saved listing and inquiry/notification delivery. Record Blocked or Not tested when access/test authority is unavailable; never silently mutate real records.
- [ ] Run node scripts/check-deployment-baseline.mjs from the parent repository. Expected: unchanged saved baseline/source inputs; no API/SQL drift caused by Android work. Investigate unrelated concurrent drift without overwriting it.
- [ ] Update README with native launch, main-domain defaults, current test classes, supported native auth and honest hosted limitations. Report changed files, final APK path, validation evidence and remaining uncertainty.
- [ ] Review the complete diff against the spec and boundaries. Fix concrete findings and rerun only affected tests plus final build as needed. Commit reviewed source/docs with "docs(android): record native customer delivery and verification"; do not merge/push/deploy without separate direction.

## Screen-to-task acceptance matrix

Every row must receive Passed, Failed, Blocked or Not tested with candidate-specific evidence in the final report. A screenshot alone is visual evidence, not a passing mutation test.

| Route/screen | Task | Required behavior |
| --- | --- | --- |
| 01 WELCOME | 7 | Native branded entry, guest browse, language, sign-in/register choices |
| 02 LOGIN | 7 | Native credentials, validation, reset, safe errors and loading |
| 03 CREATE_ACCOUNT | 7 | Registration, field validation and verification handoff |
| 04 VERIFICATION | 7 | Actual email-link recheck/resend, no fake verification |
| 05 ACCOUNT_TYPE | 7 | Individual/company selection and server-backed setup |
| 06 HOME | 5, 6, 8 | Company default, native community switch, notifications and real inventory |
| 07 SEARCH | 4, 5, 8 | Source-aware native query and truthful matching |
| 08 SEARCH_RESULTS | 4, 5, 8 | Numeric sort/filter, empty/error and native detail navigation |
| 09 ADVANCED_FILTERS | 8 | Draft/apply/reset behavior and source-compatible filters |
| 10 PROPERTY_DETAILS | 5, 8 | Native images/specs and correct source-specific action |
| 11 SAVED | 8 | Auth-scoped customer favorites without ID mixing |
| 12 DASHBOARD | 9 | Real owner metrics and available actions |
| 13 MY_PROPERTIES | 9 | Owner-only list/status/edit actions |
| 14 ADD_EDIT_PROPERTY | 9, 12 | Six-step form, bilingual content, photos, safe draft/submit |
| 15 LISTING_REVIEW_STATUS | 9 | Server status/notes and correction path |
| 16 AGENCY_REGISTRATION | 10 | Real company details and draft navigation |
| 17 AGENCY_CONTACTS | 10 | Validated contact/representative fields |
| 18 AGENCY_DOCUMENTS | 10 | Required distinct evidence, MIME/size rules and real upload results |
| 19 AGENCY_STATUS | 10 | Actual status/history and refresh |
| 20 AGENCY_CORRECTION | 10 | Review notes, editable correction and versioned resubmission |
| 21 INQUIRIES | 11 | Sent/received list and authorization |
| 22 INQUIRY_DETAILS | 11 | Messages, owner-only replies and delivery errors |
| 23 NOTIFICATIONS | 11 | Read/unread state and access-checked target |
| 24 PROFILE | 11 | Profile/email flow, language/preferences and complete local logout |
| Company projects/list/detail | 3–5 | All fetched project pages, correct facts, empty/deleted state |
| Company apartments/property detail | 3–5 | Correct associated units, gallery, unknown-value handling |
| Company inquiry/receipt | 5, 12 | Correct existing endpoint, stable retry identity and confirmed receipt |
| Native launcher/source/Back | 6 | No browser-hosted app screens, correct guards and Back precedence |
| Rotation/process/resize/accessibility | 12 | State/privacy guarantees and reachable controls across configurations |

## Hosted versus local acceptance

Local builds, fake HTTP tests, real-device fixture tests and authenticated hosted acceptance are separate columns in the report. The native conversion may be locally complete while hosted acceptance remains blocked. Do not label the app production-ready until the named account, upload, inquiry and catalog flows have been verified against the confirmed deployed backend.

The existing backend may reveal an unsupported capability or source/host mismatch. Record the exact safe failure and adapt the native screen to supported behavior. This plan does not permit fixing the problem by replacing the backend, changing business rules, altering tables or inventing successful responses.

## Plan self-review

- [x] Mapped all 24 retained routes and all additional company flows to implementation tasks.
- [x] Included native launch, existing main-domain APIs, source isolation, authentication, real uploads, review feedback and receipt retries.
- [x] Kept new interface names/types consistent across file map, tasks and dependencies.
- [x] Assigned the five Review Focus risks to explicit regression checks.
- [x] Covered configuration/state recovery, English/Dari/RTL, dark mode, accessibility, large text, motion and device evidence.
- [x] Distinguished source inspection and the planning-session baseline check from future build/device/hosted acceptance.
- [x] Kept product implementation unchecked; no application code, backend files or hosted data changed during planning.

## Execution handoff

Recommended execution: **subagent-driven**, task by task with fresh review, because this plan crosses authentication, private uploads, two catalog ID spaces and inquiry retry safety. Use shared-file tasks sequentially; no two implementers own MainActivity.kt concurrently. Include customer-android-only scope, same-backend requirements and V2 data boundaries in every delegation.

Alternative: **native execution in this session**, following the same task order and tests, with a fresh whole-diff reviewer at the end.

The owner should review the plan and select the execution method before implementation. There is no automatic deployment, database import or real-data test in either method.
