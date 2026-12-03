# SDD ledger — plan: docs/superpowers/plans/2026-12-01-website-shell-polish.md
- Scope approved: current website-based app.
- Baseline: PASS, 84 saved files, 2026-11-30-api-recovery.
- No device connected at start.
- Pre-flight: Task 2 consumes WebsiteLoadState from Task 1.
- Ruling: execute in existing Android feature checkout and keep artifacts inside customer-android; preserve unrelated edits.
- Ruling: website language remains independent; native loading/recovery follows Android locale.
- Ruling: do not add styling-only tests; verify meaningful loading/error/retry scenarios and existing host regression coverage.

- Task 1: complete — 54 full-suite unit tests passed, including 9 WebsiteLoadState scenarios.
- Task 2: implemented and built — WebsiteShellView integrated without navigation-policy, portal, receipt or website-source changes.
- Task 3: local verification complete — shell-15 combined build succeeded 2m32s; 0 lint errors, 10 warnings; 84-file deployment baseline and scoped tracked whitespace checks pass.
- Red evidence: initial 6 tests had 5 expected assertion failures; later 9 tests had 1 TLS-priority assertion failure before fixes.
- Final review: independent website_shell_review requested 6 important and 1 minor corrections; implementer addressed them. No second independent verdict.
- Visual red/green: English text clipping observed in real preview, fixed bounded measurement, refreshed IDE build and verified corrected English recovery/loading. Dari 1.6x landscape renders with scroll overflow; physical scroll not exercised.
- Ruling: Android Studio preview dependency classes required an IDE build refresh after the external wrapper build; only the refreshed render was accepted.
- Final: minor (deferred): ViewConstructor warning retained for the programmatic view requiring explicit callbacks; no XML inflation supported.
- Final: device acceptance blocked — no running devices on final refresh. Native system bars, TalkBack, hardware input, motion settings, restoration and authenticated hosted behavior remain untested on device.
- Final APK: 19558067 bytes; SHA-256 75983E20C04D62A3435A523C89C0C78C68E5A3359FD6C1A13A1AA8F5B5BB8BC6.
- Handoff: docs/website-shell-polish-verification-2026-12-01.md.
