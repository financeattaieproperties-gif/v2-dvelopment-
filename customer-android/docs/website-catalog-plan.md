# Native website catalog implementation plan

**Goal:** Continue the 2026-11-30 handoff: browse Attaie website properties and project apartments inside the customer Android app and submit their inquiries to Website Admin Leads.

**Architecture:** Open an explicit native Compose activity from Explore. Keep all 24 customer routes and their repository contract intact. Use the existing website HTTP endpoints on the configured V2 origin; do not send company identifiers to the customer API. Reuse the current theme and form controls.

**Scope:** Only `customer-android/`. Preserve pre-existing edits and Gallery Studio. No server, database, deployment, signing-key, or V1 changes. Fixture inquiries only.

- [x] Add HTTP fixture tests for properties, all unit pages, separate IDs, receipt validation, endpoint errors and stable request IDs on retry.
- [x] Implement a focused website adapter using `/api/get-properties.php`, `/api/get-project-units.php?all=1`, and `/api/submit-lead.php`.
- [x] Add native catalog/search, details/gallery, bilingual inquiry form and receipt confirmation. Preserve draft fields, selection and request identity across activity recreation. Provide loading, empty, failure, retry and Back behavior.
- [x] Replace the browser action with the explicit catalog activity. Preserve customer marketplace behavior.
- [x] Run unit tests, lint, debug/instrumentation builds, native flow tests and the 24-route English/Dari fixture suite. Verify APK identity and document evidence and limits.

Hosted acceptance remains blocked: both catalog endpoints on the configured V2 host returned HTTP 404. See `website-catalog-verification-2026-11-30.md`. Completed fixture checks do not establish hosted inquiry delivery.

Review focus: duplicate inquiry prevention after an ambiguous response; property/unit numeric ID collisions; malformed or incomplete pagination; loss of form data on rotation; endpoint failures producing false success. Compare identifiers with website forms before implementing delivery.
