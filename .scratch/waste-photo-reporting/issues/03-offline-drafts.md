# 03: Save offline drafts and submit after reconnecting

**What to build:** A signed-in reporter can preserve and edit report drafts on the device while offline, then explicitly submit them after connectivity returns.

**Blocked by:** 01 — Reporter accounts; 02 — Submit and privately track a waste report.

**Status:** ready-for-agent

- [ ] A reporter can create, edit, and reopen an incomplete draft without network access.
- [ ] Draft data and photo remain available after reload or app restart on the same device.
- [ ] A local draft is clearly distinguished from a report received by the server.
- [ ] Submission is explicit after reconnection; drafts are not silently background-submitted.
- [ ] Network, validation, or upload failure preserves the draft for correction or retry.
- [ ] Retrying after an ambiguous network result does not duplicate the submitted report.
- [ ] A different signed-in account cannot access another account's unsent drafts.
- [ ] Sign-out with unsent drafts offers cancel or discard; cancel preserves drafts, confirmed sign-out removes them.
