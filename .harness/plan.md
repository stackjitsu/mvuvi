# Active Plan

Status: in_progress

| Step | Outcome                                                                                   | Owner                               | Status    | Depends on                                                                                     |
| ---- | ----------------------------------------------------------------------------------------- | ----------------------------------- | --------- | ---------------------------------------------------------------------------------------------- |
| 01   | Adopt and configure the reusable harness for Mvuvi                                        | Orchestrator                        | completed | User approved Mvuvi project workspace and frontend/backend plus ML-integration scope           |
| 02   | Publish Slice 1 and Slice 2 specifications and ML contract proposal                       | Orchestrator                        | completed | Approved product decisions from grilling                                                       |
| 03   | Approve ticket granularity and dependency edges                                           | User                                | completed | User approved proposed ticket breakdown                                                        |
| 04   | Configure validation adapter, implement reporter accounts, and close auth review findings | Application backend agent           | completed | Persistent auth flows, production build, live app smoke, and repeatable auth route checks pass |
| 05   | Implement Slice 1 against ML mocks and verify hosted/device behavior                      | Frontend/backend/integration owners | pending   | Step 04; ML contract fixtures                                                                  |
| 06   | Implement Slice 2 reviewer workflow and acceptance                                        | Frontend/backend owners             | pending   | Slice 1 accepted                                                                               |

## Decision log

- Mvuvi is the product; the autonomy harness coordinates AI-assisted spec-driven development of its frontend, backend, and ML integration boundary.
- Keep the reusable `vibecoding-harness/` starter agnostic. Mvuvi has its own configured harness state and project contracts.
- Use Next.js App Router, TypeScript, and Tailwind CSS for the full-stack PWA; PostgreSQL for application records; private S3-compatible storage for photos; a durable TypeScript worker for classification jobs.
- The separate ML team owns the model stack. The Mvuvi integration owner coordinates the versioned HTTP contract and mock/live acceptance boundary.
- Deliver reporting and AI suggestions in Slice 1; deliver human classification and verification in Slice 2.
- MVUVI-01 reporter authentication is implemented across frontend and backend boundaries; API auth operations are the shared seam. The implementation uses Better Auth + Prisma 7/PostgreSQL, Nodemailer + MailDev, and Next.js 16/React 19/TypeScript/Tailwind 4. Neon is configured for development only. Persistent auth flows and the live production route pass; Prisma transaction `maxWait` is set to 5 seconds to accommodate cold adapter initialization.
- 2026-10-17 review follow-up: auth tests now exercise the shared Better Auth-to-Next.js route adapter with deterministic memory storage, cover generic duplicate-signup and known/unknown password-reset responses, and preserve registration/reset email behavior. Neon branch expiry was removed, Neon CLI packages are development-only, and the Prisma transaction wait uses one shared constant. MVUVI-02 remains pending.

## Next decision

No product decision is currently waiting on the user. MVUVI-01 is complete; MVUVI-02 remains pending and should start only when the user asks to continue implementation. Neon is a development choice only; production hosting and database decisions remain open. The separate ML contract remains a coordination point before ticket 06.
