# Attaie V2 session checkpoint — 2026-12-02

Current deployed URL: **https://attaieproperties.com**, explicitly corrected by the owner. Do not assume the previous testing subdomain. Verify the actual application and database identity before hosted changes. No upload, deployment, commit, or push was performed.

## Implemented locally

- Admin/CEO project creation supports no sales agents or sales leader. The existing Edit action assigns them later while preserving project/unit IDs and sold inventory.
- Editor has a direct website submission form alongside the original production workflow. It requires an explicit channel and five owned photos, uses durable idempotent delivery, and enters Website Admin review as Submitted. Public publication still requires the existing Website Admin approval.
- Runtime preview users/data and fake PHP success/authentication fallbacks were removed. Test fixtures remain isolated under tests. Synthetic offline records are removed or quarantined without discarding genuine work. Storage failures block unsafe replay. The retired URL role lens was removed.
- Eleven local dashboard outputs were refreshed (nine staff roles, Admin and customer). The final nine staff bundles include role-lens removal. Prior generated outputs were preserved outside public in the run folder.

## Verification

Run evidence: `.workflow/runs/20261202-editor-project-cleanup/`.

- 120 Node domain/deployment tests passed before the final role-lens-only delta; the affected 13 tests passed again after that delta.
- 42 disposable database assertions and 35 PHP HTTP assertions passed, including branch/role/photo ownership, durable retry and later team assignment.
- Six isolated Chrome component flows passed, including narrow Dari RTL. These are component-fixture checks, not hosted authenticated journeys.
- Staff TypeScript passed after the final delta. Earlier checks covered the other TypeScript projects and 29 contract tests.
- All 12 build targets completed: nine staff dashboards, Admin, customer and isolated public website. The final nine staff rebuilds completed and their active output bases and absence of the old role switcher were checked. PowerShell treated Vite chunk-size warnings on stderr as NativeCommandError; the log records all nine builds and local activation finishing.
- Baseline check passed for 100 saved inputs. Main-domain source packaging audit and diff whitespace check passed.
- Four fresh schemas rehearsed in disposable local databases: website 24 tables, internal CRM 47, submissions 4, customer 13. No hosted schema was inspected.

Final source/build candidate: `ae4cc9839e07228a0e8218c9d87bf95992a04152e4e791dcfc42554d54bad3d3` (212 source files and 106 active build files). See `candidate-manifest.json` and independent `qa-report.md` in the run folder.

Current dated reference: `deployment/baselines/2026-12-02-editor-project-cleanup`, selected by `deployment/CURRENT-BASELINE.json`. Earlier dated references are preserved. Current feature needs no new schema migration; prior task-exchange migration 120 remains part of fresh/upgrade inputs.

## Outstanding work — hosted cleanup is blocked

User explicitly authorized deleting positively identified test records and test users from both local dashboards and the hosted application. Preserve real accounts and business records. Computer Use refused access to the existing Google Chrome window with “Computer Use was not approved to use Google Chrome.” No hosted records were inspected or deleted. Do not bypass that denial through cookies or another automation channel.

Next: regain authorized Chrome access, verify the actual main-domain database/application identity, audit exact synthetic record IDs and relationships using the read-only queries under `hosted-audit/`, then delete only confirmed test identities/data. Preserve real users, business records, and owner bootstrap staff mappings. Verify all affected dashboards afterward. Those SQL files are audit queries, not deletion scripts.

No live Firebase, full authenticated shell, cPanel deployment, native wrapper, or hosted cleanup acceptance is claimed. Extensive unrelated working-tree changes predate this task; preserve them.

## Manual deployment packet prepared

Owner subsequently requested deployment preparation, SQL and guide. Complete local packet: releases/ATTAIE-DEPLOYMENT-2026-12-02.zip. Individual public/private/SQL archives and START-HERE.md are in releases/manual-production-dashboard-completion-20261202-release/. Read PACKAGE-QA.md and SHA256SUMS.txt there. New reference deployment/baselines/2026-12-02-main-domain-release aligns all Apache upload overrides500M/512M; previous baseline retained. No additional SQL change. Package builder exit0,12builds/fourtypechecks,77PHPsyntaxfiles,6deploymenttests, actual4freshschema imports on disposableMariaDB11.4.4, independentlocalarchiveQA PASS. Host/schema/Firebase/cleanup remain unverified; nothing uploaded. Final packet SHA256 ab6a67c863a931a4e99c0afa49717db0ac596b50bfb9142aae3702bd61417ec0.

## Owner narrowed deployment to incremental update

Owner wants only today changes added on top of current app, preserving existing database/app. Use releases/ATTAIE-TODAYS-UPDATE-2026-12-02.zip instead of earlier full-install packet. Instructions: releases/attaie-incremental-update-20261202/READ-ME-FIRST.md. Twooverlays:89public files (10dashboardbundles +2VaultPHP) and6private staffPHP. No rootwebsite/customer/config/pointers/routing/storage/freshSQL/accountseeds inuploadZIPs. Separateoptional120onlyifmissing; latestEditor/assignment changes neednoSQL. CurrentDB/UIDs/filespreserved; installedschema/unchangeddependencies require readonlycomparison. Incremental95fileQA PASS; finalouterZIP SHA256 e845ba1eee04a27b2a8d283e60b95de1991de2ca1d828fba69ffc2ce7774c5af. Nothinguploaded.

## Latest project-controls update

User added3requirements: MainBranchsaveerror, automatictypicalunitquantity, CEOprojectdelete. AllimplementedandindependentlylocalQA PASS, candidate87236dbd1ad65bf4c6ebaa7619b24f8f9f1fbb4ad5acb8b03a3ca46c8ff654ed. Latestpatch releases/ATTAIE-PROJECT-CONTROLS-UPDATE-2026-12-02.zip appliesonexistinginstallation/previousincrementalupdate:24publicfilesonlyceo/dashboard/management +8matchingprivatePHP, noSQLmigrationorconfig/datareplacement. Branchdesync redreproUIID7/payload1 fixed; totalslive; CEOtypedcode/versionDELETEonlyunuseddraft/presalewithbusinessdependencyblocksandconcurrencylocks; files/auditpreserved. ReadlatestpacketREAD-ME-FIRST.md andQA-REPORT.md. Baseline107selectedproject-controls;previoussaved. No serverchanges. OuterSHA256 2952d90e1997d3823d0f6092bf43bbfe5159d5e4a38a37c1216451224539413b.

## Latest completion - 2026-12-05: project batches and automatic schema

Resumed and completed the approved local work. Website Admin now saves a project with multiple pending properties atomically. Shared upload status prevents saving before media finishes. The private schema catalog/runner adds registered compatible tables, columns, indexes, constraints and missing system defaults on first service entry after explicit one-time V2 configuration opt-in. Existing private configurations retain manual mode; exact separate database names and V2 confirmation are required.

Final local candidate: b9bef4bb22fb8997c58974d78be052cd81bcba7254da41901b309b99e9cc2e58. Evidence and independent QA PASS: .workflow/runs/20261204-project-batch/qa-report.md and run-record.md. Verification: 150 distinct schema assertions, 14 actual service-bootstrap assertions, 66 PHP HTTP assertions, seven Chromium flows plus four viewport/keyboard checks, five validation tests, 130 regression tests, 11 deployment/source tests, PHP syntax/unit checks, four type checks and all 12 local build targets. Final catalog regeneration matched byte-for-byte.

New baseline deployment/baselines/2026-12-05-project-batch-schema matches 123 inputs; previous snapshots preserved. No fresh SQL composition change. Guide: docs/deployment/automatic-schema-updates.md. Full local STAGING packet: releases/manual-staging-dashboard-completion-20261205-project-batch-schema. It contains separate public/private ZIPs and SQL/reference materials outside the web root. It targets website.attaieproperties.com only; it is not a main-domain incremental overlay or deployment authorization.

Nothing uploaded, committed or pushed. Hosted target/engine/grants/authentication and actual installation remain unverified. Preserve unrelated Android/admin-entrypoint edits. Older hosted-cleanup work remains outside this completed scope.

## Owner-selected delivery - today changes only (2026-12-05)

Owner explicitly narrowed delivery to today's changes only. Use releases/ATTAIE-TODAYS-UPDATE-2026-12-05.zip, not the earlier full staging package. It is a 672132-byte outer packet containing separate nine-file public and six-file private overlays, exact upload destinations, optional one-time automatic-schema settings and no SQL/configuration/pointer/routing replacements. Existing app data and settings stay in place. Source candidate remains b9bef4bb22fb8997c58974d78be052cd81bcba7254da41901b309b99e9cc2e58. Packet SHA256 cdc8b332dc3b55475518b9a60604450aace5718a06d05b58317db0bfd005c55e. Nothing uploaded. Extract the outer archive locally and read READ-ME-FIRST.md.

## Uploaded update: Admin 403 investigation and local repair - 2026-12-05

The owner confirmed uploading the original packet and reported a 403 at attaieproperties.com/admin. The agent reproduced HTTP 403 on the new Admin JavaScript. Automated HTML requests received HTTP 406 across Admin and other pages; browser HTML status and server filesystem permissions remain unverified.

The original public ZIP has a confirmed packaging defect: all nine entries use mode 0600 without Unix regular-file metadata. The existing permission regression fails on that archive. New public-only repair: `releases/ATTAIE-ADMIN-403-REPAIR-2026-12-05.zip`, SHA256 `7687c80266834d6fd64eda8a3392343890cd6df355a4a18999f69d3d566ec9fe`, 598473 bytes. All nine contents remain identical to the original manifest; explicit Unix regular-file 0644 metadata now passes the regression. The baseline still passes for 123 inputs. The original dated packet remains preserved for diagnosis. Its original packaging script now writes correct public permission metadata; `scripts/repair-incremental-public-zip.py` creates the separately named repair without overwriting the source packet.

Instructions: `releases/ADMIN-403-REPAIR-READ-ME.md`. Upload/extract the repair at the existing main-domain document root, then verify file permissions 0644 and applicable directories 0755. Do not replace private configuration, routing or databases. No hosted changes were made by the agent. Waiting for owner repair upload and retest; if still denied, inspect the exact cPanel error-log entry. Do not claim the hosted issue is fixed until verified.

## Latest continuation — contracts, Finance and CEO design / GitHub checkpoint

Owner requested committing and pushing the current work so they can continue from mobile. Use branch `feature/customer-android-production-prep-20261128` on `origin`, repository `financeattaieproperties-gif/v2-dvelopment-`. The branch's existing upstream is authoritative for this checkpoint; the additional `december-v2` remote was not selected.

The requirements interview has settled Q1–Q36. The final owner correction is **USD ONLY** for every new scoped contract, payment, refund, expense, commission, funding record, account, report and export. Earlier AFN/EUR and exchange-rate proposals are superseded. Existing non-USD history must remain unchanged and separate; no conversion or deletion is authorized.

Read these files to resume:

1. `docs/superpowers/specs/2026-12-05-contracts-finance-ceo-consolidated-requirements.md` — current decision register and workflows.
2. `docs/superpowers/specs/2026-12-05-contracts-finance-ceo-design.md` — full written design, awaiting owner approval.
3. `docs/superpowers/specs/2026-12-05-contracts-finance-ceo-requirements.md` — complete interview and explicit currency override.
4. `.workflow/runs/20261205-contracts-finance-design/run-record.md` and `builder-review.md` — source facts and fresh-context design review.
5. `outputs/contract-system-analysis-20261205/CRM-HR-CONTRACTS-PROPOSAL.md` and extracted `reference/` — original ZIP feature comparison and source.

Next action: owner reviews the full design. On approval, invoke writing-plans and create the detailed implementation plan. The request to save/push is not design approval or authorization to implement/deploy. Do not repeat the settled business interview.

Design SHA-256: `0bbba35a7d2fb0fcd5f065203242c3f2cd2d01c238abc57f02c6e9a062418879`. A fresh builder reviewer found the customer-linking omission; it was resolved and rechecked, with nothing important left for planning. This is documentation completeness, not application QA. Existing unrelated Android, batch-project and schema changes are included in this checkpoint without claiming new end-to-end or release verification.

Current checkpoint checks: `node --test tests/staff/domain/*.test.mjs tests/deployment/*.test.mjs` passed **126 tests**. The deployment baseline matched **123 saved inputs** during design preparation. Documentation checks reconciled all 36 questions/decision rows, resolved nine relative links and found no NUL content. Ignored credentials, dependency/build outputs, local device evidence and release archives remain outside the normal Git commit. No hosted changes or deployment were performed.
