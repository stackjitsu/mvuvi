# Current BMU manual alignment

For current scope, read the [manual-aligned handoff](docs/handoffs/next-phase/09-bmu-manual-alignment.md), [implementation status](docs/handoffs/next-phase/08-work-packages.md), and [.harness/START-HERE.md](.harness/START-HERE.md). The local prototype supports BMU-assisted manual landings with trip context and separate-checker verification, plus fisher-linked landing and personal sale/cost views. It does not yet generate formal weighing slips or quarterly summaries. Full BMU accounting, banking, automatic levies and enforcement remain deferred. Historical content below does not override this scope.

# November field operations phase

Start at [.harness/START-HERE.md](.harness/START-HERE.md). Current specification: [field operations](docs/next-phase/spec.md); agent handoffs: [next-phase index](docs/handoffs/next-phase/README.md). Preserve the existing product while implementing the approved bounded additions. Historical text below records earlier implementation checkpoints and is not current scope authority.

# Mvuvi

Mvuvi is a community fisheries and environmental information product for selected coastal communities in Mombasa, Kenya. This workspace coordinates AI-assisted, specification-driven development of the Mvuvi frontend, backend, and ML integration boundary. A separate team owns the ML stack. The reusable harness starter remains stack-agnostic; the Mvuvi configuration and local workflow documents are tailored here.

## Current product focus

Make BMU-assisted fish landing records easier for fishers and attendants, and give BMUs vessel trips, SOS alerts, protected-area alerts and marine weather. Fishers can check linked landing weights and their own sale/cost entries. BMU staff reach the station after sign-in from their site capabilities; the local prototype is not KeFS registration, official accounting or a live scale connection.

The waste feature (community waste photo reports, their AI classification and human review, the Coastal waste workspace, waste-bin telemetry, referrals and drone waste surveys) was removed on 2026-11-10, together with its database tables and the offline draft mode that served it.

## Current project state

- Product specifications are in `.scratch/`.
- Project contexts and contracts are in `docs/architecture/` and `docs/contracts/`.
- Product source hierarchy is recorded in `docs/product-basis.md`.
- MVUVI-01 establishes the Next.js reporter account scaffold and auth contract. Persistent auth flows require local PostgreSQL; MailDev provides local verification/reset email inspection.
- The separately approved field-input extension adds private environmental observations at `/observations` and voluntary catch/sales records at `/catches`. Fisher self-service submission of both is now retired; existing records stay readable. Catch value is stored as integer cents (KES by default). Its UI currently uses a fishing-area text field; optional coordinates are API-supported but not exposed in that form.
- The reviewer workspace is at `/review`; it opens the aggregate issue map of field observations with marine weather by area. Reviewer access is provisioned only for an existing verified account with `npm run reviewer:provision -- --email <account>`; public signup remains reporter-only.
- `src/server/ml-adapter/` holds the ML service configuration used by the BMU species suggestions. The optional FastAPI wrapper for the local beta checkpoints lives in `ml-service/`; model weights are not committed.
- The harness manifest is active: its schema and all seven configured check commands have been verified. Production private object storage, hosted providers, device checks, and formal ML-team contract sign-off remain visible blockers in `.harness/blockers.md`.

## Dataset sources and acknowledgements

We gratefully acknowledge the open-data and model communities whose work supports the demos:

- **Fish-demo images:** 300 iNaturalist Research Grade observation photos, selected under their individual CC0 or CC BY licenses (53 CC0; 247 CC BY). iNaturalist observers and photographers retain their respective rights; CC BY attribution must accompany each image where required. The image-level attribution/license manifest is currently in the separately supplied `fish-species-demo-data/manifest.ndjson` and is not yet included in this repository. See [iNaturalist](https://www.inaturalist.org/) and its [observations API](https://api.inaturalist.org/v1/observations).
- **Fish-demo reference names and facts:** English common names from the [iNaturalist Taxa API](https://api.inaturalist.org/v1/taxa); Kiswahili names and biological facts from [FishBase](https://www.fishbase.se/). Per-species source records are linked in the catalog and demo.
- **Fish-demo pretrained encoder:** [BioCLIP](https://huggingface.co/imageomics/bioclip), from the Imageomics team; the 36-class classifier bundle was supplied separately and is not committed here.
- **Waste detector (in `ml-service/` only; the app no longer calls it):** the beta checkpoint is fine-tuned from the Mvuvi v3 T4 full run, with the original dataset classes remapped to `waste`. The separate ML team owns that dataset and model. The specific upstream dataset sources, licenses, and individual contributor credits are not recorded in this repository yet, so complete waste-dataset attribution remains pending confirmation from the dataset owner.

The fish-image source manifest should be published with the project before redistributing or presenting those images; this README is not a substitute for per-image CC BY attribution. We will add named dataset contributors only when the source records support accurate credit—no contributors or licenses are inferred.

## Project layout

- `.harness/`: pinned goal, active plan, task ledger, blockers, observations.
- `.scratch/waste-photo-reporting/`, `.scratch/reviewer-decisions/`: historical specifications for the removed waste feature.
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
   Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and optional `SMTP_USER`/`SMTP_PASSWORD` to use another SMTP-compatible development endpoint. No hosted email provider or credentials are configured by this scaffold.

If `BETTER_AUTH_URL` points to a temporary public tunnel while you also sign in from `http://localhost:3000`, add that exact local origin to the process/environment variable `BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000`. The canonical URL stays the tunnel URL for verification links; only explicitly listed HTTP(S) origins are trusted. Do not use wildcard origins.

The separate, local-only fish hackathon demo is at `/species-demo`. It requires the trusted classifier bundle in `ml-service/models/fish-species-demo/` and the added OpenCLIP/scikit-learn dependencies. It accepts one clear single-fish photo, returns up to three uncalibrated species suggestions, and does not save the photo. Each scientific label is joined to a sourced species profile containing common names, country-attributed Kiswahili names when recorded, family, habitat/depth, range, and maximum recorded size. The sources and local-validation caveats are shown with the facts. It does not support schools or mixed catches. No market-price data is included yet. See [`docs/contracts/species-classification-demo-v1.md`](docs/contracts/species-classification-demo-v1.md) and [`ml-service/README.md`](ml-service/README.md). This demo is not production-approved.

### Current local demo status (2026-10-26)

- The initial species demo is on GitHub (commit `9d6e91a`); the current species-facts update adds the sourced profile catalog described above. The local Next.js app is running at `http://localhost:3000`; sign in as a reporter, then open `/species-demo` (anonymous requests redirect to `/sign-in`).
- Both models are available in the same local ML service at `127.0.0.1:8000`: the waste detector loads `mvuvi-v3-waste-ft`, and the species endpoint loads the supplied 36-class BioCLIP classifier on its first request. The waste checkpoint is kept outside this repository under the local `MvuviNetWork` model directory; the species joblib bundle is in the Git-ignored `ml-service/models/fish-species-demo/` folder.
- Species suggestions now join to a checked-in static profile catalog (`src/features/species/species-catalog.json`), sourced from FishBase and iNaturalist (snapshot 2026-10-26). It shows country-attributed Kiswahili names when the source has them, plus cited biological facts. These terms are not yet validated with Mombasa landing-site communities; names may be shared or vary locally. No price data is wired yet.
- Local smoke checks returned a waste classification and a fish-species ranking from the same service. The fish warm-up used a training-dataset image; neither smoke check is an accuracy evaluation.
- **Current ML-service runtime is Python 3.12 with CPU-only PyTorch.** The machine's system Python 3.14 has CUDA-enabled PyTorch 2.14.0+cu130 and detects the NVIDIA T500, but that GPU build is not the runtime serving these endpoints yet. No CUDA package was installed for the Python 3.12 environment.
- For this loopback-only development run, the ML service has `ML_REQUIRE_AUTH=false` and binds only to `127.0.0.1`. Keep it local; restore bearer authentication before exposing the service beyond this machine. The demo is still not validated for schools, mixed catches, out-of-class fish, or production use.

The browser stores only the English/Kiswahili preference as a non-secret local preference. No service worker is registered; the app unregisters any worker an earlier version installed.

The language switcher translates Mvuvi UI copy only. Verification and password-reset email delivery/content remain server-managed and are not localized by this client change.

Environmental-observation locations support manual WGS84 entry, an explicit one-time browser GPS request, and opt-in MapLibre/Stadia map correction. Coordinates remain editable and require confirmation; GPS source and estimated accuracy are saved privately. Photo EXIF is not read. Opening the map shares the user's IP address and viewed map area with Stadia Maps; no report/photo/account data is sent. Optional catch coordinates are accepted by the API but are not currently shown in the catch form. Simulated browser checks are not real-device GPS accuracy/permission acceptance. Hosted Stadia domain authorization, real email, production photo storage, target-device PWA installation, and live ML acceptance remain open gates.

The production build normally fails closed for private photo routes because no hosted object-storage adapter is selected. For **localhost-only visual review** with the local private filesystem, set `MVUVI_LOCAL_REVIEW_FILESYSTEM_STORAGE=true`, retain an explicit `MVUVI_PRIVATE_PHOTO_DIR` outside `public/`, and set `BETTER_AUTH_URL=http://localhost:3000`. Bind Next to localhost. This opt-in is not suitable for a hosted deployment; do not enable it outside local review.

The field-input extension is intentionally limited to accepting private inputs: it does not add species-identification inference, GIS aggregation/public maps, weather alerts, rewards, or institutional response. See [`docs/gis-fisheries-data-readiness.md`](docs/gis-fisheries-data-readiness.md) for the separate data-readiness boundaries.

## Browser checks and synthetic screenshot evidence

```sh
DOTENV_CONFIG_PATH=/dev/null npm ci # Prevent Prisma's install hook loading .env
npx playwright install chromium # On supported Linux: add --with-deps if needed
npm run browser # API-fixture tests; service workers blocked
npm run browser:report
# Focus one emulation profile when iterating:
npm run browser -- --project=mobile-chromium
```

No `.env`, database, SMTP server, ML service, credentials, or manual sign-in is needed. Do **not** source `.env` for these checks. Port `127.0.0.1:3107` must be free; Playwright refuses to reuse an existing server. CI runs the suite on pull requests, main pushes, and manual dispatch without secrets or deployment access.

### API-fixture coverage and mock boundary

The browser tests run the real Next/React UI in Chromium with desktop and Pixel 7 mobile emulation, each in English and Kiswahili. They cover the fisher dashboard and landing details, BMU landing capture, trips and SOS, trip analytics, the checker's landing lookup, the public home page, assisted-account sign-in and recovery, the reviewer issue map with marine weather, and the public demo, with horizontal-overflow checks at screenshot checkpoints.

**All API responses in `npm run browser` are deterministic Playwright fixtures**, including auth responses. Unexpected API calls and external HTTP requests are aborted and fail the test. Nothing bypasses application authentication; no product route or source code is changed. Backend auth, authorization, persistence, and ML behavior are tested separately by the existing unit/contract/PostgreSQL suites—not proven by these browser fixtures.

Service workers are blocked so they cannot hide requests from the fixture boundary. The simulated geolocation flow does not prove physical-device GPS accuracy or permission behavior. This suite does not prove authenticated dashboard/sign-out, successful verification/reset token consumption, PWA installation, camera access, real email delivery, hosted HTTPS, live ML, Safari/iPhone compatibility, or actual-device acceptance. Mobile emulation is not an Android-device test. The browser server uses development mode with webpack; the existing production-build CI check remains separate.

### Environment isolation

`tests/browser/isolated-server.mjs` launches Next from an allowlisted temporary copy of application source/public assets and required config files, with only `node_modules` symlinked. It neither copies project env files nor runs the normal `dev`, `build`, worker, or Prisma CLI scripts. Nested source env files and symlinks fail closed. The child process receives a new minimal environment with synthetic placeholders, not inherited credentials or `NODE_OPTIONS`. A preload blocks outbound Node TCP sockets in Next and its workers; the browser separately blocks external HTTP and unconfigured APIs. Temporary files are removed on normal exit/signals; after a forced kill, remove only the abandoned `mvuvi-browser-*` directory under your OS's temporary directory.

This is intentional: inspection of the installed `@next/env` loader shows that `loadEnvConfig` reads `.env.development.local`, `.env.local`, `.env.development`, and `.env` from the app directory. Setting `NODE_ENV=test` still reads `.env`, and `__NEXT_PROCESSED_ENV` only affects processing **after file reads**; neither is a safe way to prevent loading a checkout's secrets. Regression tests invoke the real loader in an isolated synthetic checkout containing env canaries and verify that no env files or canary values are loaded. Existing project `.env` files are never read by this browser launcher.

### Artifact interpretation and retention

`test-results/` contains full-page `synthetic-*.png` checkpoint screenshots. `playwright-report/` links these attachments; failing tests also retain a screenshot, error context, and Playwright trace (inspect with `npx playwright show-trace <trace.zip>`). Videos are disabled. Screenshots contain only generated account details, synthetic coordinates/text, and a generated one-pixel PNG—not submitted/user photos. No approved pixel baselines are invented, and there are no `toHaveScreenshot` assertions: screenshots are review evidence, not a visual-design approval or pixel-regression guarantee. Locale assertions use the product's message catalog, with independent English/Kiswahili heading checks; they do not establish translation quality.

CI uploads only these two ignored artifact directories with **7-day retention**, including on test failure. No temporary app, env file, database dump, or browser storage-state file is uploaded. Treat traces as potentially sensitive if extending the tests; keep every future fixture synthetic and never point this suite at hosted services. Temporary build/dependency/cache files are never CI artifacts. A new local run replaces its previous test output; remove `playwright-report/` and `test-results/` when no longer needed.

## Validation commands

The harness check commands are native npm scripts: `npm run format`, `npm run lint`, `npm run static`, `npm run unit`, `npm run contract`, `npm run fuzz-smoke`, and `npm run fuzz-full`. Auth API tests use Better Auth's in-memory adapter and captured mail; database-backed acceptance still requires the PostgreSQL service described above.
