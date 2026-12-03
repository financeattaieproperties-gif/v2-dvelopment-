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
