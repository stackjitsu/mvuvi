# Vessel trips contract v1

Status: accepted baseline for the Trips work (agent A). Analytics (B) and protected-area alerts (C) read from these tables and must not change them without a follow-up contract.

## Purpose

Link what a boat landed to the trip that produced it. A BMU attendant records the departure (dispatch), a tracker reports where the boat goes, and the landing closes the trip. This gives hours at sea, route, grounds and catch per hour of effort (CPUE).

The tracker source today is the Wokwi simulator in `integrations/iot/wokwi-gps` (`tracker-demo-v2` events). Real hardware must send the same event shape.

## Records

| Record | Key fields | Rules |
|---|---|---|
| `Vessel` | id, homeSiteId (registered BMU), label, registrationRef, vesselType, ownerParticipantId?, active | One home BMU per vessel. `registrationRef` unique per site. |
| `TrackerDevice` | id, deviceId (as sent by the tracker), vesselId?, credentialHash, source (`wokwi_simulated` / `device`), active, pairedAt | A device is paired to at most one active vessel. Pairing is done by a BMU user, never by the device. |
| `Trip` | id, recordNumber (autoincrement, shown as `TRP-YYYY-NNNNN`), vesselId, siteId (departure BMU), status, dispatchedAt, expectedReturnAt, returnedAt?, landingId? (unique), crewSize?, gearType?, gearCount?, dispatchedById, closedById?, idempotencyKey, requestHash | See states. |
| `TrackerEvent` | id, tripId?, deviceId, eventId, kind, capturedAt?, receivedAt, latitude?, longitude?, fixCapturedAt?, positionAgeAtReceiptMs?, currentFix, sosActive, incidentId?, payload (Json), payloadSha256 | Unique `(deviceId, eventId)`. Stored exactly as received plus server fields. |
| `TripSosIncident` | id, tripId?, vesselId, incidentId (from device), openedAt, lastEventAt, lastLatitude?, lastLongitude?, lastPositionAgeMs?, acknowledgedAt?, acknowledgedById?, cancelledAt?, state | One per `(deviceId, incidentId)`. |

Use the existing official-number pattern (`recordNumber Int @unique @default(autoincrement())`, formatted in the UI) as `Landing` does.

## Trip states

```
dispatched (AT SEA) ──landing linked──▶ returned
       │                                   ▲
       ├──expectedReturnAt passed──▶ overdue ─┘ (landing linked)
       └──attendant closes with reason──▶ closed_without_landing
```

- One open trip (`dispatched` or `overdue`) per vessel at a time. A second dispatch is rejected with `TRIP_ALREADY_OPEN`.
- `overdue` is derived when read (now > expectedReturnAt and still open); it need not be stored by a job.
- `returned` requires a `Landing` at the same site or another site the user is assigned to. Linking is explicit (attendant picks the open trip when recording the landing, or links afterwards). Never auto-link silently.
- Corrections append; a closed trip is not edited in place.

## Endpoints

All BMU endpoints use the existing reporter identity and site assignment checks (same as `/api/v1/bmu/sites/[siteId]/...`). Mutations take an `Idempotency-Key`; same key and same body is a replay, same key and different body is `409 IDEMPOTENCY_CONFLICT`.

| Method + path | Who | Does |
|---|---|---|
| `GET/POST /api/v1/bmu/sites/{siteId}/vessels` | BMU | List / register vessels with this home BMU |
| `POST /api/v1/bmu/sites/{siteId}/vessels/{vesselId}/tracker` | BMU | Pair or unpair a tracker device; returns a one-time device credential |
| `GET/POST /api/v1/bmu/sites/{siteId}/trips` | BMU | List (filter by status) / dispatch a trip |
| `GET /api/v1/bmu/sites/{siteId}/trips/{tripId}` | BMU | Trip detail: route points, incidents, linked landing |
| `POST /api/v1/bmu/sites/{siteId}/trips/{tripId}/landing` | BMU | Link a landing and close the trip as `returned` |
| `POST /api/v1/bmu/sites/{siteId}/trips/{tripId}/close` | BMU | Close without landing, reason required |
| `POST /api/v1/bmu/sites/{siteId}/sos/{incidentId}/acknowledge` | BMU | A person at the home BMU has seen the alert |
| `POST /api/v1/tracker/events` | Device | Ingest one `tracker-demo-v2` event (or the `simulated_receiver_update` envelope's `event`) |

## Tracker ingestion

- Authentication: `Authorization: Bearer <device credential>`, compared against `credentialHash`. `deviceId` alone never authorises.
- Body limit 16 KB. Validate `schemaVersion: "tracker-demo-v2"`, `kind` in `position | sos | sos_cancelled`, coordinate ranges, ISO times.
- `deviceId` in the body must equal the authenticated device, else `403 DEVICE_MISMATCH`.
- Dedup on `(deviceId, eventId)`: same payload hash returns `200` with the stored id; different hash returns `409 EVENT_CONFLICT`.
- The server sets `receivedAt` and computes `positionAgeAtReceiptMs` from `lastPosition.fixCapturedAt`. A delayed fix is never shown as current.
- Attach to the vessel's open trip if the event's `capturedAt` is within `[dispatchedAt, returnedAt or now]`; otherwise store with `tripId = null` (visible to the BMU as "unassigned").
- `lastPosition: null` is stored as no position. Never fabricate a location.
- Events with `simulated: true` or `source: wokwi_simulated` devices are labelled "Simulated" everywhere they appear.

## SOS

- `kind: sos` opens or updates the incident for `(deviceId, incidentId)` and shows it first on the **home BMU** screen with last position and its age.
- Server receipt is not acknowledgement. Only the BMU acknowledge endpoint sets `acknowledgedAt`, and the UI never claims rescue dispatch.
- `kind: sos_cancelled` sets `cancelledAt`; the incident stays in history.
- No SMS or external alerting in v1 (Africa's Talking is a later integration).

## Derived figures (for Analytics)

- `hoursAtSea = (returnedAt - dispatchedAt)` for returned trips only.
- `CPUE per species = landed net kg for that species / hoursAtSea`. Shown per vessel, site and month; never computed for trips without a linked landing.
- Grounds: positions with `currentFix = true` from returned trips, aggregated to a grid (e.g. 0.01° cells). Individual tracks are visible only to the home BMU and the vessel owner.

## Privacy

Fishers protect their grounds. Raw tracks are restricted to the home BMU's assigned users and the linked owner participant's account. Aggregated grids may be shown wider only with at least 3 distinct vessels per cell.

## Fixtures

Use real firmware output committed in `integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl` (captured from the firmware test; regenerate with the README test commands) for valid position, SOS, cancellation, duplicate and delayed-fix cases. Add fixtures for wrong device, conflicting duplicate and out-of-trip-window events.

## Out of scope for v1

Real GNSS/modem hardware, SMS alerts, protected-area checks (now `protected-area-alerts-v1.md`), licence-register checks (needs Kenya Fisheries Service), automatic trip start from geofence.
