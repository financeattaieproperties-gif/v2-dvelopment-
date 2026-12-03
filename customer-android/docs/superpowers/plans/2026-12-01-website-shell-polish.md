# Website Shell Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Polish loading and recovery in the current website-first Android launcher.
**Architecture:** Keep WebView behavior in AttaieWebsiteActivity. Put view rendering in WebsiteShellView and pure load lifecycle in WebsiteLoadState.
**Tech Stack:** Kotlin, Android Views, existing AndroidX dependencies; min SDK 24.
**Spec:** docs/superpowers/specs/2026-12-01-website-shell-polish-design.md

## Global Constraints
App-only changes; preserve website-first launch, 24 retained routes, security/navigation/portal/download contracts. Use official logo, existing blue/green/white palette, English/Dari resources, 48dp buttons, large-text-safe scrollable recovery. No new dependencies or artificial loading delay.

## Review Focus
- Late progress/finish after an error keeps recovery visible.
- Retry after initial failure shows loading again.
- Navigation after a committed page preserves its content until replacement.
- Slow load and failed TLS retain a clear recovery route without obscuring native system bars.
- Disabled animations, large text, and Dari use usable controls without clipping.

### Task 1: Load lifecycle
**Files:** create WebsiteLoadState.kt and app/src/test/java/com/attaieproperties/v2/WebsiteLoadStateTest.kt.
**Interfaces:** immutable WebsiteLoadState with start(), updateProgress(Int), finish(), fail(secure:Boolean); derived showLoading, showProgress, hasError.
- [x] Write scenario tests for initial success, navigation, terminal error callbacks, TLS failure, retry and clamped progress.
- [x] Run focused unit tests and observe missing-behavior failures.
- [x] Implement state transitions; run focused tests again.

### Task 2: Native shell rendering and integration
**Files:** create WebsiteShellView.kt; modify AttaieWebsiteActivity.kt; add values/website_strings.xml and values-fa/website_strings.xml.
**Interfaces:** WebsiteShellView(context, onRetry, onOpenWebsite), content FrameLayout, render(WebsiteLoadState), clearAnimations(). Activity owns state and routes callbacks to it.
- [x] Create bounded scrollable loading/recovery layouts and styled native buttons with resource copy.
- [x] Replace shell construction and callbacks; retain WebView navigation, secure tabs and download behavior.
- [x] Ensure only usable content dismisses loading, failures survive terminal callbacks, and onDestroy cancels shell animations.

### Task 3: Verification and handoff
- [x] Run all unit tests, assembleDebug, assembleDebugAndroidTest and lintDebug sequentially with the existing JBR/Gradle environment.
- [x] Review the exact scoped candidate independently and resolve material findings.
- [x] Check baseline and whitespace; record actual results and device limits.

Execution: continue the user-authorized app polish in this session. Preserve existing edits and feature branch. Ruling: keep the execution ledger under this Android root because the shared parent Git metadata/workspace is outside writable scope. Do not create commits containing unrelated work. Visual-only styling is checked by review/build, not implementation-mirroring unit tests; lifecycle behavior has scenario coverage.

Final evidence: docs/website-shell-polish-verification-2026-12-01.md. Device-only checks remain unverified; no release-readiness claim.
