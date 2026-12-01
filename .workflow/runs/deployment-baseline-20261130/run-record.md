# Development run record: deployment baseline

- Run ID / date: deployment-baseline-20261130 / 2026-11-30.
- Mode / scope: RAPID / bounded documentation and read-only tooling.
- Owner / approval boundaries: owner requested saving current deployment configuration and database schema for future feature alignment. No server login, deployment, SQL execution, private credential read, or global memory edit.
- Baseline commit / dirty state: `2eac752f584f05e6f79499b610a78763c689cb15`; unrelated customer Android build/debug, gallery preview, and output files preserved.
- Candidate: `deployment/baselines/2026-11-30/manifest.json`; SHA-256 `fb4563fa4bb485aa05dc756e34556d5320e657cef96956037796589289b212cb`.
- Environment: existing Windows/PowerShell checkout and Node.js; local filesystem verification only.
- Acceptance criteria: preserve safe current inputs and exact schema composition; record database/configuration boundaries; make future agents load the reference; detect drift without mutating source or databases.

## Capability and decisions

- Applied Fullstack Development (rapid scope), Writing for Agents, and Verification Before Completion. Used local shell, Git metadata, filesystem snapshots and Node.js checks. No subagent or independent QA was invoked for this bounded documentation/tooling task.
- Captured 75 tracked, unchanged deployment/configuration/schema source files from the baseline commit. Stored four assembled fresh-install SQL files and one schema inventory: 80 checksummed files total.
- Kept website, internal CRM, submissions and customer schemas separate. Exact fresh order comes from the current manual packager. Preserved legacy/reference SQL and existing PHP DDL sources separately from the fresh composition.
- Captured example/public configuration only. Excluded private `.env.local`, real `db.php`/`config.php`/`paths.php`, business records, and the all-staff-user seed script. Role/status/permission/branch schema seeds remain as supplied by the source.
- Recorded the customer pointer mismatch: the path template names `customer-service/` and `customer-config.php`; generated private output uses `customer/` and `customer/config.php`. The compatibility guide specifies manual path alignment. Runtime and hosted files were not changed.

## Phase and gate log

| Phase | Result | Evidence |
| --- | --- | --- |
| Discover / contract | PASS | Read current AGENTS, deployment instructions, packaging script, templates, schema/migration inputs and dirty state |
| Preserve / document | PASS | Dated snapshot, manifest, inventory, compatibility guide, CURRENT-BASELINE pointer and AGENTS trigger |
| Tool verification | PASS | Exact snapshot/source check; eight synthetic drift/normalization cases; fresh SQL composition and packager order checked |
| Product/UI/database execution | N/A | Application behavior and installed databases unchanged |
| Independent QA / hosted acceptance | N/A | No release candidate, hosted inspection, or deployment requested; developer checks only |

## Tests

| Command or check | Result |
| --- | --- |
| `node scripts/check-deployment-baseline.mjs` | PASS: 80 saved files match, no uncaptured SQL inputs |
| `node scripts/package-dashboard-completion.mjs --audit-source` | PASS: empty catalog, required PHP/service files, separated schema inputs; no build/package/upload performed |
| `node --check scripts/check-deployment-baseline.mjs` | PASS |
| Synthetic fixture checks | 8/8: clean, CRLF tolerance, changed source, changed snapshot, new migration, missing source, missing snapshot, restored clean |
| Fresh composition | Every fresh source included; internal CRM order equals packager `freshInternal` |
| Credential boundary | Selected tracked sources only; no private credential-file paths or private-key/token markers; no private file read |
| Git ignore coverage | All 80 snapshot artifacts available to version control; none ignored |

## Handoff

- Saved `deployment/CURRENT-BASELINE.json`, `deployment/baselines/2026-11-30/`, `docs/deployment/compatibility.md`, `scripts/check-deployment-baseline.mjs`, this record, and a short required reference in root `AGENTS.md`.
- DEV_READY for the requested repository baseline and drift checker. Existing application test/build evidence remains separate from this task.
- Future feature work starts with the compatibility guide and baseline check. Intentional deployment changes require reviewed upgrade/fresh paths and a new dated reference, preserving the original.
- Hosted credentials/configuration and installed schema versions were not collected. A cPanel private configuration backup and schema-only export require separate verified hosting access. No hosted readiness or installed-state claim is made.
- Saved locally; this task did not commit, push, deploy, import SQL, or modify global memory.
