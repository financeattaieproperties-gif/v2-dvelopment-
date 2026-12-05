# Schema runner implementation and verification

Date: 2026-12-05. Scope: local V2 development only. No hosted connection, private configuration read, deployment, commit, push, or V1 operation occurred. Existing unrelated changes were preserved.

## Files owned

- `shared/schema/SchemaManager.php`
- `shared/schema/bootstrap.php`
- `shared/schema/catalog.json`
- `scripts/generate-schema-catalog.php`
- `tests/schema/runner.php`

The catalog contains 88 tables: website 24, internal CRM 47, submissions 4, customer 13. Its 134 reviewed defaults belong only to allowlisted system/SEO tables. Business catalogs and accounts are not seeded.

## Corrections

- Recover an interruption between ledger creation and binding insertion only when the ledger is completely empty, after exact database-name/V2 confirmation and lock acquisition. Nonempty unbound history or changed bindings still fail.
- Reject primary/natural identity conflicts in system defaults. A configured branch with a colliding ID/code is preserved and blocks automatic seeding rather than binding later defaults to the wrong identity.
- Preserve and inspect each source table's actual collation, including historical `utf8mb4_general_ci` tables. Inspect reviewed column collations and reject incompatible engines/types/nullability/defaults/indexes/foreign keys.
- Remove the MariaDB-only transaction-state variable. PDO uses its transaction API; mysqli uses a random savepoint probe that neither starts nor commits a transaction. Tests prove caller writes remain rollbackable.
- Normalize MariaDB's quoted string-default metadata when comparing with MySQL-style metadata. Actual MySQL engine acceptance remains unverified.
- Capture column/table collations in the generator. Sort system defaults by primary key and replace `installed_at` timestamps with the runtime timestamp marker, alongside other generated timestamps.

An intermediate full run failed at `cc_calls.customer_phone` after strict collation checking exposed the original runner's hardcoded table collation. The final catalog/runner preserve the source table collation and the subsequent full run passed.

## Executed evidence

Runtime: PHP 8.3 with `pdo_mysql` and `mysqli`; MariaDB 11.4.4 on `127.0.0.1:3398`. Only random `attaie_v2_schema_test_*` and `attaie_v2_schema_build_*` databases were used and removed by fixture cleanup. The shared disposable server was left running for other reviewers.

Common PHP arguments:

```powershell
$env:ATTAIE_SCHEMA_FIXTURE='1'
$env:ATTAIE_SCHEMA_TEST_PORT='3398'
php -d extension_dir='C:/Users/RoheenAhmadi/AppData/Local/Microsoft/WinGet/Packages/PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe/ext' -d extension=pdo_mysql -d extension=mysqli tests/schema/runner.php
```

- Initial full suite: 119 assertions passed on the inherited implementation.
- Final product full suite: exit 0, **146 assertions passed**, covering installation/replay of all four schemas, PDO and mysqli replay, system defaults, empty business/account catalogs, preservation, wrong-target/role rejection, checksums, failed step recording, locking, interrupted-ledger/DDL recovery, transaction safety and incompatible schema rejection.
- Added four test-only assertions afterward for actual failed unique-index DDL followed by data repair and same-checksum retry. Final focused execution with `ATTAIE_SCHEMA_TEST_FOCUSED=1`: exit 0, **23 assertions passed**. Nineteen overlap the full run; combined coverage is 150 distinct assertions.
- `php -l` passed for manager, shared bootstrap, generator and runner tests after final changes.
- Scoped `git diff --check` passed.
- Catalog generation executed successfully on four isolated local schemas. The subsequent table-collation field was derived from each already generated `SHOW CREATE TABLE` tail; the generator now captures the identical field directly. A second full regeneration was not executed after that small generator change.

## Final product hashes

- `SchemaManager.php`: `DBAFF30CB2F36E8097EA420338A7244D93CC5144ABAC4B7F20A32E9E1A6BB508`
- `catalog.json`: `45DEC7FCC29F90498B40F3961DF0BB8C714E12E747EF47E6010ACB3DB3C2B080`
- `generate-schema-catalog.php`: `5B99DE74DCBAEEEE1875E4E4660056F024FACC9292A0464CB5B0E73511730EB1`
- Final `runner.php`: `FDF5F3F3DB070B1817436EB5411D259D2CDFF6F00C1C7B18A6A94CEC3A340BF7`

This is developer evidence. Independent QA, service bootstrap integration, packaging, baseline capture and hosted engine/permissions are separate gates owned by the parent workflow. No hosted or MySQL-engine acceptance is claimed.
