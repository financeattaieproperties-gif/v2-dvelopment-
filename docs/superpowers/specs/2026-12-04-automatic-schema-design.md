# First-entry V2 database updates

Owner request: create new tables/columns and required default rows automatically after uploading a release, avoiding repeated manual SQL imports. This extends the already approved batch-property work.

## Approach and decisions
Use a versioned, reviewed schema catalog and a shared PHP runner for the four separately configured V2 databases. Each service runs pending steps on its first database request, before queries that require the new schema. One-time private configuration explicitly enables updates and binds the exact database name. This supersedes manual-only installation for opted-in deployments; existing private configurations are not overwritten.

The catalog is generated from the current four fresh-install SQL compositions in a guarded disposable local database. Runtime never scans arbitrary SQL or replays historical data-transforming scripts. Create missing tables, add missing compatible columns/indexes/constraints, and insert missing reviewed system defaults. Property catalogs and user accounts remain empty on fresh installation. Existing business rows, configured settings and identity mappings remain intact.

Per-database locks serialize concurrent first visits. A database ledger records checksums and successful steps, allowing retry after interrupted MySQL DDL. Failure stops dependent application queries with a truthful service error. A completed release has a fast ledger check. No filesystem success marker and no swallowed SQL failures.

Existing type changes, historical role conversions and historical-data backfills require explicit registered/reviewed migrations; the additive runner must fail rather than silently guess. New default rows are registered in the catalog. This is not automatic invention of business data or provisioning Firebase accounts. cPanel databases/users and private credentials must exist once before first entry.

## Packaging
Keep the manager and catalog outside the document root in private/schema. Include matching bootstrap integrations and private configuration templates in every future package. Preserve manual fresh/upgrade SQL as recovery/reference material outside the web root. Update the dated deployment baseline and instructions.

## Acceptance
- Real disposable MariaDB tests for all four empty schemas, system defaults and empty user/listing catalogs.
- Repeated runs do not duplicate default rows or alter user settings.
- Add missing columns/tables while preserving fixture business rows; reject incompatible definitions and cross-database role/name targeting.
- Concurrent startup serializes; a failed/interrupted step can resume and cannot be marked complete.
- Checksum mismatch blocks modified migration history.
- Website, staff, submission and customer boot paths invoke the runner when enabled and remain compatible when disabled.
- SQL/catalog/private paths stay out of public uploads; package and baseline audits pass.
