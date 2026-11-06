# Current BMU manual alignment

For current scope, read the [manual-aligned handoff](docs/handoffs/next-phase/09-bmu-manual-alignment.md), [implementation status](docs/handoffs/next-phase/08-work-packages.md), and [.harness/START-HERE.md](.harness/START-HERE.md). The local prototype supports BMU-assisted manual landings with trip context and separate-checker verification, plus fisher-linked landing and personal sale/cost views. It does not yet generate formal weighing slips or quarterly summaries. Environmental teams have a separate human-review and prepared-referral workflow; preparing a package does not send it. Full BMU accounting, banking, automatic levies and enforcement remain deferred. Historical content below does not override this scope.

# November field operations phase

Start at [.harness/START-HERE.md](.harness/START-HERE.md). Current specification: [field operations](docs/next-phase/spec.md); agent handoffs: [next-phase index](docs/handoffs/next-phase/README.md). Preserve the existing product while implementing the approved bounded additions. Historical text below records earlier implementation checkpoints and is not current scope authority.

# Mvuvi

Mvuvi is a community fisheries and environmental information product for selected coastal communities in Mombasa, Kenya. This workspace coordinates AI-assisted, specification-driven development of the Mvuvi frontend, backend, and ML integration boundary. A separate team owns the ML stack. The reusable harness starter remains stack-agnostic; the Mvuvi configuration and local workflow documents are tailored here.

## Current product focus

Make BMU-assisted fish landing records easier for fishers and attendants, while giving assigned environmental teams a distinct coastal-waste evidence workflow. Fishers can check linked landing weights and their own sale/cost entries without being assigned waste-monitoring work. BMU and environmental dashboards are selected from site capabilities after sign-in; the local prototype is not KeFS registration, official accounting, a live scale/drone connection, or referral dispatch.

## Original delivery baseline

Deliver a mobile-first, installable PWA for private waste-observation reporting. Slice 1 lets authenticated community reporters save offline drafts, submit a photo and confirmed location, and receive an asynchronous AI classification suggestion. Slice 2 adds human review and auditable verification. Classification suggestions and human verification remain distinct states.

## Current project state

- Product specifications are in `.scratch/`.
- Project contexts and contracts are in `docs/architecture/` and `docs/contracts/`.
- Product source hierarchy is recorded in `docs/product-basis.md`.
- MVUVI-01 establishes the Next.js reporter account scaffold and auth contract. Persistent auth flows require local PostgreSQL; MailDev provides local verification/reset email inspection.
- MVUVI-02 adds private report submission, history, photo retrieval, corrections, and a durable queued classification job.
- The separately approved field-input extension adds private environmental observations at `/observations` and voluntary catch/sales records at `/catches`; these are not waste reports and do not enqueue classification. Catch value is stored as integer cents (KES by default). Its UI currently uses a fishing-area text field; optional coordinates are API-supported but not exposed in that form.
- The reviewer workspace is at `/reviewer`. Reviewer access is provisioned only for an existing verified account with `npm run reviewer:provision -- --email <account>`; public signup remains reporter-only. AI classification and human review remain separate.
- The beta classification worker and ML adapter live in `src/workers/` and `src/server/ml-adapter/`. The optional FastAPI wrapper for the local beta checkpoints lives in `ml-service/`; model weights are not committed.
- The harness manifest is active: its schema and all seven configured check commands have been verified. Production private object storage, hosted providers, device checks, and formal ML-team contract sign-off remain visible blockers in `.harness/blockers.md`.

## Dataset sources and acknowledgements

We gratefully acknowledge the open-data and model communities whose work supports the demos:

- **Fish-demo images:** 300 iNaturalist Research Grade observation photos, selected under their individual CC0 or CC BY licenses (53 CC0; 247 CC BY). iNaturalist observers and photographers retain their respective rights; CC BY attribution must accompany each image where required. The image-level attribution/license manifest is currently in the separately supplied `fish-species-demo-data/manifest.ndjson` and is not yet included in this repository. See [iNaturalist](https://www.inaturalist.org/) and its [observations API](https://api.inaturalist.org/v1/observations).
- **Fish-demo reference names and facts:** English common names from the [iNaturalist Taxa API](https://api.inaturalist.org/v1/taxa); Kiswahili names and biological facts from [FishBase](https://www.fishbase.se/). Per-species source records are linked in the catalog and demo.
- **Fish-demo pretrained encoder:** [BioCLIP](https://huggingface.co/imageomics/bioclip), from the Imageomics team; the 36-class classifier bundle was supplied separately and is not committed here.
- **Waste detector:** the beta checkpoint is fine-tuned from the Mvuvi v3 T4 full run, with the original dataset classes remapped to `waste`. The separate ML team owns that dataset and model. The specific upstream dataset sources, licenses, and individual contributor credits are not recorded in this repository yet, so complete waste-dataset attribution remains pending confirmation from the dataset owner.

The fish-image source manifest should be published with the project before redistributing or presenting those images; this README is not a substitute for per-image CC BY attribution. We will add named dataset contributors only when the source records support accurate credit—no contributors or licenses are inferred.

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

If `BETTER_AUTH_URL` points to a temporary public tunnel while you also sign in from `http://localhost:3000`, add that exact local origin to the process/environment variable `BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000`. The canonical URL stays the tunnel URL for verification links; only explicitly listed HTTP(S) origins are trusted. Do not use wildcard origins.

## Local classification worker

The backend persists classification jobs but does not run inference in the request path. Start the worker separately after configuring the `ML_*` values from `.env.example` (step 7 shows how to load `.env`):

```sh
npm run worker
```

The worker uses the live HTTP adapter by default. Set `ML_MODE=mock` and `ML_MOCK_OUTCOME` to one of `completed`, `needs_review`, `no_match`, `invalid_input`, `timeout`, `transient`, or `permanent` for deterministic application tests. `ML_WORKER_ONCE=true` drains the current queue and exits.

`ML_CLAIM_LEASE_MS` controls stale-claim recovery: a job that stays `processing` longer than this lease (default `120000`, minimum `5000`, maximum `1800000`) is treated as interrupted by the next worker, which requeues it with all attempt history preserved. The interrupted attempt row is marked `CLAIM_LEASE_EXPIRED`, and completion/failure writes from the interrupted claim stay fenced out. Keep the lease comfortably above the ML request timeout (`ML_REQUEST_TIMEOUT_MS`) so a slow-but-live response is not treated as an interruption.

To run the local beta model, follow [`ml-service/README.md`](ml-service/README.md), then point `ML_SERVICE_URL` and `ML_SERVICE_TOKEN` at that service. `ML_MODEL_ID` selects `mvuvi-v3-waste-ft`, the only waste-report model: a single-class `waste` detector. The ML service, adapter, and classifier remain beta scope; no live ML acceptance is claimed.

The separate, local-only fish hackathon demo is at `/species-demo`. It requires the trusted classifier bundle in `ml-service/models/fish-species-demo/` and the added OpenCLIP/scikit-learn dependencies. It accepts one clear single-fish photo, returns up to three uncalibrated species suggestions, and does not save the photo or create a waste report. Each scientific label is joined to a sourced species profile containing common names, country-attributed Kiswahili names when recorded, family, habitat/depth, range, and maximum recorded size. The sources and local-validation caveats are shown with the facts. Its API is separate from the waste endpoint and does not support schools or mixed catches. No market-price data is included yet. See [`docs/contracts/species-classification-demo-v1.md`](docs/contracts/species-classification-demo-v1.md) and [`ml-service/README.md`](ml-service/README.md). This demo is not production-approved.

### Current local demo status (2026-10-26)

- The initial species demo is on GitHub (commit `9d6e91a`); the current species-facts update adds the sourced profile catalog described above. The local Next.js app is running at `http://localhost:3000`; sign in as a reporter, then open `/species-demo` (anonymous requests redirect to `/sign-in`).
- Both models are available in the same local ML service at `127.0.0.1:8000`: the waste detector loads `mvuvi-v3-waste-ft`, and the species endpoint loads the supplied 36-class BioCLIP classifier on its first request. The waste checkpoint is kept outside this repository under the local `MvuviNetWork` model directory; the species joblib bundle is in the Git-ignored `ml-service/models/fish-species-demo/` folder.
- Species suggestions now join to a checked-in static profile catalog (`src/features/species/species-catalog.json`), sourced from FishBase and iNaturalist (snapshot 2026-10-26). It shows country-attributed Kiswahili names when the source has them, plus cited biological facts. These terms are not yet validated with Mombasa landing-site communities; names may be shared or vary locally. No price data is wired yet.
- Local smoke checks returned a waste classification and a fish-species ranking from the same service. The fish warm-up used a training-dataset image; neither smoke check is an accuracy evaluation.
- **Current ML-service runtime is Python 3.12 with CPU-only PyTorch.** The machine's system Python 3.14 has CUDA-enabled PyTorch 2.14.0+cu130 and detects the NVIDIA T500, but that GPU build is not the runtime serving these endpoints yet. No CUDA package was installed for the Python 3.12 environment.
- For this loopback-only development run, the ML service has `ML_REQUIRE_AUTH=false` and binds only to `127.0.0.1`. Keep it local; restore bearer authentication before exposing the service beyond this machine. The demo is still not validated for schools, mixed catches, out-of-class fish, or production use.

The browser stores only the English/Kiswahili preference as a non-secret local preference. The service worker may retain only the generic offline workspace shell and Next.js static build assets; private pages, API responses, photos, report data, and credentials are never cached. Submitted report history/details still require a connection. Offline drafts remain in the separate account-bound local workspace and are submitted only by an explicit online action.

The language switcher translates Mvuvi UI copy only. Verification and password-reset email delivery/content remain server-managed and are not localized by this client change.

Waste-report and environmental-observation locations support manual WGS84 entry, an explicit one-time browser GPS request, and opt-in MapLibre/Stadia map correction. Coordinates remain editable and require confirmation; GPS source and estimated accuracy are saved privately. Photo EXIF is not read. Opening the map shares the user's IP address and viewed map area with Stadia Maps; no report/photo/account data is sent. Optional catch coordinates are accepted by the API but are not currently shown in the catch form. Simulated browser checks are not real-device GPS accuracy/permission acceptance. Hosted Stadia domain authorization, real email, production photo storage, target-device PWA installation, and live ML acceptance remain open gates.

The production build normally fails closed for private photo routes because no hosted object-storage adapter is selected. For **localhost-only visual review** with the local private filesystem, set `MVUVI_LOCAL_REVIEW_FILESYSTEM_STORAGE=true`, retain an explicit `MVUVI_PRIVATE_PHOTO_DIR` outside `public/`, and set `BETTER_AUTH_URL=http://localhost:3000`. Bind Next to localhost. This opt-in is not suitable for a hosted deployment; do not enable it outside local review.

The field-input extension is intentionally limited to accepting private inputs: it does not add species-identification inference, GIS aggregation/public maps, weather alerts, rewards, or institutional response. See [`docs/gis-fisheries-data-readiness.md`](docs/gis-fisheries-data-readiness.md) for the separate data-readiness boundaries.

## Browser checks and synthetic screenshot evidence

```sh
DOTENV_CONFIG_PATH=/dev/null npm ci # Prevent Prisma's install hook loading .env
npx playwright install chromium # On supported Linux: add --with-deps if needed
npm run browser # API-fixture tests; service workers blocked
npm run browser:offline # Six real-worker tests against a temporary production build
npm run browser:report
# Offline HTML report: npx playwright show-report playwright-report/offline
# Focus one emulation profile when iterating:
npm run browser -- --project=mobile-chromium
```

No `.env`, database, SMTP server, ML service, credentials, or manual sign-in is needed. Do **not** source `.env` for these checks. Ports `127.0.0.1:3107` (API fixtures), `3108` (offline boundary), and `3109` (isolated production Next) must be free; Playwright refuses to reuse an existing server. CI runs both suites on pull requests, main pushes, and manual dispatch without secrets or deployment access.

### API-fixture coverage and mock boundary

Twelve browser tests run the real Next/React UI in Chromium with desktop (1280×720) and Pixel 7 mobile emulation, each in English and Kiswahili. They exercise:

- Registration validation and a generic successful response; rejected unverified sign-in and password-recovery feedback; language selection retained across navigation.
- The public offline workspace: no-account state, real IndexedDB draft creation, image selection/preview, coordinate confirmation invalidation, saved text/photo restoration across reloads, and isolation between two remembered synthetic account IDs.
- User-initiated browser geolocation using synthetic browser coordinates: editable coordinate values, approximate accuracy display, reconfirmation after edits, and separate source/accuracy metadata in the submitted report fixture.
- Offline submission disabling in an already-open form, reconnect without automatic submission, explicit submission, network-failure preservation, same-idempotency-key retry with matching multipart contents, separate submitted/queued feedback, and draft removal after fixture success.
- Horizontal-overflow checks at screenshot checkpoints in both layouts.

**All API responses in `npm run browser` are deterministic Playwright fixtures**, including auth responses and report acceptance. The tests seed only the offline workspace's remembered reporter ID in IndexedDB, not a session or credential. Unexpected API calls and external HTTP requests are aborted and fail the test. Nothing bypasses application authentication; no product route or source code is changed. Backend auth, authorization, persistence, durable jobs, and ML behavior are tested separately by the existing unit/contract/PostgreSQL suites—not proven by these browser fixtures.

Service workers are blocked so they cannot hide requests from the fixture boundary. The simulated geolocation flow does not prove physical-device GPS accuracy or permission behavior. This suite does not prove offline document reload/navigation, service-worker caching, authenticated dashboard/sign-out, server report history/detail/classification screens, successful verification/reset token consumption, PWA installation, camera access, real email delivery, hosted HTTPS, live ML, Safari/iPhone compatibility, or actual-device acceptance. Mobile emulation is not an Android-device test. The browser server uses development mode with webpack; the existing production-build CI check remains separate.

### Real service-worker offline coverage

`npm run browser:offline` uses a separate configuration with service workers **enabled**, a production Next build, desktop Chromium and Pixel 7 emulation (three tests each):

- Worker-controlled document reload while offline, plus root, dashboard and report-route document fallbacks to the generic workspace.
- Offline creation/save and document reload recovery of synthetic draft text, coordinates, confirmation and a renderable one-pixel photo; `/reports/new` fallback preserves `draftId` (or `new=1`). Switching the remembered reporter ID hides the draft and photo; switching back restores access. Recovery runs in English on desktop and Kiswahili on mobile.
- Cache Storage enumeration accepts only the generic `/offline` document and same-origin Next static assets, with no saved draft text/remembered ID in the shell. Private-document denial and explicitly labeled synthetic API/photo probes are not cached or available offline. The photo probe returns a generated PNG; **neither probe is an authenticated backend response**.

The API-fixture suite blocks workers, and its fixture-only meaning is unchanged. Neither suite proves authenticated backend offline behavior, account/session authorization, installation, physical-device/browser restart persistence, Safari support or hosted acceptance. Service-worker negative controls were exercised only in a temporary app: disabling fetch handling breaks offline reload; dropping the fallback `draftId` breaks recovery navigation; caching API probes breaks the cache allowlist assertion. No product code was changed to force these failures.

### Environment isolation

`tests/browser/isolated-server.mjs` launches Next from an allowlisted temporary copy of application source/public assets and required config files, with only `node_modules` symlinked. It neither copies project env files nor runs the normal `dev`, `build`, worker, or Prisma CLI scripts. Nested source env files and symlinks fail closed. The child process receives a new minimal environment with synthetic placeholders, not inherited credentials or `NODE_OPTIONS`. A preload blocks outbound Node TCP sockets in Next and its workers; the browser separately blocks external HTTP and unconfigured APIs. Temporary files are removed on normal exit/signals; after a forced kill, remove only the abandoned `mvuvi-browser-*` directory under your OS's temporary directory.

`tests/browser/offline-server.mjs` reuses that allowlist but installs real temporary dependencies using `npm ci --ignore-scripts --include=dev`, a fresh temporary npm cache and the official npm registry (network access/disk space required). It does not symlink dependencies or run the product build/Prisma scripts. Generated Prisma source must already exist from the documented dependency installation. The env-free `next build` has no TCP preload because Turbopack requires compiler IPC; it has only dead-loopback synthetic database placeholders and no project credentials. `next start` then runs with the TCP guard restored. This is scoped test isolation, not an OS network sandbox.

A separate loopback HTTP boundary forwards only GET `/offline`, `/service-worker.js` and safe `/_next/static/` asset paths to Next. All actual auth/API/private-document requests are refused before reaching Next; only two exact synthetic API/photo paths return labeled fixtures. A self-only connect/worker CSP constrains browser requests. This boundary applies to worker-owned requests too: **offline isolation does not rely on `context.route`, which service workers can bypass**. Real-loopback regression tests verify forwarding/refusal and probe labeling. No fake app HTML or product auth bypass exists. The production launcher allows six minutes for preparation; CI's browser job has a twenty-minute bound for dependency/browser installation and both suites.

This is intentional: inspection of the installed `@next/env` loader shows that `loadEnvConfig` reads `.env.development.local`, `.env.local`, `.env.development`, and `.env` from the app directory. Setting `NODE_ENV=test` still reads `.env`, and `__NEXT_PROCESSED_ENV` only affects processing **after file reads**; neither is a safe way to prevent loading a checkout's secrets. Regression tests invoke the real loader in an isolated synthetic checkout containing env canaries and verify that no env files or canary values are loaded. Existing project `.env` files are never read by this browser launcher.

### Artifact interpretation and retention

`test-results/` contains full-page `synthetic-*.png` checkpoint screenshots. `playwright-report/` links these attachments; failing tests also retain a screenshot, error context, and Playwright trace (inspect with `npx playwright show-trace <trace.zip>`). Videos are disabled. Screenshots contain only generated account details, synthetic coordinates/text, and a generated one-pixel PNG—not submitted/user photos. No approved pixel baselines are invented, and there are no `toHaveScreenshot` assertions: screenshots are review evidence, not a visual-design approval or pixel-regression guarantee. Locale assertions use the product's message catalog, with independent English/Kiswahili heading checks; they do not establish translation quality.

CI uploads only these two ignored artifact directories with **7-day retention**, including on test failure. No temporary app, env file, database dump, or browser storage-state file is uploaded. Treat traces as potentially sensitive if extending the tests; keep every future fixture synthetic and never point this suite at hosted services. The offline suite writes only `test-results/offline/` and `playwright-report/offline/`; the original suite replaces the parent output directories, so run the original suite first if retaining both. Temporary build/dependency/cache files are never CI artifacts. A new local run replaces its previous test output; remove `playwright-report/` and `test-results/` when no longer needed.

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
