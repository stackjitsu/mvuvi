> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

# Coastal Brief API v1

**Status:** Prototype implementation, approved for a non-commercial demo on 2026-10-29. Not a KMD integration, safety service, or production operational forecast.
**Owner:** Application backend; reporter and reviewer PWA are consumers.
**Related:** [Application API](application-api.md), [GIS/fisheries data readiness](../gis-fisheries-data-readiness.md).

## Purpose and boundaries

The authenticated reporter home can show an in-app, short-range weather and wave-model forecast for a manually selected, broad Kenyan coast area. The first/default choice is Mombasa. The reviewer map can show the same forecasts for all four supported areas as a separate context layer. Forecasts are not observations, official KMD products, navigation guidance, safety alerts, measured water quality, fish-stock evidence, or a substitute for local judgement and official bulletins.

The widget makes no GPS request and accepts no coordinates. The client submits only an allowlisted area ID. The backend maps it to fixed representative offshore request coordinates and sends only those coordinates and forecast variables to Open-Meteo. No session, reporter, report, catch, photo, or precise location data is sent to either provider. Returned model-grid coordinates are not exposed to the browser.

## Operation

`GET /api/v1/coastal-brief?area={mombasa|kilifi|kwale|lamu}`

- **Access:** verified reporter session; exact reporter role.
- **Invalid/missing area:** `422 INVALID_COASTAL_AREA`.
- **Both upstream models unavailable or invalid:** `503 COASTAL_BRIEF_UNAVAILABLE`; raw provider details are not returned.
- **One upstream model unavailable:** `200 OK` with its source status `unavailable` and `null` data for that source; the other source remains usable.
- **Successful response:** `200 OK`, with `area`, `checkedAt` (when Mvuvi composed the response), explicit source/model attribution and up to six aligned forecast hours. Each hour has an ISO-8601 UTC `validAt` and nullable `marine` and `weather` sections.
- **Cache:** provider fetches use Next.js server-side data caching with a 30-minute revalidation interval; authenticated route responses are private/no-store. `checkedAt` is when Mvuvi composed the response, not an upstream model-run or source-issue time. No provider credentials or account are used.
- **Resource limits:** both upstream requests have a 10-second timeout. Area selection and the fixed query shape bound calls to eight known upstream URL variants.

## Reviewer map extension (additive)

`GET /api/v1/reviewer/coastal-brief` is a separate exact-reviewer-role endpoint. It queries all four allowlisted areas through the same server-only adapter; it accepts no area or coordinate input. The response is `{ checkedAt, refreshAfterSeconds: 1800, areas }`, where each area is either `{ area, status: "available", brief }` or `{ area, status: "unavailable" }`. A single unavailable area does not hide the other areas; even if all four are unavailable the route returns the explicit per-area states without raw provider details. Responses are `private, no-store`; upstream model requests retain their 30-minute server cache.

The reviewer map polls issue aggregates every 5 minutes and forecast data every 30 minutes while the page is visible, and refreshes when it becomes visible again. The timestamp means Mvuvi fetched/composed the response; it is not the provider model-run time. The browser displays approximate fixed area anchors for map presentation, not returned provider grid coordinates or landing/sensor sites. A new in-app notice is emitted only when a currently eligible month/cell/layer first appears during that page session. It relies exclusively on the already-suppressed issue-grid response; it is not persisted and is not delivered by SMS/USSD. Forecasts, future imagery, and climate layers never change hotspot counts or eligibility.

Satellite imagery and climate datasets are not connected. The current reviewer basemap is Stadia/OpenStreetMap, not Sentinel imagery. Do not label it as satellite or climate; add an imagery source only after the Earth Engine project, collection, access and use terms are approved.

The shared wire types are in `src/contracts/coastal-brief.ts`. Numeric values are normalized to these units:

| Section | Variables                                                            | Units / semantics                                        |
| ------- | -------------------------------------------------------------------- | -------------------------------------------------------- |
| Marine  | Significant wave height, mean wave direction, mean wave period       | metres; degrees (direction waves come **from**); seconds |
| Weather | 2 m air temperature, 10 m wind speed and gusts, hourly precipitation | °C; km/h; mm for the preceding forecast hour             |

Missing model values remain `null` and render as unavailable; they are never replaced with synthetic values. A partial upstream failure does not hide valid data from the other model.

## Areas and model inputs

The area IDs map server-side to the following fixed representative request points; they are model-query centroids, not landing sites, user location, or precision claims:

| Area ID   | Approximate request latitude | Approximate request longitude |
| --------- | ---------------------------: | ----------------------------: |
| `mombasa` |                        -4.02 |                         39.80 |
| `kilifi`  |                        -3.65 |                         39.95 |
| `kwale`   |                        -4.30 |                         39.72 |
| `lamu`    |                        -2.25 |                         40.95 |

The application explicitly selects ECMWF WAM (`ecmwf_wam`) for waves from the Open-Meteo Marine API and ECMWF IFS (`ecmwf_ifs`) for weather from the Open-Meteo Forecast API. Requests use hourly UTC timestamps and are displayed in `Africa/Nairobi` time. The API grid may snap the query point to a different model cell for each source; the values are not measurements at the selected point and the models may have different spatial resolution.

## Attribution and use terms

The widget identifies **ECMWF WAM** as its marine wave model, **ECMWF IFS** as its weather model, and **Open-Meteo** as the data distributor. It links to each provider's model information, the relevant API documentation, and Open-Meteo's terms. The data attribution requirement includes both Open-Meteo and model providers; omitting either is not acceptable.

The user approved this use for the non-commercial prototype on 2026-10-29. The free Open-Meteo API is restricted to non-commercial use; attribution and CC BY 4.0 obligations apply, and rate limits/terms must continue to be reviewed. This approval is not a commercial-production license, partnership, SLA, or endorsement. Reassess terms before any commercial activity, substantial traffic, redistribution, or production deployment. No user account or key was created.

- [Open-Meteo Marine API](https://open-meteo.com/en/docs/marine-weather-api)
- [Open-Meteo Forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo terms](https://open-meteo.com/en/terms)
- [ECMWF WAM model](https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-wam)
- [ECMWF IFS model](https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-ifs)

## User-facing interpretation

The widget must keep the following messages visible in English and Kiswahili:

- Forecast values are model guidance for a representative broad coastal area, not measurements.
- Mvuvi is not presenting Open-Meteo values as KMD output or an official warning.
- The values are not for navigation or safety decisions; link directly to KMD daily and seven-day marine bulletins.
- The area was selected manually; no GPS was used.
- Show the forecast valid time and when the brief was checked; preserve unavailable/error states.

Forecast values are rendered as a separate map context layer only; they do not change, join to, or generate report/observation issue-grid counts, catch/sales records, reward eligibility, fisheries-water samples, species model outputs or safety/response actions.

## Acceptance checks

- Area ID allowlisting rejects coordinates and arbitrary strings; the reviewer route returns only the four server-allowlisted area results to a verified reviewer.
- Provider URL tests verify fixed server-side area points, explicit model IDs and requested variables; no per-user data is sent.
- Tests cover valid hourly alignment, UTC-to-EAT presentation inputs, nullable/missing values, one-provider failure, and both-provider failure.
- Static, lint, unit and contract checks pass. Responsive visual acceptance is separately evidenced with browser screenshots; a code/test pass is not visual acceptance.
