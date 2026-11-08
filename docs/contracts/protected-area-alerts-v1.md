# Protected-area alerts contract v1

Status: accepted baseline for protected-area alerts (agent C). Builds on `vessel-trips-v1.md`; it reads `Trip` and `TrackerEvent` and does not change them.

## Purpose

Show the **home BMU** that a trip's reported positions fell inside a marine protected area, as evidence for the BMU's own follow-up. Mvuvi does not decide whether anything was allowed, does not enforce, and does not report to KWS, KeFS or anyone else.

## Data source

- Official boundaries come only from the **World Database on Protected Areas (WDPA)**, published by UNEP-WCMC and IUCN on Protected Planet (country page: <https://www.protectedplanet.net/country/KEN>). WDPA is licensed for **non-commercial use with attribution** under the WDPA Terms of Use; commercial use needs UNEP-WCMC's permission. Downloading accepts those terms. Large official files are never committed.
- Import: `npm run protected-areas:import -- --file <wdpa.geojson> --version <WDPA_MonYYYY>`. The file is a WDPA polygon GeoJSON (the shapefile/GDB converted, e.g. `ogr2ogr -f GeoJSON -where "ISO3 LIKE '%KEN%'" ken.geojson WDPA_..._shp-polygons.shp`). The importer keeps features where ISO3 (or parent ISO3) includes `KEN`, MARINE is `1` (coastal) or `2` (marine) (or REALM `Coastal`/`Marine`), STATUS is not `Proposed`, and the geometry is a valid Polygon/MultiPolygon. Point-only WDPA records are skipped. Upsert key is `(source, sourceId)` with `sourceId = WDPA_PID ?? WDPAID`.
- Each `ProtectedArea` stores name, WDPA id, parcel id, designation, IUCN category, realm, ISO3, source `wdpa`, source version, licence and attribution text: `UNEP-WCMC and IUCN (<year>), Protected Planet: The World Database on Protected Areas (WDPA), <version>, Cambridge, UK: UNEP-WCMC and IUCN. Available at: www.protectedplanet.net.`
- **Synthetic demo zone.** For tests and the local demo only, `--synthetic-demo` loads `tests/fixtures/protected-areas/synthetic-demo-zone.geojson`, a square around the Wokwi simulator's fixed position (-4.06, 39.71) named "Demo protected zone (synthetic)". It is stored with `source = synthetic_demo`, `synthetic = true` (DB check enforces both together) and labelled **Synthetic** wherever it appears. It is not a real boundary and is never presented as one. Boundaries are never hand-drawn and presented as real.

## Geometry rules

- GeoJSON `[longitude, latitude]` in WGS 84, Polygon or MultiPolygon. The first ring of each polygon is the outer boundary; later rings are holes. Rings must have ≥ 4 positions, be closed, and use valid coordinate ranges.
- Bounding-box columns (`minLatitude`, `maxLatitude`, `minLongitude`, `maxLongitude`) prefilter in SQL; then even–odd ray casting runs in the application. No PostGIS (not installed).
- A point inside a hole is outside. A point exactly on a boundary edge or vertex counts as **inside** (evidence errs towards showing the BMU, and the UI says positions are as reported). Antimeridian-crossing polygons are not supported (Kenya does not need them).

## Detection

- Runs in the tracker ingestion transaction, only for an event attached to a trip whose fix was **fresh at receipt** (`currentFix = true` and `positionAgeAtReceiptMs ≤ 10 000`, the same rule as `isPositionFresh`). Stale, delayed or `null` positions never create or extend alerts. Unassigned events never create alerts.
- One `TripZoneAlert` per `(tripId, protectedAreaId)`, upserted atomically: `pointCount + 1`, `firstCapturedAt = least`, `lastCapturedAt = greatest` (fix times), `firstEventId` follows the earliest fix. A replayed event `(deviceId, eventId)` returns before detection and its conflicting insert rolls the whole transaction back, so replays never double-count.
- `backfillTripZoneAlerts` recomputes counts from stored events (all trips or one trip) with the same rules and sets absolute values; review state is kept. Running it twice gives the same result.
- New points after a review update the counts but do not reset the state; the UI shows that positions were reported after the review.

## Alert states

```
open ──acknowledge──▶ acknowledged ──dismiss (reason)──▶ dismissed_with_reason
  └──────────────────dismiss (reason)──────────────────▶
```

- `acknowledged`: someone at the home BMU has seen the evidence. Nothing else happens.
- `dismissed_with_reason`: the BMU judged it not a concern; reason 3–500 characters is required (examples: "boat was transiting", "GPS error"). Terminal in v1.
- `acknowledgedById` / `acknowledgedAt` record who reviewed and when, for either action.

## Endpoints

Same reporter identity, site assignment (`landing_attendant` or `landing_checker`), error shape and `Idempotency-Key` rules as vessel-trips v1. Only alerts on trips of vessels whose home BMU is `{siteId}` are visible.

| Method + path                                                  | Does                                                                               |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `GET /api/v1/bmu/sites/{siteId}/zone-alerts`                   | Alerts for this BMU's vessels (open first), with area summary and attribution      |
| `GET /api/v1/bmu/sites/{siteId}/trips/{tripId}/zone-alerts`    | Alerts for one trip with the area geometry and the reported fresh points inside it |
| `POST /api/v1/bmu/sites/{siteId}/zone-alerts/{alertId}/review` | `{ "action": "acknowledge" }` or `{ "action": "dismiss", "reason": "…" }`          |

## Privacy

Points inside an area are raw track data: shown only to the home BMU's assigned users, like the trip route. Areas themselves are public reference data. The map is opt-in (Stadia Maps sees IP and viewed area, not the positions) with a table fallback.

## What the UI may and may not claim

- May say: "Reported positions inside {area}", the point count, first/last fix times, the source and attribution ("Source: WDPA …"), or **Synthetic** for the demo zone, and "Simulated" when the tracker is simulated.
- Must not say or imply: illegal fishing, a violation, an offence, a fine, that the vessel was fishing, or that KWS, KeFS, the county or anyone else has been informed or will act. Mvuvi does not know the zoning rules, permits or what the crew was doing.
