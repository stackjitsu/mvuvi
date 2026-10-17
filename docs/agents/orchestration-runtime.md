# Orchestration Runtime Contract

The Mvuvi harness describes runtime requirements; this project does not yet include a persistent runtime implementation.

- A persistent orchestrator keeps the Mvuvi goal pinned and current plan, delegated tasks, blockers, and next decision discoverable in `.harness/`.
- Continue through the agent platform's session mechanism, without cron or an external heartbeat process.
- Dispatch bounded tasks to interactive workers using the ownership map and task ledger.
- Workers implement and validate within assigned Mvuvi contexts; the orchestrator coordinates and reviews.
- Record factual observations and consolidate them using `observational-memory.md`.
- Runtime implementation is separate from the Mvuvi product slices and is not a prerequisite for producing these specifications.
