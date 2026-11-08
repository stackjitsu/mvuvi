# Trip analytics contract v1

Status: accepted baseline for Analytics (agent B). Reads the tables defined in `vessel-trips-v1.md` ("Derived figures", "Privacy"); no schema changes. The figures describe trips and landings recorded at a BMU. They do not describe stock health, sustainability or compliance, and the UI must not say they do.

## Endpoints

Both use the existing reporter identity and BMU site assignment (`landing_attendant` or `landing_checker` at `{siteId}`), return `Cache-Control: private, no-store`, and use `{ error: { code, message } }` for errors: `401 AUTHENTICATION_REQUIRED`, `403 SITE_ACCESS_REQUIRED`, `400 INVALID_ANALYTICS_QUERY`, `500 ANALYTICS_UNAVAILABLE`.

| Method + path | Query | Returns |
|---|---|---|
| `GET /api/v1/bmu/sites/{siteId}/analytics/cpue` | `from`, `to`, `species`, `vesselId` | CPUE roll-ups per species: site, per month, per vessel |
| `GET /api/v1/bmu/sites/{siteId}/analytics/grounds` | `from`, `to`, `species`, `minVessels` | Fishing-grounds grid cells |

### Query parameters

- `from`, `to`: inclusive BMU-local dates `YYYY-MM-DD` (Africa/Nairobi). Default: the 365 days ending today. `from` must not be after `to`; the period is at most 1098 days. Trips are selected by `dispatchedAt` within the period.
- `species`: exact `LandingBatch.speciesName`, at most 120 characters. Optional.
- `vesselId`: at most 64 characters. Optional (CPUE only).
- `minVessels`: whole number 1–20, default `3` (grounds only). See Privacy.

## CPUE

Base set: trips departing `{siteId}` in the period (optionally one vessel).

- Included: `status = returned`, a linked landing, and `hoursAtSea > 0` (`hoursAtSea = returnedAt − dispatchedAt`, the trip-rules helper). Net kg is the sum of the landing's current batches.
- Excluded and counted: finished trips without a linked landing (`excludedWithoutLanding`) and returned trips without positive hours (`excludedInvalidHours`). Open trips (at sea or overdue) are counted as `openTrips` and are not part of CPUE.
- `kgPerHour` for a species in a group (site, month, vessel) = that species' total net kg ÷ total hours at sea of **every** included trip in the group. Trips that landed none of the species still count as effort. `tripsWithSpecies` is reported alongside.
- Every group carries `trips` and `hours`, so a ratio is never returned without its base, and `enoughTrips = trips >= minTrips` (`minTrips = 5`). The UI shows "Not enough trips" instead of the ratio when `enoughTrips` is false.
- Months are BMU-local months of `dispatchedAt` (`YYYY-MM`).
- `counts.unverifiedLandingTrips`: included trips whose landing is not yet `verified`.
- `simulated` is true when any included trip had a simulated event or a `wokwi_simulated` tracker; the UI labels it "Simulated".

Response keys: `period`, `filters`, `site`, `byMonth`, `byVessel`, `counts`, `minTrips`, `speciesOptions`, `simulated`, `truncated`, `serverTime`.

## Grounds

- Positions: tracker events with `currentFix = true` and coordinates, from returned trips with a linked landing in the period (with `species`, only trips whose landing has that species).
- Cell: `latIndex = floor(lat / 0.01)`, `lonIndex = floor(lon / 0.01)`, after snapping coordinates to 1e-7° so that boundary values are not moved by binary floating point (4.05 is in cell 405, −4.05 in cell −405). Bounds are `[index × 0.01, (index + 1) × 0.01)`.
- Per cell: `vessels` (distinct), `positions`, `hoursShare` (each trip's hours split equally over its counted positions), `simulated`.
- Never returns positions, tracks, trip ids or vessel ids.

Response keys: `period`, `filters`, `scope`, `cells`, `minVessels`, `suppressedCells`, `totalCells`, `positionsCounted`, `tripsWithPositions`, `simulatedPositions`, `cellDegrees`, `tripsInPeriod`, `simulated`, `truncated`, `serverTime`.

## Privacy

- Default (`minVessels >= 3`, `scope: "shared"`): every returned trip departing `{siteId}`; any cell with fewer than `minVessels` distinct vessels is removed and counted in `suppressedCells`. This is the only view that may go beyond the home BMU.
- `minVessels` 1 or 2 (`scope: "home"`): only vessels whose home BMU is `{siteId}`, whose raw tracks the site's assigned users may already see (`vessel-trips-v1.md`). The UI warns not to share this view outside the BMU.

## Limits

At most 5000 trips and 200 000 positions per request; `truncated: true` when a limit was reached.
