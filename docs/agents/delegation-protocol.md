# Delegation Protocol

Each implementation task is a bounded contract recorded before dispatch. The assigned context owner implements and supplies evidence; the orchestrator coordinates, reviews, and tracks follow-up.

Every task names:

- Stable task ID and lifecycle state.
- User-visible goal and observable acceptance criteria.
- Owning context, accountable agent/person, and allowed paths.
- Contract references, data invariants, and compatibility constraints.
- Applicable checks and expected evidence.
- Dependencies, blockers, and next action if blocked.

Workers claim a task before editing, stay within its owned paths, and report changed paths and check evidence. Cross-context changes name affected owners and coordinate contract changes before implementation. Update `.harness/tasks.json`, the plan, blockers, and observations as work progresses.
