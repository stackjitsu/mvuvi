# Blockers

## MVUVI-01 implementation

- **Local PostgreSQL integration:** `psql` is installed, but PostgreSQL is not listening on `127.0.0.1:5432`; Docker is unavailable. Owner: backend/validation owner. Next action: provide a PostgreSQL service and execute persistence-backed auth flows before claiming database integration acceptance passed.
- **Next.js production build:** `next build` timed out without progress after the framework banner under Turbopack and Webpack, including compile-only mode. TypeScript, Prisma, lint, unit, contract, and fuzz checks pass. Owner: full-stack implementation session. Next action: diagnose the build-worker stall before hosted acceptance.
- **ML contract coordination:** The external service's image-transfer mechanism, endpoint/mode, supported label taxonomy, uncertainty policy, score semantics, error envelope, and authentication are not yet agreed. Owner: ML integration owner with separate ML team. Next action: review `docs/contracts/ml-classification-v1.md` jointly and publish fixtures.
- **Hosted environment:** Hosting, database service, object-storage provider, and real email provider are not selected. Owner: deployment/backend owner. Next action: select sandbox services before hosted acceptance.
- **Device acceptance:** Actual Android Chrome, iPhone Safari, and desktop Chrome verification requires devices or browser test access. Owner: validation owner. Next action: identify available test devices before Slice 1 acceptance.

## Resolved for specification

- Reporter account mode: email/password with verification and reset; reviewer access is provisioned.
- Local MailDev accepted a test email over SMTP; auth email callback and verification/reset flows pass against Better Auth's memory adapter.
- First classification domain: marine/coastal waste; exact supported labels remain an ML-team contract item.
- Report submission is independent of ML availability; classification runs asynchronously.
- Human classification and verification are Slice 2, separate from AI result state.
- Mvuvi's manifest is active after schema validation and successful execution of all seven configured harness checks.
- Local MailDev accepted a test message over SMTP; auth callback and verification/reset tests pass with Better Auth's memory adapter.
