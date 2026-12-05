# Project batch review and verification

Date: 2026-12-05. Scope: approved Website Admin project batch entry, local V2 only. No hosted operations, private configuration reads, deployment, commit, or push.

## Result and changes

The project endpoint creates or updates the project and appends all pending units in one transaction. Existing project callers without `units` remain accepted. The form retains pending data on failure, prevents concurrent saves, and supports English/Dari table controls with contained horizontal scrolling.

Review reproduced two media data-loss cases and fixed them:

1. A delayed blueprint upload used the editor values captured when the upload began. A newer unit-number edit reverted from `A-NEW` to `A-101`. The browser regression failed before the fix. `ProjectForm` now merges upload results into the latest editor values while retaining its editor-identity guard.
2. Saving during an unresolved upload sent `technical_plan_url: null`. The browser regression failed because Save was still enabled. Optional upload-state callbacks now connect `ImageUpload` and `ApartmentGalleryReorder` to `ProjectForm`. A synchronous pending-upload counter blocks both form handlers, disables save and row actions, and provides English/Dari status text until all uploads settle. Fields remain editable. The regression verifies that even a programmatic submit sends no request and that the completed blueprint and newer notes enter the eventual payload.

Additional test-only changes provide an explicit Vitest configuration, include the new schema adapter in the isolated PHP document root, improve spawn-failure diagnostics, and check that nontransactional project-unit tables reject writes without modifying records.

Files changed during this continuation:

- `admin-panel/src/pages/ProjectForm.tsx`
- `admin-panel/src/components/ImageUpload.tsx`
- `admin-panel/src/components/ApartmentGalleryReorder.tsx`
- `admin-panel/src/components/ProjectBatchUnits.tsx`
- `admin-panel/src/components/projectBatch.ts`
- `tests/admin/project-batch.browser.mjs`
- `tests/admin/project-batch.vitest.config.ts`
- `tests/website/project-batch-http.mjs`
- `tests/website/project-batch-fixture.php`

Existing transactional API/client implementation was reviewed and preserved. Unrelated Android and admin entrypoint changes were preserved.

## Executed verification

- `node tests/website/project-batch-http.mjs`: PASS, 66 PHP/MariaDB assertions. Covers auth/CSRF, multiple rows, exact server project association, invalid and duplicate rejection, append preservation, missing project, late-insert rollback for create/update, legacy callers/media, and non-InnoDB refusal.
- `node --test tests/admin/project-batch.browser.mjs`: PASS, seven Chromium fixture flows. Covers one-request create, double submit, error retention, duplicate rejection, append, mobile Dari RTL, detail retention, success clearing, delayed media preservation, and save blocking during upload.
- `npm.cmd exec vitest -- run --config tests/admin/project-batch.vitest.config.ts`: PASS, five validation tests. The repository's default Vitest configuration intentionally includes only staff-contract tests; this dedicated configuration makes batch validation runnable without changing that default.
- `npm.cmd exec tsc -- --noEmit -p admin-panel/tsconfig.json`: PASS.
- Isolated production Vite build using the existing React aliases, `/admin/` base, `envDir: false`, and `.workflow/runs/20261204-project-batch/admin-build`: PASS. Final JS: `index-DdpcdI8I.js`; existing large-chunk warning remains.
- PHP syntax checks for `public/api/project-batch.php`, `public/api/admin/projects.php`, and `tests/website/project-batch-fixture.php`: PASS. Direct PHP execution first hit sandbox access denial; the approved escalated syntax-check command succeeded.
- Scoped `git diff --check`: PASS.

Screenshots from the actual component tests were inspected: `test-results/project-batch/desktop.png` and `test-results/project-batch/dari-mobile.png`. They show the batch table and contained RTL mobile scrolling; these are isolated component fixtures, not hosted authenticated journeys.

## Local database boundary

The tests used MariaDB 11.4.4 at `127.0.0.1:3398`, started from the existing local binary and run-folder data directory. Each HTTP test creates and drops its own randomly named `attaie_v2_test_*` database. No application database, credentials, or hosted account was used. The shared fixture server remains available for the parent schema-integration tests.

## Limits

This is developer verification with subsequent independent QA handled by the parent. Real hosting, Firebase login, cPanel upload limits, Electron packaging, and server deployment remain unverified. No upload package was created by this worker. Root owns the schema integration, final baseline, combined candidate digest, and final handoff.
