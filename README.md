# Mvuvi

Mvuvi is a community fisheries and environmental information product for selected coastal communities in Mombasa, Kenya. This workspace coordinates AI-assisted, specification-driven development of the Mvuvi frontend, backend, and ML integration boundary. A separate team owns the ML stack. The reusable harness starter remains stack-agnostic; the Mvuvi configuration and local workflow documents are tailored here.

## Pinned delivery goal

Deliver a mobile-first, installable PWA for private waste-observation reporting. Slice 1 lets authenticated community reporters save offline drafts, submit a photo and confirmed location, and receive an asynchronous AI classification suggestion. Slice 2 adds human review and auditable verification. Classification suggestions and human verification remain distinct states.

## Current project state

- Product specifications are in `.scratch/`.
- Project contexts and contracts are in `docs/architecture/` and `docs/contracts/`.
- Product source hierarchy is recorded in `docs/product-basis.md`.
- MVUVI-01 establishes the Next.js reporter account scaffold and auth contract. Persistent auth flows require local PostgreSQL; MailDev provides local verification/reset email inspection.
- MVUVI-02 adds private report submission, history, photo retrieval, corrections, and a durable queued classification job.
- The beta classification worker and ML adapter live in `src/workers/` and `src/server/ml-adapter/`. The optional FastAPI wrapper for the local beta checkpoints lives in `ml-service/`; model weights are not committed.
- The harness manifest is active: its schema and all seven configured check commands have been verified. Production private object storage, hosted providers, device checks, and formal ML-team contract sign-off remain visible blockers in `.harness/blockers.md`.

## Project layout

- `.harness/`: pinned goal, active plan, task ledger, blockers, observations.
- `.scratch/waste-photo-reporting/`: Slice 1 product specification and tickets.
- `.scratch/reviewer-decisions/`: Slice 2 product specification and tickets.
- `docs/architecture/`: ownership boundaries and architecture rules.
- `docs/contracts/`: application and external ML contracts.
- `docs/adr/`: durable architecture decisions.

## Working agreement

Read `AGENTS.md`, `.harness/goal.md`, the relevant feature specification, context map, and applicable ADRs before taking a task. This project was adopted from the sibling `../vibecoding-harness/` starter; its local instructions and configuration are authoritative for Mvuvi, while the sibling remains the reusable source for future adopters.

## Local application setup

Requirements: Node.js 22+, npm 11+, and a PostgreSQL server. The app uses Better Auth with Prisma/PostgreSQL for reporter accounts and database-backed sessions.

1. Install packages: `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`. Generate a private auth secret with `openssl rand -base64 32` and set it as `BETTER_AUTH_SECRET`. The example config uses local SMTP on `127.0.0.1:1025`.
3. Apply the account schema: `npm run db:migrate`.
4. Start the local inbox in one terminal: `npm run email:dev`. Open `http://127.0.0.1:1080` to inspect verification and password-reset messages.
5. Start Mvuvi in another terminal: `npm run dev`, then open `http://localhost:3000/register`.

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and optional `SMTP_USER`/`SMTP_PASSWORD` to use another SMTP-compatible development endpoint. No hosted email provider or credentials are configured by this scaffold.

## Local classification worker

The backend persists classification jobs but does not run inference in the request path. Start the worker separately after configuring the `ML_*` values from `.env.example`:

```powershell
npm run worker
```

The worker uses the live HTTP adapter by default. Set `ML_MODE=mock` and `ML_MOCK_OUTCOME` to one of `completed`, `needs_review`, `no_match`, `invalid_input`, `timeout`, `transient`, or `permanent` for deterministic application tests. `ML_WORKER_ONCE=true` drains the current queue and exits.

To run the local beta models, follow [`ml-service/README.md`](ml-service/README.md), then point `ML_SERVICE_URL` and `ML_SERVICE_TOKEN` at that service. `ML_MODEL_ID` selects `mvuvi-v3-waste-ft` (default) or `mvuvi-v3-t4-full`.

## Validation commands

The harness check commands are native npm scripts: `npm run format`, `npm run lint`, `npm run static`, `npm run unit`, `npm run contract`, `npm run fuzz-smoke`, and `npm run fuzz-full`. Auth API tests use Better Auth's in-memory adapter and captured mail; database-backed acceptance still requires the PostgreSQL service described above.
