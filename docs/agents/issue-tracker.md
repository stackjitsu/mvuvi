# Current next-phase tracking

The current feature specification is docs/next-phase/spec.md, machine-readable tasks are the MVUVI-NEXT-* entries in .harness/tasks.json, and bounded implementation handoffs live in docs/handoffs/next-phase/. Older .scratch tickets below are historical scope unless explicitly selected. Pending is not claimed; dependencies must complete before implementation.

# Local Issue Tracker

Specifications and implementation tickets live as Markdown under `.scratch/`.

- One feature per directory, with its specification in `spec.md`.
- One ticket per file under `issues/`, numbered from `01` in dependency order.
- Tickets state `Status: ready-for-agent` only after the user has approved the breakdown.
- Each ticket includes its observable outcome, blocking ticket numbers, and acceptance criteria.
- Append later decisions or execution notes under `## Comments`; preserve prior history.

Current features:

- `.scratch/waste-photo-reporting/` — Slice 1: reporter to AI suggestion.
- `.scratch/reviewer-decisions/` — Slice 2: reviewer classification and verification.
