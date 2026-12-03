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
