# Domain documentation

## Scope

Use a single domain context rooted at `customer-android/`, the independent Android Studio project. The parent Git repository is not the domain-documentation root for this workflow.

## Before exploration

1. Read this app's `AGENTS.md` and `README.md`.
2. Read `customer-android/GLOSSARY.md` if it exists.
3. Read relevant decisions in `customer-android/docs/adr/` if present.
4. For shared customer API work, read the contract referenced by this app's instructions; shared terminology does not authorize editing outside the app.

Missing glossary and ADR files are normal. Proceed without creating empty scaffolds. The domain-modeling workflow creates entries when terminology or decisions are actually resolved.

## Vocabulary and decisions

Use glossary terms consistently in specs, tickets, tests, and reviews. Record an overloaded or missing term when it affects the work. Keep definitions in the glossary and architectural decisions in ADRs.

If a proposal contradicts an existing ADR, identify the decision and explain why it should be reconsidered. Preserve previous decision records rather than silently replacing them.

Treat README and candidate-specific run records as current implementation references. Keep historical proposals and generated design previews distinguishable from implemented and tested behavior.
