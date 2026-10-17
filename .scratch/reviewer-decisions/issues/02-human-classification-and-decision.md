# 02: Record human classification and verification decisions

**What to build:** An authorized reviewer can record a human classification and make a reasoned verified/rejected decision; the reporter can see the decision on their own report while AI output and review history remain distinct.

**Blocked by:** 01 — Provide an authorized private reviewer queue.

**Status:** ready-for-agent

- [ ] A reviewer can enter a human classification without overwriting or relabeling the ML output.
- [ ] A reviewer can mark a report verified or rejected and must provide a reason.
- [ ] Every human classification and decision records the reviewer identity and timestamp.
- [ ] Later decisions preserve prior review history and identify which decision is current.
- [ ] The reporter can see the current human review state and decision for their own report.
- [ ] Human review state remains independent from queued, processing, result-ready, needs-review, or failed ML state.
- [ ] ML failure does not block a reviewer from manually classifying and reviewing a report.
- [ ] Verification/rejection is not represented as institutional response, incident resolution, or cleanup.
- [ ] Automated checks cover reason validation, decision history, attribution, role access, and independent state transitions.
