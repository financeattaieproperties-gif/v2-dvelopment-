# Project Batch Properties Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Save a project and all pending properties from one form.

**Architecture:** Extend the existing Website Admin project POST/PUT payload with optional `units: ProjectUnitInput[]`. Validate all rows before writing; save project and rows in one database transaction. An editable pending-row component uses the existing unit controls and project-unit types.

**Tech Stack:** React 18, TypeScript, existing Vite build, PHP mysqli, MySQL/MariaDB.

**Spec:** `docs/superpowers/specs/2026-12-04-project-batch-design.md`

## Global Constraints
- V2 only; preserve records, IDs, uploads and configuration. No hosted writes or deployment.
- Preserve existing dirty changes, especially admin-panel/src/main.tsx and customer-android.
- UI Variant 1; accessible English/Dari controls and RTL/narrow-screen support.
- No new dependencies or schema changes for batch entry.
- Existing project calls without units and single-unit endpoints stay compatible.

## Review Focus
- Duplicate unit numbers within a batch and against existing records must reject the entire write.
- A late insert failure must roll back earlier writes and project changes.
- Validation errors must retain all rows and project fields.
- Saving twice quickly must not dispatch concurrent requests.
- Existing project editing must append pending rows without deleting existing units.

### Task 1: Transactional project batch API
**Files:** `public/api/admin/projects.php`, new `public/api/project-batch.php`, tests under `tests/website/project-batch*`.
**Interface:** POST/PUT `/api/admin/projects.php` accepts optional `units` (up to 500); existing response `id`/`updated` retained with optional `unit_ids`.
- [x] Add failing real PHP/database tests for multiple rows, rollback, duplicates, invalid values, legacy payloads and auth/CSRF.
- [x] Implement reusable validation and prepared inserts; require an existing project for updates; validate all rows and use one transaction.
- [x] Preserve per-unit media metadata and existing output normalization.
- [x] Run PHP lint and integration tests, documenting any missing environment.

### Task 2: Editable batch property rows
**Files:** `admin-panel/src/pages/ProjectForm.tsx`, `admin-panel/src/api.ts`, new component/helper and browser tests under `tests/admin/`.
**Interface:** Optional units in `createProject`/`updateProject`; one request per save. Pending rows remain on failure and clear only on confirmed success.
- [x] Add a failing browser test using the real form with isolated transport fixtures.
- [x] Add/duplicate/remove pending rows and accessible detail controls with existing media components.
- [x] Replace sequential staged saves with one payload; reject invalid/duplicate rows; disable editing during save.
- [x] Test create, append, failure retention, repeated save prevention, mobile layout and RTL; run admin typecheck/build.

### Task 3: Compatibility and review
**Files:** deployment baseline/reference, feature handoff and run record.
- [x] Run baseline and source packaging audit; preserve the previous dated snapshot and capture intentional changes in a new baseline if needed.
- [x] Obtain fresh independent review, fix issues and retest affected checks.
- [x] Record exact candidate hashes, changed files, validation and remaining hosted uncertainty. No commit/push/deployment required.
