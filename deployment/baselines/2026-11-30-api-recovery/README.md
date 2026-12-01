# V2 API recovery deployment baseline

Captured 2026-11-30 America/Los_Angeles from commit 2eac752f584f05e6f79499b610a78763c689cb15 plus local packaging fixes. Previous baseline deployment/baselines/2026-11-30 is unchanged.

Customer paths now align with private/customer. Website API dependencies and existing receipt upgrade are required in the package. Fresh SQL is unchanged; the inventory excludes comment-only matches. No private configuration, records, hosted schema, or cPanel root was accessed.

Read docs/deployment/compatibility.md and docs/deployment/v2-listing-api-recovery.md. Existing databases require preflight and missing-only upgrades, never fresh imports.
