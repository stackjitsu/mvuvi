# Blockers

## MVUVI-01 implementation

- **ML contract coordination:** The provisional v1 contract and local beta service are implemented and exercised end-to-end. Formal ML-team sign-off, an authorized hosted endpoint/token, taxonomy/calibration decisions, and the release/versioning policy remain open. Owner: ML integration owner with separate ML team. Next action: review the live beta evidence jointly and publish the agreed contract revision.
- **Hosted environment:** Production hosting, database service, object-storage provider, and real email provider are not selected. Owner: deployment/backend owner. Next action: select sandbox services before hosted acceptance.
- **Device acceptance:** Actual Android Chrome, iPhone Safari, and desktop Chrome verification requires devices or browser test access. Owner: validation owner. Next action: identify available test devices before Slice 1 acceptance.

## MVUVI-02 implementation boundaries

- **Production photo storage:** The development slice will use a private filesystem adapter outside `public/`; this is not suitable for hosted multi-instance durability. Owner: deployment/backend owner. Next action: select and configure a durable private object-storage provider before hosted acceptance.

## Resolved for specification

- Reporter account mode: email/password with verification and reset; reviewer access is provisioned.
- Local MailDev accepted a test email over SMTP; auth email callback and verification/reset flows pass against Better Auth's memory adapter.
- First classification domain: marine/coastal waste; exact supported labels remain an ML-team contract item.
- Report submission is independent of ML availability; classification runs asynchronously.
- Human classification and verification are Slice 2, separate from AI result state.
- Mvuvi's manifest is active after schema validation and successful execution of all seven configured harness checks.
- Local MailDev accepted a test message over SMTP; auth callback and verification/reset tests pass with Better Auth's memory adapter.

## Resolved during implementation

- 2026-10-20 — Local beta live bridge accepted for MVUVI-04/MVUVI-06 evidence: the FastAPI service wraps both YOLO11s checkpoints, and the live PostgreSQL worker path persisted success, forced failure, attempt history, manual retry, and recovery. A live E2E regression in manual-retry attempt numbering was fixed by separating monotonic attempt-history numbers from the per-budget attempt count. All seven configured checks and the production build pass. Weights remain outside the repository; formal ML-team sign-off and hosted access remain open. Evidence: `.harness/tasks.json`, `ml-service/`, `docs/contracts/ml-classification-v1.md`, and the new worker/store tests.
- 2026-10-18 — Closed `MVUVI-02-REVIEW-01`: ownership list/detail behavior is verified through PostgreSQL rather than Prisma argument assertions; photo signature detection and report status/date formatting are shared; the additive `20261018000000_restrict_reporter_deletion` migration prevents account deletion from cascading through submitted reports. PostgreSQL migration/integration, all seven configured checks, and production build passed. The temporary integration identities and their reports/jobs were removed by guarded child-first cleanup. Project `.env` and default `production` branch were untouched. Evidence: `.harness/tasks.json`, `tests/reports/report-persistence.integration.test.ts`, and the new migration.
- 2026-10-18 — MVUVI-02 development database and browser acceptance passed. The schema-only branch `mvuvi-02-schema-validation` was created under development project `mvuvi-dev`; because it copied existing auth schema without migration-history rows, the existing auth migration was baselined on that isolated branch before applying `20261017000000_reports_and_classification_jobs`. `prisma migrate status` reports up to date. The opt-in report PostgreSQL integration passed report/job persistence, idempotent replay, and correction immutability. Chromium verified registration/verification/sign-in, form-error preservation, submission statuses, own history/detail/photo, and correction linkage. Unique smoke data and photos were removed. The project `.env` and default `production` branch were not changed.
- 2026-10-17 — The Next.js production-build failure was caused by a truncated local `@next/swc-linux-x64-gnu` 16.4.0 binary (58,011,553 bytes versus the verified package's 100,921,584 bytes), which crashed with SIGBUS. Replacing only that ignored `node_modules` binary from the integrity-verified npm package fixed the crash. `npm run build` now passes; no application source cause was found.
- 2026-10-17 — `npm run format`, `npm run lint`, `npm run static`, and `npm run unit` pass after formatting the Next-generated `tsconfig.json` update. Unit tests use the in-memory auth adapter and do not verify PostgreSQL persistence.
- 2026-10-17 — Neon CLI linked the `mvuvi-dev` project on branch `production`, declared Postgres only, and pulled `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `NEON_BRANCH` into ignored `.env`. `neon config plan` and `neon deploy` both reported no remote changes; Postgres is the only utilized service. `.env` permissions were restricted to the owner. Evidence: CLI output and local environment checks (connection values not recorded).
- 2026-10-17 — Neon migration `20261014000000_reporter_auth` is applied and up to date. The opt-in real-PostgreSQL test passes registration, verification, persisted sessions, password reset, password change, session revocation, and cleanup. A live production-server auth request still fails cold with Prisma P2028. Pooled and direct raw PostgreSQL `SELECT`/`BEGIN`/`ROLLBACK` succeed, both URLs reproduce the app-level failure, and `neon inspect db locks` reports no locks. Evidence: command results and `.harness/tasks.json`; secrets and test identities are not recorded.
- 2026-10-17 — Resolved the cold Prisma P2028 by setting Prisma transaction `maxWait` to 5 seconds and making signup the first Prisma-adapter operation in the integration test. The opt-in Neon auth integration and two live production-server HTTP smoke runs passed with the default pooled runtime URL; MailDev captured verification/reset emails, and the synthetic user and inbox messages were cleaned up. `npm run build`, format, lint, static, unit, and the live smoke pass. Evidence: `src/db/client.ts`, `tests/auth/reporter-authentication.integration.test.ts`, and `.harness/tasks.json`.
- 2026-10-17 — Closed `MVUVI-01-REVIEW-01`: repeatable auth tests exercise the shared Next.js route adapter and verify generic duplicate-signup/reset responses; removed the unspecified Neon branch TTL, moved Neon config packages to dev dependencies, and centralized Prisma transaction wait options. Format, lint, static, unit, contract, production build, and production dependency audit pass. Evidence: `.harness/tasks.json` and the auth route/test/config files.

## Non-blocking durability follow-up

- **Stale `processing` claims:** a worker that dies after claiming a job leaves it in `processing` until manual database intervention. The current single-worker local flow does not exercise this. Owner: application backend agent. Next action: add a claim lease/stale-attempt recovery policy before hosted multi-instance operation; preserve the interrupted attempt in history.

## Non-blocking security follow-up

- **Development dependency audit:** After applying compatible lockfile updates, `npm audit --omit=dev` reports zero vulnerabilities. Full `npm audit` still reports high/moderate findings in development tooling (`eslint-config-next` → `fast-glob`/`micromatch`/`braces` and MailDev's nested Nodemailer). npm's automatic full-audit fix requires major downgrades (Next ESLint config 16 to 14 and MailDev 3 to 2), so those were not forced. Owner: application backend agent. Next action: monitor upstream fixes and coordinate upgrades before release; do not apply `npm audit fix --force` without review.
