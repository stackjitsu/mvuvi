# 04: Process classification asynchronously with mock ML results

**What to build:** After report submission, a durable worker processes a classification job through a deterministic mock of the external ML contract, and the reporter can track the AI suggestion or an actionable failure state.

**Blocked by:** 02 — Submit and privately track a waste report.

**Status:** ready-for-agent

- [ ] Report submission completes without waiting for the model service or a classification result.
- [ ] Accepted classification work survives worker restart and is associated with the original report.
- [ ] The reporter sees submitted/queued, processing, result-ready, needs-review, or failed/retry status as appropriate.
- [ ] A result exposes predicted label(s), documented score/confidence metadata, and model version as an AI suggestion.
- [ ] Mock fixtures cover successful, uncertain, invalid-input, timeout/transient-error, permanent-error, retry, and retry-exhaustion outcomes.
- [ ] A failed or uncertain classification never deletes or invalidates the report and photo.
- [ ] Retry and worker recovery do not create a duplicate report or erase prior classification-attempt evidence.
- [ ] Slice 1 data and UI do not mark an ML result as human verified.
- [ ] Contract tests validate the Mvuvi adapter against the proposed fixture shapes.
