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
