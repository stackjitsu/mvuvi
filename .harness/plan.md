# Active Plan

Status: in_progress

| Step | Outcome                                                                                   | Owner                               | Status      | Depends on                                                                                     |
| ---- | ----------------------------------------------------------------------------------------- | ----------------------------------- | ----------- | ---------------------------------------------------------------------------------------------- |
| 01   | Adopt and configure the reusable harness for Mvuvi                                        | Orchestrator                        | completed   | User approved Mvuvi project workspace and frontend/backend plus ML-integration scope           |
| 02   | Publish Slice 1 and Slice 2 specifications and ML contract proposal                       | Orchestrator                        | completed   | Approved product decisions from grilling                                                       |
| 03   | Approve ticket granularity and dependency edges                                           | User                                | completed   | User approved proposed ticket breakdown                                                        |
| 04   | Configure validation adapter, implement reporter accounts, and close auth review findings | Application backend agent           | completed   | Persistent auth flows, production build, live app smoke, and repeatable auth route checks pass |
| 05   | Implement Slice 1 against ML mocks and verify hosted/device behavior                      | Frontend/backend/integration owners | in_progress | Step 04; reporting API decisions and ML contract fixtures                                      |
| 06   | Implement Slice 2 reviewer workflow and acceptance                                        | Frontend/backend owners             | pending     | Slice 1 accepted                                                                               |

## Decision log

- Mvuvi is the product; the autonomy harness coordinates AI-assisted spec-driven development of its frontend, backend, and ML integration boundary.
- Keep the reusable `vibecoding-harness/` starter agnostic. Mvuvi has its own configured harness state and project contracts.
- Use Next.js App Router, TypeScript, and Tailwind CSS for the full-stack PWA; PostgreSQL for application records; private S3-compatible storage for photos; a durable TypeScript worker for classification jobs.
- The separate ML team owns the model stack. The Mvuvi integration owner coordinates the versioned HTTP contract and mock/live acceptance boundary.
- Deliver reporting and AI suggestions in Slice 1; deliver human classification and verification in Slice 2.
- MVUVI-01 reporter authentication is implemented across frontend and backend boundaries; API auth operations are the shared seam. The implementation uses Better Auth + Prisma 7/PostgreSQL, Nodemailer + MailDev, and Next.js 16/React 19/TypeScript/Tailwind 4. Neon is configured for development only. Persistent auth flows and the live production route pass; Prisma transaction `maxWait` is set to 5 seconds to accommodate cold adapter initialization.
- 2026-10-17 review follow-up: auth tests now exercise the shared Better Auth-to-Next.js route adapter with deterministic memory storage, cover generic duplicate-signup and known/unknown password-reset responses, and preserve registration/reset email behavior. Neon branch expiry was removed, Neon CLI packages are development-only, and the Prisma transaction wait uses one shared constant.
- 2026-10-17 MVUVI-02 preflight and implementation: backend proposal and frontend consumer review aligned on multipart create/correction requests, explicit WGS84 confirmation, 10 MiB photo limit, a 1,000-code-point description limit, per-reporter UUID idempotency, private authenticated photo access, and cursor-paginated own-report history. Backend, reporter UI, migration, and focused tests are implemented; format, lint, static, unit, contract, fuzz-smoke, fuzz-full, and production build pass. The build's dynamic-filesystem tracing warnings were removed.
- 2026-10-18 MVUVI-02 development acceptance: the report migration was applied to isolated schema-only Neon branch `mvuvi-02-schema-validation` after baselining the already-present auth schema; migration status is up to date. The opt-in PostgreSQL persistence/idempotency/correction integration passed. Chromium verified reporter submit, validation preservation, status display, history/detail, private photo retrieval, and linked correction. Test account, reports/jobs, email, and private photos were cleaned up. Project `.env` and default `production` branch were left unchanged.
- 2026-10-18 MVUVI-02 review follow-up completed: repository ownership coverage now uses a real PostgreSQL behavior seam; JPEG/PNG/WebP detection and report status/date presentation are shared helpers; reporter deletion is restricted by an additive migration. PostgreSQL integration verified migration behavior, ownership isolation, deletion refusal, and scoped cleanup. All configured checks and production build pass; production object storage and the accepted reporting API contract remain unchanged.

## Next decision

MVUVI-02 development acceptance and `MVUVI-02-REVIEW-01` are complete. Slice 1 continues; production private photo storage, hosted-provider decisions, live ML contract coordination, and target-device checks remain open. Wait for the user to authorize MVUVI-03. Neon remains development-only.
