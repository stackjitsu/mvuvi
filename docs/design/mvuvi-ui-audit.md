# Mvuvi UI audit and redesign direction

Status: user-approved direction; implementation is in progress under `MVUVI-UI-OVERHAUL-01`.
Updated: 2026-10-29

## Scope

This redesign covers the public report entry, authenticated reporter workspace, reviewer shell and primary form/action components. It does not change authentication, report behavior, API contracts, service-worker policy, ML behavior or data access.

The application is a mobile-first community waste-reporting PWA. The user should understand
three things quickly:

1. Mvuvi helps them record a real waste observation.
2. A local draft is not yet a submitted report.
3. An AI suggestion is not a human or environmental verification.

## Current evidence

The installed taste inspector was run against the live local app at:

- `/sign-in`
- `/offline`
- `/ops`

It rendered 1440px, 768px and 390px views. Temporary screenshots were inspected locally
and then removed from the checkout. The earlier browser acceptance screenshots remain the
behavioral evidence; they are not visual-design approval.

### Findings

- **Generic identity:** the UI is primarily Arial, pale slate backgrounds, rounded white
  cards and teal buttons. It reads as a starter form rather than a coastal reporting tool.
- **Weak first-screen composition:** sign-in is a centered card surrounded by a large empty
  field; offline and disabled-ops screens leave most of the desktop viewport empty.
- **Resting elevation is overused:** multiple cards use shadows where a quiet surface tone or
  border would be clearer and calmer.
- **Micro-label noise:** ops uses tiny uppercase/tracked labels and status pills. This reduces
  readability and conflicts with the product's bilingual, mobile-first audience.
- **App semantics are incomplete:** the offline surface has no `h1` according to the inspector;
  the ops surface has no heading hierarchy visible to the app inspector.
- **Staff surface has no useful state:** `/ops` currently communicates only that the console is
  disabled. It should eventually be the shell for operations, analytics, hotspots and response
  modules, with honest empty states rather than a blank canvas.
- **Mobile is structurally acceptable but not intentionally composed:** the sign-in form fits,
  but the hierarchy and language switcher need clearer grouping and stronger product identity.

## 2026-10-29 screenshot review

The user-provided 1920px reporter-home capture confirmed that the first pass still read as unfinished: the content column was too narrow for desktop, the ocean motif crossed the hero copy, a stretched two-column grid left a conspicuous blank area, and the home offered links rather than in-app coastal intelligence. Follow-up work widens both reporter and reviewer canvases, confines the wave motif to a restrained lower edge, aligns dashboard panels to their actual content, and places KMD marine forecast links beside personal field records. The screenshot is direct user feedback, not acceptance; further visual inspection is still required.

The reporter home now includes a server-fetched coastal outlook for four manually selected broad areas, defaulting to Mombasa. It displays explicitly selected ECMWF WAM wave and ECMWF IFS weather model data distributed by Open-Meteo, forecast-valid/checked times, partial outage states, provider/model attribution, and official KMD daily/seven-day links. Fixed area points are server-side; no GPS/report coordinates are sent. This is coarse model guidance—not KMD output, measurement, navigation advice, or a safety alert. The non-commercial prototype use was approved by the user on 2026-10-29; Open-Meteo's non-commercial terms, attribution, CC BY 4.0, rate limits and production restrictions still apply. See `docs/contracts/coastal-brief-v1.md` and `docs/gis-fisheries-data-readiness.md`. The `ReporterHomeOverview` plus coastal card was visually checked using a synthetic API fixture in English/Kiswahili at 390/768/1440/1920px. This does not verify authenticated server/session behavior.

Under `MVUVI-REVIEWER-LIVE-MAP-01`, the reviewer issue-map component now auto-displays four approximate forecast-area markers with the separate hourly wave/weather summaries, retains the real thresholded issue-cell layer, and shows a page-session in-app notice when a new current-month cell becomes eligible. It now exposes independent report-cell and forecast-marker toggles and a disabled satellite layer with its access requirements. The map tests use synthetic API responses and a locally stubbed basemap style; bilingual mobile/desktop screenshots at 390/768/1440px were checked. They do not prove authenticated reviewer access, live Stadia tile delivery, database execution, or satellite imagery. Sentinel/GEE imagery and climate datasets remain visibly disconnected pending approved project/source access.

On 2026-10-30, `/demo` became a public, no-sign-in judge hub linked from the landing page. Its four keyboard-navigable stations cover a feature-phone USSD journey, deterministic cycling synthetic water readings, a three-case local agency workload, and a schematic GIS layer explainer. The agency workload has local triage/status counts and an acknowledgement→action→closure timeline. English/Kiswahili Chromium tests cover the landing link, all interactions, reset, no API/external requests, and responsive screenshots at 390/768/1440px. Visual review confirms the GIS drawing is clearly marked as a schematic and never represented as a satellite scene; these simulations do not claim live sensor, telecom, agency, map-provider, or database integration.

## Direction

Use a **light framed-sheet workspace** with a coastal field palette, not a dark dashboard kit
and not a generic landing-page hero.

The user-approved direction is a **high-contrast coastal field workspace**: ocean-inspired but calm, legible outdoors, and practical on low-end phones.

- Sea-mist canvas and paper-like work surfaces stay light for sunlight readability.
- Deep ocean ink anchors headings and reviewer navigation; teal/lagoon is reserved for primary actions and active navigation.
- Sand/coral accents carry caution and safety states only.
- Quiet borders and selective elevation establish hierarchy without card overload.
- System sans typography keeps the app reliable offline; no remote font dependency.
- Sentence-case labels, no emoji icons, no unexplained metrics, and no decorative claims of live data.

The product-specific idea is:

> A Mvuvi screen should feel like a field notebook that turns one observation into a clear,
> private next step.

For reporter screens, the dominant object is the report/photo and its state. For staff screens,
the dominant object is the next operational decision: a failed job, an automated signal or a
work queue—not decorative KPIs.

## Shared token proposal

Use Tailwind v4 semantic tokens in `src/app/globals.css`; components consume tokens rather than raw palette hex values. The initial implementation uses a sea-mist canvas, white surfaces, deep-ocean ink, lagoon action color, sand/reef alerts, and a high-contrast focus color. Contrast must be checked for foreground/background pairs. Body text remains at least 16px where practical on mobile; touch targets are at least 44px with visible separation.

Shared controls use primary, secondary, quiet, and destructive variants with consistent focus, disabled, hover, and pressed states. Motion is short and functional, and `prefers-reduced-motion` removes nonessential animation. Mobile reporter navigation prioritizes Home, Report, Observe, Catch, and More; lower-frequency prototypes/account actions stay in the More drawer.

**Three.js decision:** do not put a WebGL scene in reporting, auth, or offline-critical routes. Those screens benefit more from a small local SVG/CSS ocean motif than a heavy runtime, battery use, and offline bundle cost. Consider a separately lazy-loaded Three.js scene only for an optional non-critical storytelling surface after a concrete need and mobile/offline budget are agreed.

## Reporter workspace

### Navigation

Desktop keeps a collapsible labelled sidebar. Mobile uses a compact wordmark/language top bar, a five-item labelled bottom bar for the most common tasks, and a keyboard/focus-safe More drawer for offline, account and prototype destinations. The active destination remains clear on deep report routes.

### Screen questions

- Sign-in: **Can I enter my private reporter space?**
- Register: **Can I create my reporter account and understand verification?**
- Offline: **What can I safely recover on this device?**
- Reporter dashboard: **What happened to my reports?**
- New report: **Can I capture and save this observation without losing it?**
- Report detail: **What is the current submission and AI-suggestion state?**

The report form should use one dominant primary action at a time. Draft, submitted and AI
states must remain visually and verbally separate.

## Unified staff workspace

Use one staff shell with protected modules rather than four unrelated dashboards:

```text
/staff/operations
/staff/analytics
/staff/hotspots
/staff/response
```

The current development token is not a production auth design. The future shell needs role-based
backend authorization. Analytics and hotspot views must use aggregated signals; they must not expose
raw reporter identities or exact public coordinates. Institutional response is not implemented and
must have an honest unavailable/empty state until its data contract exists.

### Staff screen questions

- Operations: **What needs attention in the classification pipeline?**
- Analytics: **What pattern is changing over the selected period?**
- Hotspots: **Where are automated waste signals clustering, and how certain is that signal?**
- Response: **Which authorized signal has a next action?**

No invented counts, charts, hotspots or response records should be added merely to make the screen
look full.

## Motion, rendering and channel reach

Use CSS/SVG for a lightweight ocean horizon and restrained component transitions. Motion must not convey data or be required to understand state; every animation respects reduced-motion settings. Keep all primary reporting flows usable without WebGL, remote fonts or large new JavaScript dependencies.

USSD is a separate follow-up feasibility study (`MVUVI-USSD-FEASIBILITY-01`) after the visual refresh. It must first resolve carrier/aggregator access, commercial approval, bilingual menu/session constraints, privacy and the current photo-required report flow. No shortcode/provider is selected or provisioned by this visual task.

## Implementation order

1. Establish ocean/coastal semantic tokens and shared button/control primitives.
2. Improve reporter mobile/desktop navigation and reviewer navigation.
3. Refresh public entry/auth, report capture/history/detail, offline and reviewer workbench surfaces.
4. Add only lightweight, reduced-motion-aware CSS/SVG feedback; keep Three.js out of critical PWA flows unless later evidence justifies it.
5. Run browser/accessibility/visual review at 390, 768 and 1440 widths in English and Kiswahili; preserve authenticated behavior and offline acceptance.

Each implementation task must preserve the existing route behavior and run the relevant browser
and configured checks. No backend or auth changes are part of the visual redesign unless a separate
approved task is created.

## Explicit non-goals

- No React Native migration.
- No Tailwind version migration.
- No new map provider.
- No hotspot algorithm or public map in the visual redesign.
- No human-review requirement; uncertain AI outputs remain clearly labelled as automated signals.
- No fabricated production metrics, testimonials, photos, accounts or response records.
