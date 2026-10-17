# Observation Inbox

- 2026-10-14 — User confirmed Mvuvi is the product being developed through AI-assisted, specification-driven frontend/backend work; the autonomy harness is the development workflow, not the product. Evidence: project conversation.
- 2026-10-14 — User confirmed the ML stack is separately developed; Mvuvi owns the frontend, backend, durable classification job processing, and the integration contract/adapter. Evidence: project conversation.
- 2026-10-14 — User approved a two-slice reporting MVP: Slice 1 ends with an AI classification suggestion; Slice 2 adds human classification and verification. Evidence: project conversation and `.scratch/waste-photo-reporting/spec.md`.
- 2026-10-14 — User approved a mobile-first PWA, English/Kiswahili reporter flows, offline account-bound drafts, email/password accounts, and private report access. Evidence: project conversation and feature specification.
- 2026-10-14 — User approved the eight-ticket implementation breakdown and authorized continued progress without requiring review of each generated artifact. Evidence: project conversation; tickets live under `.scratch/`.
- 2026-10-14 — Ticket MVUVI-01 reporter-account implementation uses Better Auth, Prisma 7/PostgreSQL, Nodemailer/MailDev, and an active seven-command validation adapter; mock-backed auth tests pass, but local PostgreSQL and Next production build checks remain unresolved. Evidence: `docs/adr/0003-reporter-authentication-and-validation-toolchain.md`, test command outputs, `.harness/blockers.md`.
