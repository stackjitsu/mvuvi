# Triage Labels

Use these local issue states consistently:

| Label | Meaning |
|---|---|
| `needs-triage` | Scope or ownership has not yet been assessed. |
| `needs-info` | A required product or contract decision is missing. |
| `ready-for-agent` | Scope, owner, acceptance criteria, dependencies, and validation expectations are clear. |
| `ready-for-human` | Work needs human decision or review before an agent proceeds. |
| `wontfix` | The request is intentionally not being pursued; preserve the reason. |

Execution task states in `.harness/tasks.json` (`pending`, `claimed`, `blocked`, `completed`) are separate from issue-triage labels.
