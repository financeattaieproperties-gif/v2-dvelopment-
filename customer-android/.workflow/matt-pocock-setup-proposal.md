# Matt Pocock workflow setup proposal

Status: Approved by the owner. The AGENTS.md addition and all three local workflow configuration files are installed and verified against this proposal. GitHub CLI setup and remote-label verification are still pending.

## Confirmed choices

- Scope: independent `customer-android/` Android Studio root.
- Issue tracker: GitHub `financeattaieproperties-gif/v2-dvelopment-` (the origin remote).
- Triage labels: the five defaults below, confirmed by the owner.
- Domain layout: one app-scoped glossary and ADR directory, created lazily.
- Existing feature branch and all existing edits are preserved.

## GitHub connection status

The owner approved this proposal. All four local configuration changes have been applied and read back successfully against the approved content. The original app instructions are preserved.

GitHub CLI 2.106.0 was installed for the current user using WinGet; the installer hash was verified. Its version command succeeded. The authentication check returned: `You are not logged into any GitHub hosts.`

GitHub sign-in remains a user step. Repository access, issue availability, and remote label existence are not yet verified. No GitHub issues, comments, or labels have been created.

After sign-in, validate the explicit repository and inspect its labels. Create only missing confirmed triage labels, then record the result here. Restart Android Studio or refresh the terminal PATH if `gh` is not yet recognized. No app builds or device tests were needed for these documentation-only changes.

## Proposed changes

Append the following block to the existing app `AGENTS.md`. Preserve all original instructions.

```markdown
## Agent skills

### Issue tracker

Customer Android specs and issues use GitHub `financeattaieproperties-gif/v2-dvelopment-`. Before publishing a spec, planning tickets, triaging, or implementing an issue, read [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Triage labels

Before triaging or changing an issue's role, read [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

### Domain docs

This Android Studio root uses a single domain context. Before codebase exploration or recording terminology and architecture decisions, read [docs/agents/domain.md](docs/agents/domain.md).
```

Create `docs/agents/issue-tracker.md`:

```markdown
# Issue tracker: GitHub

## Target and scope

- Repository: `financeattaieproperties-gif/v2-dvelopment-`.
- URL: https://github.com/financeattaieproperties-gif/v2-dvelopment-
- Workflow root: `customer-android/`, even though Git's root is its parent directory.
- Pass `--repo financeattaieproperties-gif/v2-dvelopment-` explicitly on every supported `gh` operation. Do not infer the target from the working directory or switch to the `december-v2` remote.
- Prefix issue titles with `[Customer Android]`. Use repository-relative `customer-android/...` source paths in issue bodies.
- Keep implementation within this Android app's authorized scope. Creating a ticket does not authorize changes to sibling clients, backend deployment, or a live database.

## Access check

Before a session's first GitHub write, run:

```powershell
gh repo view financeattaieproperties-gif/v2-dvelopment- --json nameWithOwner,url,hasIssuesEnabled
```

Proceed when the returned repository matches the target, access works, and issues are enabled. If the CLI, authentication, or access is unavailable, report the missing prerequisite and retain work locally as drafts. Do not silently substitute a different tracker or remote.

## Issue operations

Use the GitHub CLI for issues, comments, labels, and pull requests.

- Read: `gh issue view <number> --repo financeattaieproperties-gif/v2-dvelopment- --json number,title,body,labels,comments`.
- Discover work: `gh issue list --repo financeattaieproperties-gif/v2-dvelopment- --state open --json number,title,body,labels`. Restrict results to Customer Android work before changing them.
- Create: `gh issue create --repo financeattaieproperties-gif/v2-dvelopment- --title "[Customer Android] <title>" --body-file <draft-file>`.
- Comment: `gh issue comment <number> --repo financeattaieproperties-gif/v2-dvelopment- --body-file <draft-file>`.
- Change roles: `gh issue edit <number> --repo financeattaieproperties-gif/v2-dvelopment- --add-label "<label>" --remove-label "<previous-state>"`. Read the label mapping first.
- Close: post the explanation, then use `gh issue close <number> --repo financeattaieproperties-gif/v2-dvelopment-`.
- Write multiline bodies through the IDE file tools, then pass `--body-file`; preserve actual newlines.

## Specs and implementation tickets

When a skill says "publish to the issue tracker", create the scoped GitHub issue. When it says "fetch the relevant ticket", read that issue and its comments.

Keep one parent spec and one child issue per implementation ticket. Link children using native sub-issues when available; otherwise use `Part of #<parent>` in each child and a linked task list in the parent.

Record blocking edges with native dependencies when supported. Otherwise place `Blocked by: #<number>, #<number>` near the top of each child body. A ticket is ready only when its blockers are resolved. Keep acceptance criteria and verification evidence with the ticket.

## Wayfinding

The map is a parent issue with its Notes, Decisions-so-far, and Fog sections. Each decision ticket is a child, with its type, blocking edges, and answer recorded. Choose an open, unclaimed child whose blockers are resolved; claim it before work. On resolution, record its answer, close it, and append a decision link to the parent map. Keep planning claims separate from completed implementation.

## Pull requests as a triage surface

PRs as a request surface: no.

## Verification boundaries

Use the current source, README, and candidate-specific run record for app behavior and validation commands. Preserve the 24 retained native routes and state contract. Confirm the V2 target before external tests. Record builds, fixture tests, device checks, and hosted authenticated checks separately.
```

Create `docs/agents/triage-labels.md`:

```markdown
# Triage labels

Use these owner-selected default labels in the configured GitHub repository.

| Canonical role | Repository label | Meaning |
| --- | --- | --- |
| needs-triage | needs-triage | Maintainer evaluation required |
| needs-info | needs-info | Waiting for information from the reporter |
| ready-for-agent | ready-for-agent | Fully specified and ready for an agent |
| ready-for-human | ready-for-human | Requires human implementation |
| wontfix | wontfix | Will not be actioned |

Before assigning a state, read the issue and its current labels. Each triaged issue carries one state role. If states conflict, surface the conflict before changing it.

The triage skill also distinguishes category roles `bug` and `enhancement`. Consult the installed triage skill for its interview, AI disclosure, category, and closing rules.

Check existing remote labels before creating a missing configured label. Preserve existing names, colors, descriptions, and unrelated labels. Configuration text does not establish that the remote labels exist.
```

Create `docs/agents/domain.md`:

```markdown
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
```

## Completion checks

- Owner reviews the exact configuration above before it is activated.
- The explicit GitHub repository is reachable through an authenticated GitHub CLI and has issues enabled.
- Every configured remote label exists; existing labels are preserved.
- Each AGENTS.md pointer resolves to its app-scoped document.
- The original AGENTS.md sections and unrelated working changes remain intact.
- Documentation checks are reported separately from app builds and device tests; this setup changes no application code.

The installed skill router and engineering skills are already available. This proposal configures their project conventions; it does not run a design interview, create application tickets, implement a redesign, publish issues/comments, or merge a branch.
