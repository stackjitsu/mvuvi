# Mvuvi Architecture Rules

- Define canonical data shapes, identity, units, validity, and compatibility expectations before implementing behavior that consumes them.
- Keep transformations and domain state explicit; put external I/O at adapters.
- Validate untrusted input at the owning boundary and preserve domain invariants after every state transition.
- Cross-context communication uses published contracts, not private implementation access.
- Keep report submission, ML classification lifecycle, and human verification as separate state dimensions.
- Keep original user evidence immutable after submission. A correction is a new linked report.
- Keep reports and precise locations private to the reporter and authorized reviewers in the first two slices.
- Treat the ML output as a suggestion, never as proof that an environmental incident is verified.
- Coordinate breaking API or ML contract changes with affected owners and update contract fixtures together.

## Required invariants

1. A submitted report and its photo remain available if ML work fails.
2. Duplicate client retries with the same idempotency key do not create duplicate reports or classification jobs.
3. A classification retry does not create a second report or erase prior attempt evidence.
4. Unsubmitted local drafts are scoped to their reporter account and removed only after confirmed sign-out.
5. AI outputs and human classifications/decisions are separately attributable and timestamped.
