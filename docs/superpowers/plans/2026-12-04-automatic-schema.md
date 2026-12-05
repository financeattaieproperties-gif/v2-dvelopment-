# Automatic Schema Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Apply registered additive V2 database changes on first entry after deployment.

**Architecture:** Shared PHP schema manager consumes a generated schema-only catalog, binds one exact V2 database per role, serializes with MySQL named locks, and records per-step checksums/status in a database ledger. Service bootstrap integrations run it before schema-dependent queries. Packages ship runtime schema files privately, plus one-time opt-in configuration templates.

**Tech Stack:** Existing PHP 8.3, mysqli/PDO MySQL, MariaDB local disposable rehearsal, Node packaging.

**Spec:** `docs/superpowers/specs/2026-12-04-automatic-schema-design.md`

## Global Constraints
- Never connect to hosted databases, read private configs, mutate V1, drop data or replay historical SQL blindly.
- Exact database-name binding and explicit V2 configuration opt-in are mandatory; connections remain separate.
- Existing private configs and manual mode remain supported. No real users, credentials or listings in catalog.
- No automatic role conversion, setting overwrite or historical backfill.

## Review Focus
- Concurrent first requests serialize rather than duplicate DDL/default rows.
- MySQL DDL autocommits; step inspection and ledger permit safe retry without claiming transaction rollback.
- Wrong name/database role fails before schema mutation.
- Missing nonnullable columns cannot invent values for existing records.
- Failed steps never create a completed-release marker; changed checksums fail closed.

### Task 1: Catalog and tracked runner
**Files:** `scripts/generate-schema-catalog.php`, `shared/schema/SchemaManager.php`, `shared/schema/catalog.json`, `tests/schema/runner.php`.
- [x] Write and run failing real-database tests for catalog installation, preservation, errors, retries and wrong-target checks.
- [x] Generate canonical schema definitions and reviewed system defaults from disposable databases built with the existing ordered SQL inputs.
- [x] Implement validated additive DDL, missing-only defaults, role/name binding, lock and checksummed ledger; no raw SQL scan at runtime.
- [x] Run tests with mysqli and PDO across all four schemas and PHP lint.

### Task 2: Bootstrap integration and packaging
**Files:** website bootstrap/config/submission adapter, staff App/Completion/config, customer Bootstrap/config, package script and output audit.
- [x] Integrate optional schema startup before schema-dependent reads. Replace old website filesystem-marker updater.
- [x] Package manager/catalog at private/schema and add opt-in exact-database configuration examples.
- [x] Add integration/source-contract tests; run package audit and relevant existing service tests.

### Task 3: Review and handoff
**Files:** deployment compatibility guide, new dated baseline, workflow run record.
- [x] Obtain independent review, resolve high-priority issues and rerun affected checks.
- [x] Preserve prior baseline, capture intentional contract/config changes and verify checksums.
- [x] Document one-time setup, automatic future deployments, private failure diagnosis and recovery. Report hosted engine/permissions unverified; do not deploy.
