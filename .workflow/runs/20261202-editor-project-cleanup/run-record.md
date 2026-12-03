# Editor submission, optional project assignments, and test-data cleanup

- Date: 2026-12-02 America/Los_Angeles.
- Mode/scope: PROFESSIONAL / FEATURE and FIX.
- User requirements: Admin can create a project without sales agents/team leader and add them later; remove test data and test users from all dashboards; Editor can submit a post directly beside the production workflow.
- Cleanup target confirmed by user: both local dashboards and hosted application. Owner subsequently corrected its URL to https://attaieproperties.com (see correction below). Preserve real accounts and business records.
- Baseline: HEAD 089c787 plus all prior local changes. Current reference 2026-12-02-review-fixes-r2 initially passes94inputs. Prior six-fix candidate/QA preserved; this task creates a new candidate.
- Skills: existing fullstack-development professional workflow; Modern Web Guidance forms already loaded in this session. Fresh independent QA planned after integration.

## Contracts and implementation choices

1. Admin means existing CEO inventory authority, preserving separate Website Admin authentication. Project agent/leader assignments are optional. Verify a fully valid project saves without either, then assigning later preserves project/unit identifiers and sold records. UI labels explain the optional fields and existing Edit route.
2. Editor direct submission skips filming/editing stages, then uses the existing durable submission outbox and Website Admin publishing queue. It does not automatically publish publicly or bypass Website Admin approval. This interpretation was stated to the user.
3. POST marketing/direct-submissions requires authenticated Editor, marketing.edit_and_post permission, current active branch, owner/address/type, serial, description, exactly five private marketing photos and an explicitly selected existing social platform. Reuse existing schema; no migration expected.
4. Runtime dashboards use real service/authentication. Remove bundled synthetic users/records and development PHP mock success paths. Automated fixtures remain isolated in tests and never become runtime sign-in accounts.
5. Hosted cleanup must identify exact synthetic records and verify separate V2 database first. No broad truncation or deletion of real users/data. Hosted read/delete is currently blocked because Computer Use denied access to Google Chrome; inventory showed an open phpMyAdmin window but its database contents were not inspected. No hosted records changed.

## Ownership

- fix_backend: optional project assignment regressions, Editor direct submission PHP/outbox and service/API tests.
- fix_frontend: Editor form/API/wiring/translations, optional assignment UI, focused tests.
- fix_vault (cleanup assignment): remove runtime preview/mock data and fake server-success fallbacks; preserve real defaults and isolated test fixtures.
- Root: integration, local database provisioning, baseline capture, builds, QA and hosted cleanup/access reporting.

## Acceptance

- A1: CEO can create valid project with no sales assignments; assign later without changing inventory identities.
- A2: Editor can submit a completed property post directly to Website Admin queue with durable retry and isolated photos.
- A3: Existing production workflow remains functional; unauthorized direct submissions and revoked-permission replays fail.
- A4: Default local dashboards expose no fictional users, records or fake successful PHP authentication.
- A5: No real records/accounts removed. Test-only source fixtures retained outside runtime bundles.
- A6: Hosted test records/users removed only after authenticated V2 target/identity verification; blocked pending Chrome access.

## Evidence

Initial baseline check PASS. No private .env.local or real server configuration read. No deployment, commit, push or hosted database mutation.

## Owner URL correction

User confirmed current deployed application URL is https://attaieproperties.com (main domain), superseding the earlier website.attaieproperties.com assumption for this task. Hosted cleanup target is corrected accordingly. Actual application/database identity must still be verified; no upload is authorized by this URL correction. User explicitly requested remembering this; one small update note was saved under the approved memory extensions/ad_hoc/notes directory. Global memory registry was not edited.

## Final local checkpoint

Local implementation and verification are recorded in SESSION-HANDOFF.md. Final candidate ae4cc9839e07228a0e8218c9d87bf95992a04152e4e791dcfc42554d54bad3d3 covers 212 source and 106 active build files. Nine final staff builds completed and were activated locally; Admin/customer outputs were already refreshed. Retired presentation role lens removed; affected13 tests and staff TypeScript passed again. Current100-file baseline and main-domain packaging source audit pass. Hosted cleanup remains BLOCKED; no hosted data was changed. Independent report: qa-report.md.
