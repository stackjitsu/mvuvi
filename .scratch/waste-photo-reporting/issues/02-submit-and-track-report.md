# 02: Submit and privately track a waste report

**What to build:** An authenticated reporter can submit a complete waste observation and later view its private report record and initial processing status.

**Blocked by:** 01 — Reporter accounts.

**Status:** ready-for-agent

- [ ] A report accepts exactly one JPEG, PNG, or WebP image up to 10 MB, confirmed location, observation time, and optional description.
- [ ] Invalid input gives actionable feedback and does not discard the reporter's local form data.
- [ ] The report and private photo reference are durably stored before the application acknowledges submission.
- [ ] Classification work is durably recorded for later asynchronous processing before the submission response is returned.
- [ ] The reporter can view their own submitted report and its initial submitted/queued state.
- [ ] A reporter cannot list, retrieve, or access the photo for another reporter's report.
- [ ] Retrying the same submission idempotency key does not create a duplicate report or work item.
- [ ] A submitted report is immutable; a correction creates a linked new report.
