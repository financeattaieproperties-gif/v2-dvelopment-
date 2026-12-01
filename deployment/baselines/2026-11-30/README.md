# Deployment baseline: 2026-11-30

Source commit: `2eac752f584f05e6f79499b610a78763c689cb15`. Repository configuration and SQL snapshot; hosted configuration and installed database state were not accessed.

Read the [compatibility guide](../../../docs/deployment/compatibility.md). `files/` mirrors safe source inputs. `database/fresh/` contains four separate fresh-install scripts assembled in the current packager order. Keep this entire reference folder outside every web root. Use only reviewed missing migrations for an existing database.

`manifest.json` records source paths, normalized SHA-256 digests, database composition, upgrade order, exclusions, and the known customer private-path mismatch. `schema-inventory.json` indexes declared tables; full SQL preserves their definitions and changes. No account seed script, private configuration, environment secrets, or business-data export is included.

Run `node scripts/check-deployment-baseline.mjs` from the repository root. Preserve this dated snapshot when adding the next one.
