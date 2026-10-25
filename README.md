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

Requirements: Node.js 22+, npm 11.13.0 (see `packageManager`), Docker with PostgreSQL 17 or an equivalent local PostgreSQL server, and Bash for the environment-loading command below. The app uses Better Auth with Prisma/PostgreSQL for reporter accounts and database-backed sessions.

1. Check tool versions and install exactly from the lockfile:

   ```sh
   node --version # v22 or newer
   npm --version  # 11.13.0
   npm ci
   ```

2. Start a local PostgreSQL 17 instance with Docker (or use an equivalent local service):

   ```sh
   docker run --name mvuvi-postgres --detach \
     --env POSTGRES_USER=mvuvi \
     --env POSTGRES_PASSWORD=mvuvi \
     --env POSTGRES_DB=mvuvi \
     --publish 5432:5432 postgres:17
   ```

   For an already-created container, use `docker start mvuvi-postgres`.

3. Copy `.env.example` to `.env`, set `DATABASE_URL=postgresql://mvuvi:mvuvi@127.0.0.1:5432/mvuvi`, and generate a local-only auth secret with `openssl rand -base64 32` for `BETTER_AUTH_SECRET`. Keep `.env` untracked. The example config uses local SMTP on `127.0.0.1:1025`.
4. Apply the current local database schema: `npm run db:migrate`.
5. Start the local inbox in one terminal: `npm run email:dev`. Open `http://127.0.0.1:1080` to inspect verification and password-reset messages. This is a local test inbox, not email delivery.
6. Start Mvuvi in another terminal: `npm run dev`, then open `http://localhost:3000/register`.
7. To process accepted reports locally, start the worker in a separate terminal after loading `.env` into its environment:

   ```sh
   set -a
   . ./.env
   set +a
   npm run worker
   ```

   The worker's ML configuration is described in the next section. The local worker and app both require the same PostgreSQL database. No hosted ML provider is configured by this scaffold; beta ML behavior is covered by the beta contract only.

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and optional `SMTP_USER`/`SMTP_PASSWORD` to use another SMTP-compatible development endpoint. No hosted email provider or credentials are configured by this scaffold.

## Local classification worker

The backend persists classification jobs but does not run inference in the request path. Start the worker separately after configuring the `ML_*` values from `.env.example` (step 7 shows how to load `.env`):

```sh
npm run worker
```

The worker uses the live HTTP adapter by default. Set `ML_MODE=mock` and `ML_MOCK_OUTCOME` to one of `completed`, `needs_review`, `no_match`, `invalid_input`, `timeout`, `transient`, or `permanent` for deterministic application tests. `ML_WORKER_ONCE=true` drains the current queue and exits.

`ML_CLAIM_LEASE_MS` controls stale-claim recovery: a job that stays `processing` longer than this lease (default `120000`, minimum `5000`, maximum `1800000`) is treated as interrupted by the next worker, which requeues it with all attempt history preserved. The interrupted attempt row is marked `CLAIM_LEASE_EXPIRED`, and completion/failure writes from the interrupted claim stay fenced out. Keep the lease comfortably above the ML request timeout (`ML_REQUEST_TIMEOUT_MS`) so a slow-but-live response is not treated as an interruption.

To run the local beta model, follow [`ml-service/README.md`](ml-service/README.md), then point `ML_SERVICE_URL` and `ML_SERVICE_TOKEN` at that service. `ML_MODEL_ID` selects the beta model: `mvuvi-v3-waste-ft` is the default, `mvuvi-v3-t4-full` is a selectable fallback, and `plastic-v2-benchmark` is a comparison-only 7-class checkpoint whose native labels are collapsed to `waste`. The ML service, adapter, and classifier remain beta scope; no live ML acceptance is claimed.

The browser stores only the English/Kiswahili preference as a non-secret local preference. The service worker may retain only the generic offline workspace shell and Next.js static build assets; private pages, API responses, photos, report data, and credentials are never cached. Submitted report history/details still require a connection. Offline drafts remain in the separate account-bound local workspace and are submitted only by an explicit online action.

The language switcher translates Mvuvi UI copy only. Verification and password-reset email delivery/content remain server-managed and are not localized by this client change.

The location form currently requires manually entered and confirmed WGS84 coordinates. Device GPS permission and online map correction are not implemented; no map/tile provider is configured. Local checks do not constitute hosted HTTPS, real email delivery, production photo-storage, target-device PWA installation, or live ML acceptance. Android Chrome/iPhone Safari and hosted acceptance remain open gates.

## Ops console (development)

`/ops` is a small read-only view of the classification pipeline: queue counts, job state, attempt history, model output, and real failures, refreshed every two seconds. It exists to watch the worker operate against the real backend; it is a development tool, not a product surface.

- It is gated by a local shared token (`OPS_CONSOLE_TOKEN`), not by a product role, so it grants no reporter, reviewer, or admin capability and leaves the Slice 2 reviewer surface untouched. The console is disabled entirely when the token is unset.
- It shows report identifiers, job state, attempts, model metadata, and error codes. It never shows reporter coordinates, descriptions, or identities.
- Expanding a job shows the stored report photo with the model's detection boxes overlaid, so a result can be checked against what the model actually saw. The photo bytes are served by a separate token-gated development route; the reporter-facing photo route stays session-scoped and ownership-checked.
- The console copy is English-only; it is not part of the bilingual reporter experience.

```sh
# 1. Set OPS_CONSOLE_TOKEN in .env and restart the app.
# 2. Seed demo reports through the real submission path (photo + report + queued job).
npm run ops:seed -- --image path/to/photo.jpg --count 3
# 3. Start the worker in another terminal.
npm run worker
# 4. Open http://localhost:3000/ops and paste the token.
```

`npm run ops:seed` reuses the production submission path, so seeded reports look and behave exactly like reporter submissions. A failed job keeps its report and attempt history and can be retried from the reporter report page.

## Validation commands

The harness check commands are native npm scripts: `npm run format`, `npm run lint`, `npm run static`, `npm run unit`, `npm run contract`, `npm run fuzz-smoke`, and `npm run fuzz-full`. Auth API tests use Better Auth's in-memory adapter and captured mail; database-backed acceptance still requires the PostgreSQL service described above.
