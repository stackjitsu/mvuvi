# 02: Submit and privately track a waste report

**What to build:** An authenticated reporter can submit a complete waste observation and later view its private report record and initial processing status.

**Blocked by:** 01 — Reporter accounts.

**Status:** completed

- [x] A report accepts exactly one JPEG, PNG, or WebP image up to 10 MB, confirmed location, observation time, and optional description.
- [x] Invalid input gives actionable feedback and does not discard the reporter's local form data.
- [x] The report and private photo reference are durably stored before the application acknowledges submission.
- [x] Classification work is durably recorded for later asynchronous processing before the submission response is returned.
- [x] The reporter can view their own submitted report and its initial submitted/queued state.
- [x] A reporter cannot list, retrieve, or access the photo for another reporter's report.
- [x] Retrying the same submission idempotency key does not create a duplicate report or work item.
- [x] A submitted report is immutable; a correction creates a linked new report.

## Comments

- 2026-10-17 — MVUVI-02 claimed. Backend proposal and frontend-consumer review finalized the API contract in `docs/contracts/application-api.md` before implementation: multipart upload (`report` JSON plus one `photo`), explicit WGS84 location confirmation, 10 MiB maximum, 1,000 Unicode-code-point description limit, UUIDv4 `Idempotency-Key` scoped per reporter, same-origin authenticated photo access, cursor-paginated reporter history, and linked immutable corrections. Development will use a private filesystem storage adapter outside `public/`; production object storage remains unselected. No ML transport, taxonomy, or score semantics are implied.
- 2026-10-17 — Backend routes, Prisma schema/migration, private development photo storage, reporter submission/history/detail/photo/correction UI, and focused API/storage/idempotency/validation/fuzz tests are implemented. The full configured checks and production build pass. Acceptance remains blocked: the migration has not been applied or verified against PostgreSQL, no browser-level report flow has been exercised, and production photo storage remains intentionally unavailable until a private durable adapter is selected. No Neon branch or remote report migration was used.
- 2026-10-17 — Next action: choose an isolated schema-only Neon branch (recommended because no realistic data is needed) or a normal development branch for migration and PostgreSQL integration validation; then run browser acceptance against that environment.
- 2026-10-18 — Development acceptance completed. The report migration and opt-in persistence/idempotency/correction integration passed on isolated schema-only branch `mvuvi-02-schema-validation`. Chromium verified registration/verification/sign-in, actionable validation preserving entered data, submit and separate submitted/queued statuses, own history/detail, authenticated private photo access, and linked correction. API tests cover reporter ownership denial, idempotency conflicts/concurrency, and immutable originals. Synthetic browser records/email/photos were cleaned up; project `.env` and default `production` branch were unchanged. Production object storage and actual target-device checks remain Slice 1 gates, not blockers for this development ticket.
