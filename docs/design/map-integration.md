# Reporter location map — MVUVI-MAP-01

The user authorized an evaluation implementation using **MapLibre GL JS + Stadia Maps** after evaluation signup. This supersedes the research document's pre-implementation authorization gate, not its outstanding coverage, privacy/legal, plan eligibility or physical-device acceptance gates.

## Behavior and boundary

- `MapLocationPicker` preserves the GPS, latitude/longitude and explicit confirmation controls. Only **Open map / Fungua ramani** imports `report-map.tsx`, the locally installed MapLibre renderer and its package CSS. No CDN, geocoder, auto-GPS, provider proxy or custom cache is used.
- The bilingual disclosure explains that Stadia receives the IP address and viewed map area. No photo, description, account ID, report ID or report payload is passed to MapLibre or Stadia. Tile areas still reveal geographic information; this is not local-only rendering.
- Request transformation explicitly uses origin-only referrers (not a private draft/report path) and same-origin credentials mode (not application cookies on provider requests).
- OSM Bright (`https://tiles.stadiamaps.com/styles/osm_bright.json`) is the initial higher-contrast style. MapLibre's attribution control is expanded rather than hidden or replaced; source-provided attribution remains visible. Do not obscure it in subsequent styling.
- A valid selected WGS84 pair centers the map and creates a pin, including `(0, 0)`. Blank, non-finite or out-of-range pairs have **no selected pin**; the initial viewport is an approximate Mombasa overview, not a reported location. Map clicks bound latitude and wrap longitude into the API's ranges. Manual/GPS changes update the marker.
- Map clicks explicitly update the form and its draft ref, cancel pending GPS results, clear GPS accuracy and confirmation, record `manual_entry`, clear stale errors, refresh the idempotency key and use the existing serialized account-bound draft save. Submission still requires separate confirmation. No API/schema/provenance extension is needed.
- The canvas has a localized accessible name; actual numeric inputs are the keyboard coordinate-selection alternative. All Mvuvi map controls use `type="button"`.
- Offline state closes an open map and cancels pending opens, showing a map-specific alert only for those active attempts or an explicit offline Open map action. Going offline without opting in (or after explicitly closing the map) does not add a map alert. Reconnection clears map-specific failure but does not auto-open it. Import failures, renderer/WebGL failures, context loss, provider errors and a 20-second initial-load deadline show a fallback message without removing coordinate/GPS controls. Close/unmount removes marker, map, listeners and load timer. Browser HTTP caching remains provider-controlled; no service-worker code changes or offline area downloads are introduced.

## Authentication and deployment

Official reference: <https://docs.stadiamaps.com/authentication/> (reviewed during implementation).

Stadia supports keyless local development when accessed through `localhost` or `127.0.0.1`; development traffic remains rate-limited. A LAN hostname/IP is not the same exception. For hosted use, the administrator must configure the deployment's allowed domain in Stadia's dashboard using **domain-based authentication**, which does not require an API key in client code. Ensure the deployed referrer policy permits the origin needed for domain authentication; do not switch to `no-referrer`. Domain provisioning, account access, billing and credentials are outside this task.

MapLibre is installed from npm (`maplibre-gl` 5.x; includes bundled worker support), not fetched from a CDN. No environment configuration or secret is introduced. A restrictive production CSP must be reviewed against the actual provider style's tile/glyph/sprite resources and MapLibre's bundled worker needs before rollout, rather than adding an unrestricted proxy.

## Local review evidence

The orchestrator exercised the real Stadia OSM Bright style in an env-free temporary Next development copy, using synthetic coordinates/account ID, Chromium software WebGL and blocked API routes. There were zero provider requests before **Open map**. GPS capture followed by a map click produced `manual_entry`, null GPS accuracy and an unchecked confirmation; the corrected coordinates persisted in IndexedDB and reopened through the saved draft ID. Map and attribution screenshots were inspected at 390, 768 and 1440px with no horizontal overflow or browser page errors. This is live basemap/renderer and synthetic local-draft evidence, not authenticated submission, hosted domain authorization or physical-device accuracy acceptance.

Local lint, static and targeted unit/auth/contract/fuzz-smoke checks passed (211 tests, one intentionally skipped PostgreSQL suite). Initial full-suite runs encountered an extended reporter-role fuzz timeout under resource contention. The unchanged fuzz test passed independently (8.75s), and the full suite then passed with bounded concurrency: `DOTENV_CONFIG_PATH=/dev/null RUN_POSTGRES_AUTH_INTEGRATION=0 npx vitest run --maxWorkers=1` — 214 tests passed, three skipped, 39.75s. No test timeout or auth implementation was changed. After the offline-alert and fixture-readiness follow-up, a fresh complete Playwright run passed all **16 English/Kiswahili desktop/mobile Chromium tests** (7.7m, exit 0): auth API fixtures, map opt-in/offline/unsupported-WebGL fallback, GPS provenance and draft persistence/retry/account isolation. The interrupted initial attempt is not counted as a passing run.

## Remaining acceptance

- Real hosted domain authentication, quota/plan eligibility, privacy/retention review and attribution acceptance by the deploying owner.
- Coastal Kenya landmark/shoreline completeness and OSM Bright outdoor contrast, low-end physical Android, Safari/WebGL, constrained connections and actual provider failure recovery.
- Production bundler verification of deferred JavaScript/CSS and a network trace confirming no provider access before opt-in and no private URL referrer leakage.
- Browser fixtures are synthetic and disallow external access. They are not live provider, GPS device or authenticated API acceptance; the separate local basemap smoke above intentionally accessed Stadia with synthetic locations only.
