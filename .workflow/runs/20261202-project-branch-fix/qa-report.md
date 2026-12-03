# Independent QA — project controls

Date: 2026-12-02. Owner-confirmed deployed origin: **https://attaieproperties.com**.

**Scoped local source and update-packet verdict: PASS.** No open scoped P1/P2 findings remain. Hosted installation, installed-schema compatibility, live Firebase behavior, and hosted test-data cleanup remain **unverified**. No hosted access or mutation occurred during this review.

## Exact candidate

- Candidate SHA-256: `87236dbd1ad65bf4c6ebaa7619b24f8f9f1fbb4ad5acb8b03a3ca46c8ff654ed`.
- Manifest: `.workflow/runs/20261202-project-branch-fix/candidate-manifest.json`.
- Independently verified all **299 source hashes**, **35 artifact hashes**, and the aggregate SHA-256 of `JSON.stringify({files,builtFiles})`.
- Source commit: `089c78707d084bad02e7ab9acf1aa03f384bd29b` plus manifested working-tree inputs. This is not a clean committed release or a hosted backup.
- Reviewed update directory: `releases/attaie-project-controls-update-20261202-r2`.

## Requirement coverage

| Requirement | Local result | Independent evidence |
| --- | --- | --- |
| Selected branch matches submitted active branch ID | PASS | Real-component Chrome checks cover stale stored ID after branch-list replacement, numeric-string IDs, inactive options, and no-active-branch draft preservation. Unavailable selections show a prompt and do not reach the save callback. |
| Typical-unit quantities calculate automatically | PASS | Three focused tests and a Chrome flow verify two source units across two corridors, selected targets, totals 2 → 4 → 6, and agreement with generated copies. |
| Quantity changes preserve original records and require confirmation | PASS | Source/target/layout changes invalidate pending copies; invalid/VIP/roof/duplex/duplicate selections advertise no additions; Confirm remains explicit and original unit IDs survive. No automatic database save occurs. |
| CEO-only project deletion | PASS | Actual PHP HTTP and database tests cover role/permission checks, current authorization before cached retries, exact confirmation code, version checks, and atomic deletion of unused inventory only. |
| Protect business records and stored files | PASS within tested schema | Reserved/sold inventory, leads and property claims, referrals, contracts/payments, project parties, engineering work, preparation history, and unknown dependency cases block deletion. Cover files and audit history remain. |
| Concurrent lead creation cannot leave dangling project/unit references | PASS | Final database suite uses child PHP processes and confirmed lock waits in both ordering directions: a committed lead blocks deletion; a committed deletion makes later property resolution fail. |
| Deletion cannot erase another project draft | PASS | Independent adverse browser reproduction first failed; final native controls, handler guard, and editor revision guard prevent that interleaving. A deferred final Chrome case also passes. |
| Preserve existing installation and database schema | PASS for packet boundaries | Public overlay contains three dashboard folders only; eight private PHP files match source. No configuration, database migration, fresh schema, account seed, upload, or stored-data replacement appears in either upload ZIP. |

The branch regression establishes a client-side failure matching the reported symptom. It does not establish that this was the only cause on the uninspected hosted installation.

## Independent executions

- `staff-service/tests/project-deletion-database.php`: **68 assertions passed** on the final backend, including actual concurrency and rollback checks. It creates and drops guarded fictional databases on loopback MariaDB.
- `node staff-service/tests/project-deletion-http.mjs`: **28 assertions passed** through actual local PHP handlers. Covers methods, authentication, origin, CSRF, roles, permissions, confirmation, version, reference protection, and idempotent retry.
- `node --test tests/staff/browser/editor-project.mjs`: **15 Chrome component flows passed** on final frontend source, including branch selection, optional sales assignments, existing Editor submission, quantity confirmation, CEO deletion, blocked retry, Manager visibility, narrow Dari RTL, and deferred-deletion draft preservation.
- `node --test tests/staff/domain/typical-quantity.test.mjs`: **three tests passed**.
- Independent cross-schema deletion probe: **62 assertions passed** after previously reproducing the unsafe cascade case.
- Independent alternate-key deletion probe: **66 assertions passed** after previously reproducing the unsafe cascade case.
- Independent original deferred-deletion entry-control probe: **one test passed** after repair. The original draft-erasure interleaving is now blocked; the final main-suite deferred case verifies recovery and a later new draft.
- `node scripts/check-deployment-baseline.mjs`: **PASS**, 107 saved files match `deployment/baselines/2026-12-02-project-controls`; no uncaptured SQL inputs.

The two independent database probes repeat earlier fixture assertions before their additional adverse cases; their counts are not additional unique behavioral tests.

## Findings repaired and retested

1. **P2 — cross-schema cascading history could be erased.** The initial generic dependency inspection only searched child tables in the CRM schema. A guarded second fixture schema with a cascading FK to `inv_projects` was missed, and deletion succeeded. Final metadata inspection includes visible child schemas referencing the current parent schema and fails closed on cross-schema dependencies, without reading or deleting the other application's records. Independent red/green probe and final regressions pass.
2. **P2 — alternate-key cascading history could be erased.** The initial guard assumed every dependency referenced the parent's numeric `id`. A child referencing `inv_projects(code)` bypassed the numeric predicate. Final inspection includes `REFERENCED_COLUMN_NAME` and fails closed for non-ID dependencies before applying allowed-child exceptions. Project-code and unit-serial regressions and the independent red/green probe pass.
3. **P2 — delayed deletion could clear a newly opened draft.** While an edited project's deletion was pending, the top editor button could close the form and start another draft. Completion captured the earlier editing state and cleared the new draft. An independent delayed-fixture test reproduced the disappearance. Final controls/handlers block competing entry and save actions, and a revision check prevents stale completion from clearing a different editor. Final adverse and main-suite cases pass.

No product implementation was edited by this reviewer. Only QA evidence and this report were written.

## Update archive inspection

| Archive | Entries | Bytes | SHA-256 |
| --- | ---: | ---: | --- |
| `UPDATE-PROJECT-DASHBOARDS.zip` | 24 | 4,051,946 | `240f812ab563cc1036e5929ca7d2c8f4d01b2b2727fc6745126797b9652d4ba7` |
| `UPDATE-PRIVATE-STAFF-SRC.zip` | 8 | 38,406 | `7dd94976ec67dd6473856114ca72b1665e45d37e6de1d7f1652ece19ff7c5b10` |

Independent checks passed ZIP CRC, unique safe paths, exact member sets, every member's bytes against the reviewed artifact tree, and public/private allowlists. Public files are restricted to `ceo/`, `dashboard/`, and `management/` index/assets. Private runtime files match current PHP source exactly. All three compiled bundles contain the new quantity and typed-delete controls and lack inspected retired preview/fixture markers.

The three unchanged private-dependency reference hashes match source. The read-only schema check contains **six SELECT-only metadata statements**. Guide preserves current connections, UIDs, configuration, uploads and unrelated files; explains the conditional existing prerequisites and unused-project deletion rule; and supplies matched-code rollback instructions. It explicitly supplies no schema-changing SQL and makes no hosted deployment or cleanup claim.

The root will create an outer convenience archive and copy this report/checksums after this review. Those later additions are outside the frozen 35-artifact review until checked separately.

## Root-reported evidence and limits

Root reports a final rerun of 123/123 Node/deployment regressions on the frozen frontend (`node-regressions-final.log`), final focused quantity/deployment checks, staff TypeScript, eight packaged PHP syntax checks, and three fresh dashboard builds. This reviewer inspected the final builder's exit-0 record and build log, including staff TypeScript and all three role builds. Those root executions remain separate from the independent commands listed above.

Chrome tests use real React components with isolated fictional transport, not a full hosted authenticated journey. Database checks used guarded disposable databases on local MariaDB 11.4.4 with PHP 8.3; fixtures were removed by their harnesses. Native wrappers, the actual hosting engine/privileges, live Firebase, broad accessibility/performance coverage, and real production account behavior were not verified. No zero-risk guarantee or deployment authorization is implied.
