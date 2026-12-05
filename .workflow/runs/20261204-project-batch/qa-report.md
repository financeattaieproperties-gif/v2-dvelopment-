# Independent QA: project batch and automatic schema

Final supplemental developer check: catalog generation was reproduced into a separate output after the final source change. Its bytes match the frozen runtime catalog exactly, SHA256 `45dec7fcc29f90498b40f3961df0bb8c714e12e747ef47e6010acb3db3c2b080`. The candidate source and package remain unchanged. This resolves the pending generator addendum below.

Reviewer: fresh `/root/independent_qa` agent, separate from implementers. Local V2 only; no hosted application, credentials or real business data accessed. Product files are read-only for this reviewer.

## Candidate and verdict

**PASS for the scoped local V2 candidate.** No unresolved critical/high defects remain. All independently reproduced product defects are fixed and retested. Hosted acceptance and deployment remain unverified.

Final source candidate: `b9bef4bb22fb8997c58974d78be052cd81bcba7254da41901b309b99e9cc2e58`, covering 130 inputs in `candidate-manifest.json`. Reviewer independently recomputed every normalized file hash and the aggregate: zero mismatches. Root confirmed this digest remains final after the bootstrap tests. The unrelated Android and admin entrypoint changes are outside this verdict.

Selected reference: `deployment/baselines/2026-12-05-project-batch-schema`. Independent baseline check passed for 123 saved inputs. Previous dated references remain preserved.

Generated local staging package: `releases/manual-staging-dashboard-completion-20261205-project-batch-schema`, explicitly targeting `https://website.attaieproperties.com`. No upload, import or hosted verification is recorded in its build status. This is not a main-domain deployment instruction.

## Independently executed checks

| Requirement | Result | Evidence |
| --- | --- | --- |
| Website Admin authentication and CSRF | Passed | Real PHP/MariaDB HTTP fixture rejects unauthenticated and missing-CSRF requests. |
| Multi-row create and append, existing records preserved | Passed | `node tests/website/project-batch-http.mjs`, 66 assertions total. |
| Invalid/duplicate batch rejection and transaction rollback | Passed | Same real HTTP fixture, including late insert failures on create/update and non-InnoDB refusal. |
| Existing callers and legacy media fallback | Passed | Same HTTP fixture. |
| Frontend create, append, error retention, double-save prevention, media/table edit consistency | Passed | `node --test tests/admin/project-batch.browser.mjs`, seven Chromium fixture flows. Transport is intercepted; these are not hosted authenticated journeys. |
| Narrow Dari layout and table overflow | Passed at 390px | Chromium fixture checks RTL attributes, document width and horizontal table scrolling. Reviewer also viewed `test-results/project-batch/desktop.png` and `dari-mobile.png`: controls remain readable, Dari text renders correctly, overflow stays in the table. |
| Representative viewport and keyboard spot checks | Passed at 375/768/1024/1440px | Independent transient Chromium harness used the same real form fixture, verified no page overflow, focused the table region, and tabbed into the unit-number and title controls at each width. |
| Website legacy updater removal and explicit runner wiring | Passed, source contract | `node --test tests/schema/website-bootstrap.test.mjs tests/deployment/manual-staging-contract.test.mjs`, 11 tests. |
| Actual service startup and disabled manual mode | Passed, developer execution reviewed | Root confirmed final `tests/schema/bootstrap-integration.php` exit 0, 14 assertions on five disposable local databases. Covers actual public bootstrap/mysqli install, disabled no-query mode, staff/customer/submission PDO hooks and private-root rejection. Reviewer checked the final source/test wiring; this execution is developer evidence, distinct from the independently executed runner tests. |
| Private schema packaging dependency and leak checks | Passed, synthetic package fixtures | Same 11-test run; full generated release output remains a separate check. |
| Generated package contract, bytes and archive contents | Passed independently | Output contract requires 34 public/14 private dependencies. All 306 manifest file sizes and raw SHA-256 hashes match. Public archive's 252 entries and private archive's 31 entries match generated files byte-for-byte. Private archive uses the intended `attaie-v2-private/` prefix. |
| Saving while a blueprint upload is pending | Passed after fix | Initially reproduced lost media association. Independent rerun of all seven Chromium flows confirms Save/Add disabled, programmatic submit sends no request, newer edits survive and completed blueprint enters payload. |
| Schema target guards, retry/checksum, concurrency and four-database installation | Passed after fixes | Independent final full `tests/schema/runner.php`: 146 assertions, exit 0. Independent final focused run: 23 assertions, exit 0; 150 unique assertions total because 19 focused cases overlap. Tests cover all four local fresh schemas, PDO/mysqli, record preservation, defaults, role/name guards, incompatible definitions, interrupted operations, locks and same-checksum failed-DDL recovery. |
| Hosted database engine, privileges, cPanel paths, Firebase and real shell acceptance | Not tested | Outside authorized local scope. |

Commands first attempted in sandbox could not execute PHP (`EPERM`); the authorized retry of the real HTTP fixture passed. An exploratory browser probe timed out waiting for a nonexistent upload label; the deterministic held-route reproduction above succeeded afterward. The first private-ZIP byte check used an incorrect source mapping that retained the archive's intended outer directory; the corrected mapping passed all 31 entries. These harness failures are not treated as product defects or passing product evidence.

## Findings returned to development

1. **High, resolved: project save can race a pending blueprint upload.** Start a pending property, open Media and details, select a blueprint, hold its upload response, then save the project. The initial request dispatched without the technical-plan URL. The fix tracks shared image-upload activity and blocks both UI and programmatic save until completion. Independently reran seven Chromium flows after the fix; all pass, including retained newer row edits and the final blueprint URL.
2. **Important, resolved: interrupted ledger creation cannot resume on initial runner.** A crash after `CREATE attaie_schema_migrations` but before recording `@binding` left an empty ledger rejected on retry. Recovery now accepts only a wholly empty ledger under the verified database lock and exact name/role binding. Independent final real-database tests pass, including this recovery and same-checksum retries after failed unique-index DDL.
3. **High, resolved: fresh Internal CRM schema fails its own collation comparison.** The generated catalog retained historical tables' `utf8mb4_general_ci` column metadata while initial runtime table creation used a blanket `utf8mb4_unicode_ci` default. Independent real-database execution reproduced the failure at `cc_calls.customer_phone`. Generator and runner now retain/use reviewed per-table collations; independent final installation of all four schemas passes.

## Additional developer evidence and scope limits

Developer reports/logs record five frontend validation tests, admin TypeScript/build, PHP lint, 130 staff domain/packaging regressions and a complete isolated staging package build. The reviewer independently checked the resulting package and archives, rather than claiming to have independently repeated every build target. Final generator reproducibility is an additional developer check running into a separate output; any mismatch requires an addendum and invalidates this verdict until resolved. Runtime installation from the frozen catalog already passed independently for all four database roles.

No Android changes, unrelated admin startup edits, hosted cleanup or deployment were reviewed. No performance budget was supplied; no load or host latency claim is made. Browser fixtures and spot checks use Chromium at 375/390/768/1024/1280/1440px. Full keyboard traversal and automated contrast scanning were not exercised; the narrow keyboard spot check covers reaching editable table controls. Existing fixtures cover local HTTP contracts and isolated real React form behavior. They do not prove cross-browser, native wrapper, hosted configuration or production acceptance. Actual MySQL-engine behavior, hosting privileges and private account paths remain unverified; all database executions used local MariaDB 11.4.4 with fictional disposable schemas.
