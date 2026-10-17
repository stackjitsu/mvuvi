# Active Plan

Status: in_progress

| Step | Outcome                                                                    | Owner                               | Status    | Depends on                                                                                   |
| ---- | -------------------------------------------------------------------------- | ----------------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| 01   | Adopt and configure the reusable harness for Mvuvi                         | Orchestrator                        | completed | User approved Mvuvi project workspace and frontend/backend plus ML-integration scope         |
| 02   | Publish Slice 1 and Slice 2 specifications and ML contract proposal        | Orchestrator                        | completed | Approved product decisions from grilling                                                     |
| 03   | Approve ticket granularity and dependency edges                            | User                                | completed | User approved proposed ticket breakdown                                                      |
| 04   | Configure validation adapter and implement reporter-account vertical slice | Primary session (full-stack)        | blocked   | Auth code and configured checks pass; PostgreSQL persistence integration remains unavailable |
| 05   | Implement Slice 1 against ML mocks and verify hosted/device behavior       | Frontend/backend/integration owners | pending   | Step 04; ML contract fixtures                                                                |
| 06   | Implement Slice 2 reviewer workflow and acceptance                         | Frontend/backend owners             | pending   | Slice 1 accepted                                                                             |

## Decision log

- Mvuvi is the product; the autonomy harness coordinates AI-assisted spec-driven development of its frontend, backend, and ML integration boundary.
- Keep the reusable `vibecoding-harness/` starter agnostic. Mvuvi has its own configured harness state and project contracts.
- Use Next.js App Router, TypeScript, and Tailwind CSS for the full-stack PWA; PostgreSQL for application records; private S3-compatible storage for photos; a durable TypeScript worker for classification jobs.
- The separate ML team owns the model stack. The Mvuvi integration owner coordinates the versioned HTTP contract and mock/live acceptance boundary.
- Deliver reporting and AI suggestions in Slice 1; deliver human classification and verification in Slice 2.
- MVUVI-01 is implemented in this session across frontend and backend boundaries; API auth operations are the shared seam. Implementation decision: Better Auth + Prisma 7/PostgreSQL, Nodemailer + MailDev, and Next.js 16/React 19/TypeScript/Tailwind 4. Durable choices are in ADR 0003; PostgreSQL end-to-end and production-build verification remain unresolved.

## Next decision

No product decision is currently waiting on the user. MVUVI-01 next action: resolve PostgreSQL service access and diagnose the production build timeout. The separate ML contract remains a later coordination point before ticket 06.
