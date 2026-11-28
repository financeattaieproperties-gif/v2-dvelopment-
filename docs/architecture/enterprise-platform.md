# Attaie Properties — permanent enterprise platform
Status: approved target; incremental migration. V2 testing only. Existing V1 production is protected by root AGENTS.md.

## Decisions
- One repository, route-based independently deployable applications, shared versioned packages, existing PHP/MySQL services and Firebase identity. No framework rewrite or microservice migration during launch.
- Keep existing routes and live workflows. Existing Apache .htaccess is the gateway; do not require Nginx or SSH on cPanel. New gateway routes are introduced only when their applications are verified.
- Existing staff session endpoint returns a MySQL-backed active role. A universal staff portal will use that identity, not a role picker or URL-provided role. Staff role routing is not authorization; every API must validate actor, permission, branch/ownership and status. Website-admin auth and customer identity migration are separate work, not automatically granted staff access.
- Preserve existing database isolation (website, CRM, submissions) and private server configuration; one logical platform does not require merging databases. Use additive migrations and backward-compatible contracts. No secrets or SQL in frontend artifacts.
- Each app eventually owns its source, tests, AGENTS.md and release pipeline. Shared code belongs in versioned packages. Existing apps/staff currently houses multiple workspaces, so the pilot separates packaging before extracting source.
- Keep desktop/Android apps until replacement workflows pass acceptance. Existing customer-android is not removed. PR #2 landing redesign is separate and not included.
- Retired internal roles must not be silently reintroduced. HR currently belongs to management; separate HR/finance employee/customer roles need explicit backend permissions and migration before independent access.

## First release slice: CEO
`npm ci` at root then `node apps/ceo/build.mjs`. This invokes Vite for the existing CEO entry with /ceo/ base, disables preview, writes a unique .enterprise-ceo-* directory, and emits a SHA-256 manifest. It does not run root npm run build, regenerate sibling panels, or copy backend files. Build requires valid public Firebase client configuration for real sign-in. The output is NOT a production deployment.

## Manual deployment and rollback
Only after CI and staging acceptance: confirm the V2 testing document root, archive the current /ceo directory, check release manifest and asset paths, upload only web/ contents to /ceo/ including .htaccess. Do not upload manifest, secrets, root files or other panels. Prefer versioned directories and atomic directory/pointer switch if the host supports it; otherwise use a scheduled maintenance window and verified backup. Keep old hashed assets until existing sessions expire. Verify CEO login, authorized workflows, direct URL refresh, unauthorized role denial and unchanged sibling checksums. Roll back only CEO files to the prior verified artifact. No automated live deployment is authorized.

## Acceptance ledger
| Item | Status |
| --- | --- |
| Existing routes, role contracts, cPanel build inspected | Inspected |
| App ownership/route manifest | Added |
| CEO isolated packaging | Source added; build pending |
| Staff route helper / unit tests | Source added; execution pending |
| Universal portal | Pending |
| Customer/admin auth migration | Pending |
| All panels' independent source & release boundaries | Pending |
| Cross-role and CRM E2E, hosted V2 upload, rollback rehearsal | Pending |
| Production V1 or main domain cutover | Not authorized |

Next: run isolated CEO build and tests; verify staging artifact and rollback, then extract CEO source and establish remaining release entry points. Add unified login using existing staff session after contract review. Test staff/call-center/finance workflows before any production cutover.
