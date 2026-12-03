# Internal project controls — 2026-12-02

These changes extend the existing staff inventory workflow. They require no new SQL schema, connection, credential, Firebase mapping or storage-path change. No hosted database has been modified by implementation or verification.

## Branch selection

The project wizard accepts only currently listed active branches with positive numeric IDs. Numeric-string IDs/active flags from PHP are normalized. If a previously selected ID disappears from the active branch list, the native select displays an explicit selection prompt; it cannot display another branch while submitting the old ID. Save returns to the branch field and preserves the draft. The existing server-side active-branch check remains authoritative.

The reproduced defect used a refreshed branch list: the browser displayed Main Branch ID 7, while React state and the request retained ID 1. The local Chrome regression covers this mismatch. Hosted occurrence has not been inspected.

## Typical-unit quantities

The wizard displays live ordinary source units per floor, selected eligible target floors, additional units and resulting project total. The calculation follows the same numbering/copy validation as the existing typical-floor operation. Copies are reviewed and confirmed into the draft before the project is saved; displaying a count does not create database records. VIP/roof exceptions, duplex units and duplicate unit identifiers must not be presented as valid ordinary-floor copies. Existing unit IDs remain intact.

## CEO-only deletion

`DELETE /staff-api/v1/inventory/projects/{id}` uses the existing authenticated staff session, CSRF token and `Idempotency-Key` header. Request:

```json
{ "version": 3, "confirmationCode": "PROJECT-CODE" }
```

Success:

```json
{ "data": { "id": 42, "deleted": true } }
```

Only a currently active CEO with `inventory.manage` may delete. Current role, authorization version and permission are rechecked inside the transaction before cached idempotent replies. Other roles cannot gain access by changing client fields. Wrong methods are rejected; existing CORS handling includes DELETE.

Deletion requires an exact code confirmation and current project version. Only unused draft/pre-sale projects with available units are eligible. Reserved/sold units, legacy or current lead/property references, referrals, handoffs, contracts, project preparation, engineering work, sellers, construction-company records and other foreign-key business dependencies block deletion. Cross-database and alternate-key foreign-key dependencies also block deletion to prevent unreviewed cascades. Schema/permission uncertainty fails closed rather than creating or changing schema.

The transaction removes only the eligible project's agent links, uncommitted units and project row, and retains an `inventory.deleted` audit event. Private files and unrelated records are preserved. Parent/unit locks are coordinated with property-claim validation so concurrent lead creation cannot leave dangling references.

Expected errors: 403 for role/access denial; 404 for missing project; 409 for stale version or linked history; 422 for invalid version/confirmation. A failed deletion rolls back. The UI requires typed code, disables duplicate submission and preserves the confirmation/error for retry with the same request key. It removes the card only after confirmed server success.

This endpoint controls internal inventory. It does not cascade into the separate public website catalog, submissions database, customer database, Firebase users or private storage. Public publication remains a separate Website Admin workflow.

## Update boundary

Deploy matching CEO-capable dashboard bundles and staff PHP together, including `ProjectDeletion.php` and the updated `LeadPropertyClaims.php`. Preserve existing private configuration, database connections, unchanged PHP dependencies and all stored files. Existing prerequisites from earlier releases remain prerequisites; this feature adds no migration. Packaging and local tests are not proof of hosted installation or hosted test-data deletion.
