# Automatic V2 schema updates

This release supports first-request schema updates for the four separate V2 databases: website, Internal CRM, submissions and customer. This is a local source feature. No hosting account, installed schema or database privileges have been verified.

## One-time setup

1. Confirm the application, document root and exact names of all four separate V2 databases. Back up their data and private configuration. Do not enable this against a V1 database.
2. Keep the matching `SchemaManager.php`, `catalog.json` and `bootstrap.php` together under `/home/CPANEL_USER/attaie-v2-private/schema/`, outside **every** document root. Replace the account placeholder with the verified account name. The public `api/schema-updates.php` is only an adapter; the manager and catalog must stay private.
3. Preserve existing private configuration. Add the settings below to it; do not upload example files over real configuration. Each connection must already select its own existing database. The runner does not create cPanel databases, users, passwords or Firebase identities.
4. Rehearse the release against a disposable copy using the host's engine/version. Automatic mode needs the runtime database user to have the reviewed `CREATE`, `ALTER`, index/constraint and default-row privileges as well as the application's normal privileges. Named locks must be available. Leave automatic mode disabled when hosting policy disallows these privileges and use reviewed manual SQL instead.
5. Upload matching public adapters/services and private schema runtime as one release. Start with a normal request that uses each service. The database connection runs pending changes before dependent application reads. Public responses report failure without exposing SQL or credentials. Check the private PHP log and ledger when startup fails.

For the private website configuration, add:

```php
define('ATTAIE_SCHEMA_ENABLED', true);
define('ATTAIE_SCHEMA_DATABASE', 'EXACT_V2_WEBSITE_DATABASE');
define('ATTAIE_SCHEMA_V2_CONFIRMED', true);
define('ATTAIE_SCHEMA_BOOTSTRAP', '/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php');
define('ATTAIE_SCHEMA_OTHER_DOCUMENT_ROOTS', []); // Add any other hosted document roots.
define('SUBMISSION_SCHEMA_ENABLED', true);
define('SUBMISSION_SCHEMA_DATABASE', 'EXACT_V2_SUBMISSIONS_DATABASE');
define('SUBMISSION_SCHEMA_V2_CONFIRMED', true);
```

For the existing private staff configuration, add these array entries:

```php
'schema_updates' => [
    'enabled' => true,
    'database' => 'EXACT_V2_INTERNAL_CRM_DATABASE',
    'v2_confirmed' => true,
    'bootstrap' => '/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php',
],
'submission_schema_updates' => [
    'enabled' => true,
    'database' => 'EXACT_V2_SUBMISSIONS_DATABASE',
    'v2_confirmed' => true,
    'bootstrap' => '/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php',
],
```

For private `customer/config.php`, add the same `schema_updates` array with the **customer** database name. Configure all additional web roots through the service's existing `other_document_roots` setting. The website adapter also checks Apache's document and context document roots.

Unset or disabled settings retain the manual SQL workflow. `ATTAIE_MANUAL_SCHEMA` remains compatible with older packaged configuration; automatic mode now requires the separate explicit `ATTAIE_SCHEMA_ENABLED` opt-in. Old filesystem `.migrated` markers do not control the new runner. Legacy silent DDL and data rewrites have been removed from public bootstrap.

## What later uploads do

The private catalog contains reviewed table, column, index, constraint and system-default definitions. Future schema releases must update and validate this catalog before packaging. Runtime never scans arbitrary SQL files or invents schema changes from application queries.

The runner checks the exact selected database and its service role, serializes first requests with a database named lock, and records checksums and step status in `attaie_schema_migrations`. A completed catalog has a release record for later requests. Missing compatible definitions and reviewed defaults are added. Existing business records, configured settings and account mappings are preserved. Fresh catalogs contain no property listings or staff/customer accounts.

Changing an already recorded definition, removing applied history, converting incompatible column types, changing business roles or backfilling business data requires an explicit reviewed migration. The additive runner fails rather than guessing. Review catalog changes and test both fresh and existing installations; adding a historical SQL file alone does not register an automatic upgrade.

## Failure diagnosis and recovery

MySQL DDL can commit before an error. A database transaction cannot undo a partially applied schema update. Backups and an inspected forward repair are required.

- A failed startup blocks dependent service work. Inspect the private PHP error log, then read `migration_key`, `status`, `attempts`, `updated_at` and `error_code` from `attaie_schema_migrations` in the **verified V2 database**. Keep this evidence private.
- A lock timeout means another request may still be updating. Let that request finish, inspect its result and retry. Do not remove locks or ledger rows to force progress.
- For a failed step, compare its actual table/column/index with the shipped catalog. Correct the concrete cause in a disposable rehearsal first, then apply the approved repair. Successful prior steps remain recorded; retry inspects interrupted operations.
- A changed checksum requires restoring matching reviewed history or preparing a specific migration. Do not edit checksums, delete the ledger, or import fresh-install SQL over existing records.
- Disabling automatic mode stops future automatic work; it does not undo completed DDL. Restore matching source/schema backups together if a rollback is required. Preserve new records and uploaded files when deciding how to recover.

Fresh and missing-only manual SQL remains outside the document root for recovery/reference. Historical role transformations and optional data backfills retain their separate review requirements. A generated package or passing local fixture does not establish hosted installation, host permissions or real authenticated acceptance.
