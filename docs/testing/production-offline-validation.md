# Production offline validation — MVUVI-PROD-VALIDATION-01

## Result

**PASS for the isolated production-build + real-service-worker offline gate only.**

- Baseline: `e52d4b6aa11eb2af814210337d0f8e6a15a85483` (unchanged at completion).
- Owner: delegated production validation owner MVUVI-PROD-VALIDATION-01.
- Environment: Linux, Node `v26.1.0`, npm `11.13.0`, Next `16.4.3`, Vitest `5.0.4`; Chromium desktop and Pixel 7 emulation.
- Existing orchestrator edits to `.harness/plan.md` and `.harness/tasks.json` were present before validation and were not changed by this owner. This document is the only checkout file written by this owner.

## Commands and results

Both runners were placed in dedicated background tmux sessions so tool-call timeouts could not terminate validation. Commands ran from `/home/me/Documents/project/mvuvi`. `PATH` below is the shell's existing executable search path; no other inherited environment was passed.

### Production and browser gate

```bash
env -i PATH="$PATH" HOME=/home/me \
  DOTENV_CONFIG_PATH=/dev/null RUN_POSTGRES_AUTH_INTEGRATION=0 \
  NEXT_TELEMETRY_DISABLED=1 \
  npm run browser:offline -- \
  --reporter=list --output=/tmp/mvuvi-prod-validation-browser-results
```

- Started: `2026-10-27T10:27:59Z`; completed: `2026-10-27T10:35:01Z`.
- Wall runtime: **422 seconds**; Playwright reported **7.0 minutes**, including launcher setup.
- Exit: **0**; **6 passed, 0 failed, 0 skipped**, one worker, no retries.
- Three cases ran for each of `offline-desktop` and `offline-mobile`:
  1. Actual worker control, offline document reload, root/private-navigation fallback.
  2. Offline draft text/photo recovery after reload and `draftId` fallback, account-scoped local visibility; English desktop and Kiswahili mobile.
  3. Cache allowlist limited to generic shell/static assets, no private document/API/photo fixture availability offline.
- CLI options only redirected output and replaced the HTML reporter with the list reporter; test scope, assertions, timeout and retry configuration were unchanged.

The existing `tests/browser/offline-server.mjs` created `/tmp/mvuvi-browser-oZ2YNz`, copied the current allowlisted source/configuration and lockfile without dotenv files or source symlinks, then executed:

```text
npm ci --ignore-scripts --include=dev --no-audit --no-fund --registry=https://registry.npmjs.org --cache=/tmp/mvuvi-browser-oZ2YNz/npm-cache
node /tmp/mvuvi-browser-oZ2YNz/node_modules/next/dist/bin/next build
node /tmp/mvuvi-browser-oZ2YNz/node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3109
```

Installation used the temporary app as HOME and `/dev/null` as npm user config. The launcher constructs its own minimal synthetic environment, with telemetry disabled, mock ML mode and a deliberately unusable loopback database URL. No checkout dotenv or real credentials are forwarded. Its runtime outbound-socket guard is intentionally omitted during the build for Turbopack compiler IPC. Successful startup and six completed production browser cases establish successful fresh install and Next production build; default Playwright web-server stdout is suppressed, so the log does not contain detailed build timings/output. This is the launcher's `next build`, not the checkout's `npm run build` (which additionally runs Prisma generation).

**Current MapLibre was included:** the copy includes `src/features/reports/report-map.tsx`, its `maplibre-gl` import and package CSS, and the current package/lockfile (`maplibre-gl` dependency `^5.24.0`). During execution the production build generated `.next/BUILD_ID`; inspection found MapLibre references in `.next/static/chunks/364u669f5xmvr.js` and `.next/static/chunks/2onuoye2b_g2z.css`. This verifies bundling, not live map rendering, deferred-load network behavior or provider acceptance.

Non-fatal install output: npm reported the installed ESLint version as unsupported and advertised a newer npm release. No dependency fixes or upgrades were attempted.

### Focused safety regressions

Run only after production build had finished and the production server/browser tests were already running:

```bash
env -i PATH="$PATH" HOME=/home/me \
  DOTENV_CONFIG_PATH=/dev/null RUN_POSTGRES_AUTH_INTEGRATION=0 \
  ./node_modules/.bin/vitest run \
  tests/unit/browser-isolation.test.ts \
  tests/unit/offline-boundary.test.ts \
  tests/unit/offline-service-worker.test.ts \
  --maxWorkers=1 --no-cache \
  --fsModuleCachePath=/tmp/mvuvi-prod-validation-vitest-cache
```

- Started: `2026-10-27T10:34:57Z`; completed: `2026-10-27T10:35:08Z`.
- Wall runtime: **12 seconds**; Vitest reported **6.80 seconds**.
- Exit: **0**; **3 files / 18 tests passed**, no failures or skips.
- Coverage: env-file/symlink rejection, actual Next env-loader canary, fresh dependency-copy isolation, minimal runtime environment and socket blocking; fail-closed HTTP forwarding and synthetic fixtures; service-worker navigation and privacy behavior.

## Evidence and cleanup

- Browser command runner/log/exit: `/tmp/mvuvi-prod-validation-run.sh`, `/tmp/mvuvi-prod-validation-run.log`, `/tmp/mvuvi-prod-validation-browser.exit`.
- Unit runner/log/exit: `/tmp/mvuvi-prod-validation-unit-run.sh`, `/tmp/mvuvi-prod-validation-unit.log`, `/tmp/mvuvi-prod-validation-unit.exit`.
- Browser artifacts: `/tmp/mvuvi-prod-validation-browser-results/`, including English desktop and Kiswahili mobile recovered-draft screenshots and `.last-run.json`.
- The launcher removed its own temporary app, fresh dependencies and npm cache. Final checks confirmed `/tmp/mvuvi-browser-oZ2YNz` absent and no listeners on ports 3108/3109. The two dedicated runner tmux sessions exited normally. Logs/screenshots are retained as evidence; `/tmp` artifacts are not durable across host cleanup.
- User preview/mail services were not stopped, restarted or modified; ports 3000/1080 remained listening. No migrations, seeds, account/role changes, commit, push or deployment occurred.

## Limitations and remaining gates

This is **not hosted HTTPS, authenticated backend, Safari, physical-device or full release validation**. Remembered synthetic reporter IDs are local workspace scope, not authenticated sessions. The external fail-closed HTTP boundary serves synthetic private probes and forwards only offline shell/worker/static GET requests; runtime sockets and browser CSP block provider/backend access. No real DB, email, ML service, Stadia account or live provider was exercised. Dependency downloads were the permitted external operation.

This suite does not validate sign-out cleanup, reconnection submission, actual camera/GPS permissions, installation, real provider rendering/domain authorization, referrer privacy, low-end device performance or full application acceptance. It does not prove that the production build itself was socket-sandboxed: the existing launcher deliberately disables the TCP preload during compilation. General format/lint/static/contract/fuzz and PostgreSQL integration suites were not run for this read-only validation task; unrun checks are not claimed as passes. The testing-contract document's historical unconfigured-adapter statement was not changed or treated as a pass.
