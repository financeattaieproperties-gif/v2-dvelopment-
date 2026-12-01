# Main-domain customer Android verification

Date: 2026-12-01 America/Los_Angeles.

## Owner-confirmed target

The owner reported deployment to `https://attaieproperties.com` and confirmed a **new empty V2 database**. This supersedes the testing-subdomain target for this APK and these acceptance checks. No V1 database connection or legacy data migration was used.

Read-only HTTPS checks on the deployed main domain:

| Endpoint | Observed result |
| --- | --- |
| `/api/get-properties.php` | HTTP 200 JSON array, zero properties |
| `/api/get-project-units.php?all=1&page=1&limit=100` | HTTP 200 JSON, zero apartments, total 0, has_more false |
| `/customer-api/v1/catalog` | HTTP 200 JSON, zero customer listings |
| `/api/submit-lead.php` with GET | HTTP 405 JSON, correct method guard |
| `/api/admin/leads.php` without login | HTTP 401 JSON, correct authentication guard |

The previous main-domain API 404s are not present in these checks. The empty catalog agrees with the owner's new-database confirmation. Real listing rendering and listing-specific inquiries require actual inventory; no fictional property or apartment was published.

## Live inquiry receipt

Sent one explicitly labeled deployment-test inquiry to main-domain `/api/submit-lead.php`, using fictional contact information and no property ID. The user had requested inquiry delivery verification and confirmed the V2 target. The server returned HTTP 200, success true, **Lead ID 1**, receipt **INQ-926EF810154EA1D06950D2ABC8E2EA6B**.

The immutable test payload/response and UUID are saved in `main-domain-deployment-test-2026-12-01.json`. This record is not a password or customer record. Do not resubmit with a new UUID merely to repeat verification. This is a general deployment inquiry sent through HTTP, not an in-app listing inquiry. No customer follow-up is required.

After the owner signed in manually, verified the authenticated `https://attaieproperties.com/admin/leads` page on 2026-12-01. It showed **Leads (1)** with exactly one row: `DEPLOYMENT TEST - Customer Android`, fictional email `deployment-test@example.invalid`, property label `DEPLOYMENT TEST - Main-domain connection`, stage **New**, follow-up **New**, date **12/1/2026**, and receipt **INQ-926EF810154EA1D06950D2ABC8E2EA6B**. The reference exactly matches the live POST response for Lead ID 1. The page showed **Showing 1–1 of 1**, confirming one visible inquiry. Left this row visible. No follow-up, status, record or other hosted data was changed during this read-only check.

## Main-domain APK

Built in the existing customer Android project, preserving source changes and Gallery Studio. Kept a separate copy of the preceding staging APK. Build uses the existing public environment override; project source defaults were not changed.

```powershell
$env:JAVA_HOME='C:/Users/RoheenAhmadi/.jdks/jbr-21.0.11'
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:lintDebug '-PATTAIE_CUSTOMER_API_BASE_URL=https://attaieproperties.com/customer-api/v1' --no-daemon --max-workers=2 --console=plain
```

**BUILD SUCCESSFUL in 2m 45s**. Unit tests: 32 passed (20 SessionSafety, 2 credential retry, 6 website API, 4 website ViewModel); zero failures/errors. Lint: zero errors, seven existing warnings.

- File: `customer-android/releases/AttaieCustomerV2-main-domain-debug.apk`
- Size: **19,848,509 bytes**.
- SHA-256: **73C4B182DB57FF1C0CFBB5B129F091E4DDB9852F664ACCDE6E89F143B565FEF0**.
- Application ID `com.attaieproperties.v2`, debug variant, versionCode 1/versionName 0.1.0.
- `apksigner verify --print-certs`: passed. Same Android Debug certificate SHA-256 `6844642a0635e86104fa25827d5823872f0faea516ecee2983f967fbdc8aee43`.
- Inspected APK DEX: exact `https://attaieproperties.com/customer-api/v1` present; old full testing customer API URL absent. Native website catalog derives the website origin from this configuration.
- Build environment used JBR 21.0.11/Gradle 8.9/SDK35. No connected phone or emulator was available in the initial ADB discovery; this candidate has not been installed or device-tested in this run.

Repository deployment baseline check passed: 84 safe files match `2026-11-30-api-recovery`. No backend source, schema, secrets, default project configuration, upload package, commit or push changed in this run. The one fictional test lead is the only hosted write performed.

## Pending acceptance

1. **Passed:** owner signed into Website Admin; the test inquiry label and exact receipt for Lead #1 are visibly present in Leads. The table does not expose a separate source column, so source was not independently inspected through this UI check.
2. Add real inventory to the new V2 WEBSITE database through Website Admin or the approved publishing workflow.
3. Install this exact main-domain APK using an update install, then open real catalog/detail records and send a listing-specific inquiry. Match its receipt in Website Admin Leads.
4. Authenticated customer sign-in, account setup, private uploads and full hosted UAT remain separate unverified workflows.
