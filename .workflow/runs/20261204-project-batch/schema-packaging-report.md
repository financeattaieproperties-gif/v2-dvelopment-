# Automatic schema packaging implementation

Date: 2026-12-04. Local V2 source only; no build packet, upload, hosted connection, credential read, commit, or push.

## Changed files

- `scripts/package-dashboard-completion.mjs`: validate schema runtime sources before building; copy manager, catalog, and shared bootstrap to `private/schema`; require the public adapter and automatic schema guide; copy the guide to `AUTOMATIC-SCHEMA.md`; explain the optional first-entry flow and manual recovery SQL in the generated upgrade README.
- `scripts/manual-staging-contract.mjs`: require the private runtime trio and public adapter; reject schema runtime paths, manager files, and catalog copies in public sources and generated document roots.
- `tests/deployment/manual-staging-contract.test.mjs`: filesystem regressions for missing runtime files, public leaks, and source completeness.

The parent owns configuration templates and service integration. Confirmed interface: staff/customer `schema_updates` and staff `submission_schema_updates` arrays default to disabled with empty exact database names and `v2_confirmed: false`. Their bootstrap path is `/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php`. Website uses the matching `ATTAIE_SCHEMA_*` and `SUBMISSION_SCHEMA_*` constants. The packager consumes those source templates and preserves manual mode; it never edits an existing deployed configuration.

## Verification

- Two new output regressions failed before the audit changes: missing private runtime files and leaked public schema material were incorrectly accepted.
- `node --test tests/deployment/manual-staging-contract.test.mjs`: 9 tests passed, zero failed.
- `node --check scripts/package-dashboard-completion.mjs`: passed.
- Scoped `git diff --check`: passed; Git emitted normal LF/CRLF normalization notices.
- Initial `--audit-source` correctly refused the incomplete candidate: `Missing schema runtime source: SchemaManager.php`. The runner, shared bootstrap, adapter, and guide were still being produced by other owners. Rerun the source audit after integration.

## Remaining integration checks

Run `node scripts/package-dashboard-completion.mjs --audit-source` once all owners finish. If preparing a release, run the full package build, inspect its private templates and schema checksums, and verify public/private archives. No completed package or hosted behavior is claimed by this report.
