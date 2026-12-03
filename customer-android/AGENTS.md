# Instructions for future work — Customer Android V2

## Scope and boundaries
- Work ONLY inside `customer-android/` for the customer-facing 24-screen Android app unless explicitly asked otherwise.
- Do not merge or modify `sales-android/`, `apps/staff/`, or website source as part of customer-app refactoring.
- Treat `customer-android/` as an independent Android Studio root with its own package, Gradle files, resources, and release process.
- Preserve all 24 screen routes and the existing app state/ViewModel contract.

## Current implementation
- `MainActivity.kt` contains the original 24 Compose routes. Keep route declarations and visible behavior synchronized with the instrumentation coverage.
- The entry point injects the HTTPS customer adapter from `CustomerApiRepository.kt` and `CustomerTransport.kt`. The unconfigured repository is a fail-closed fallback for an invalid build configuration. Android Studio previews use isolated sample data.
- The official logo is at `app/src/main/res/drawable-nodpi/attaie_logo.png`. The Gradle wrapper is checked in. See `README.md` for the current configuration and test commands.
- Use the shared customer v1 contract in `../docs/api/customer-v1.md`. Customer catalog records and legacy company catalog records use separate sources and identifiers.
- Keep fixture credentials, accounts and records in test sources. Verify installed app behavior and authenticated V2 testing flows before reporting release readiness.

## Safety and Git
- Do not commit API secrets, service-account keys, signing keys, or customer personal data.
- Work on a feature branch and review changes before merging into main.
- Report build/test status accurately; scaffold presence does not prove a successful build.

## Agent skills

### Issue tracker

Customer Android specs and issues use GitHub `financeattaieproperties-gif/v2-dvelopment-`. Before publishing a spec, planning tickets, triaging, or implementing an issue, read [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Triage labels

Before triaging or changing an issue's role, read [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

### Domain docs

This Android Studio root uses a single domain context. Before codebase exploration or recording terminology and architecture decisions, read [docs/agents/domain.md](docs/agents/domain.md).
