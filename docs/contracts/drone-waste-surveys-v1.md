# Drone waste surveys contract v1

Status: accepted baseline for the drone survey work (agent E). Extends the existing environmental workspace, surveys (`ENV-`) and referrals (`REF-`).

## Purpose

Repeatable, dated, located evidence of shoreline waste. A trained person flies the **same saved route** each time, uploads the photos, and people count waste on fixed tiles. Counts become a hotspot map, a before/after comparison and a referral to the responsible office. Counts also become training labels for a future detector.

Machine learning is **off** in v1. The current waste detector scores mAP50 0.70 on its curated test set but 0.002 on field photos, so it must not produce counts. It may be re-enabled only after retraining on these labels and passing an agreed accuracy gate (out of scope here).

## Regulatory note (UI must show it)

Flights in Kenya need KCAA authorisation under the 2020 drone regulations, and KWS permission over marine parks and reserves. Mvuvi stores an optional permit reference per flight and shows the requirement; it does not check or grant permits.

## Records

| Record | Key fields | Rules |
|---|---|---|
| `DroneRoute` | id, siteId, name, description?, path (GeoJSON LineString), altitudeM, frontOverlapPct, sideOverlapPct, cameraPresetId, createdById, active, revision | A route is edited by creating a new revision; flights keep the revision they used. |
| `DroneCameraPreset` | id, label, sensorWidthMm, sensorHeightMm, focalLengthMm, imageWidthPx, imageHeightPx, source (`manufacturer_spec` / `user_entered`) | Seed one or two common presets with their published specs and say where the numbers came from. |
| `DroneFlight` | id, recordNumber (shown `FLT-YYYY-NNNNN`), siteId, routeId?, routeRevision?, cameraPresetId, flownAt, pilotName, permitReference?, weatherNote?, status (`uploading` / `ready_for_counting` / `counting` / `counted`), uploadedById, idempotencyKey, requestHash | Flight without a route is allowed ("ad hoc") and is excluded from before/after comparison. |
| `DroneImage` | id, flightId, storageKey (unique), sha256, mediaType, bytes, widthPx, heightPx, capturedAt?, latitude?, longitude?, relativeAltitudeM?, gimbalPitchDeg?, yawDeg?, metadataSource (`exif_xmp` / `manual` / `none`), footprintSqm?, gsdCmPerPx? | Original bytes never altered. Duplicate sha256 within a flight is rejected. |
| `DroneTile` | id, imageId, row, col, x, y, widthPx, heightPx, areaSqm? | Tiles are pixel rectangles over the original image (no new image files). Default grid 4 × 3. |
| `TileCount` | id, tileId, countedById, round (1 = first count, 2 = check), categories (Json: `{plastic_bottle, plastic_bag, fishing_gear, foam, other}` → integer), points (Json: list of `{x,y,category}` in image pixels), noWaste (bool), unusable (bool + reason), createdAt | Second round must be a different user from the first (same rule as landing recorder/checker). Corrections append a new row. |
| `WasteHotspot` | derived, not stored, or a cache table if needed | See derivation. |

Referrals: make `EnvironmentalReferral.surveyId` optional and add optional `flightId` + `hotspotCellKey`, with a database CHECK that exactly one source (survey or flight) is set. Existing referral rows and the referral trail (prepared → sent → acknowledged → actioned / returned) are unchanged.

## Ground area (approximate, always labelled as such)

For nadir photos (gimbal pitch between −80° and −90°):

- `GSD (m/px) = (sensorWidthMm × altitudeM) / (focalLengthMm × imageWidthPx)`
- `footprint = (imageWidthPx × GSD) × (imageHeightPx × GSD)`; tile area = tile pixel area × GSD².
- If altitude or preset is missing, or the photo is oblique, area is `null` and the image is counted for items only (no items/m²).
- Overlapping photos double-count ground. v1 rule: density per image uses that image only; hotspot cells use the **maximum** density among images whose centre falls in the cell, never a sum.

## Hotspot derivation

- Grid of 0.0005° cells (≈ 55 m) using each image's centre position.
- Cell value: items per m² from checked tiles (round 2 present and agreeing within ±20% or ±2 items; otherwise flagged "counts disagree" and excluded until resolved).
- Show per category and total; show count of images, counted tiles, and unusable tiles per cell.
- Before/after: compare two `counted` flights on the same route (same revision or same path), cell by cell: before, after, change, and "not covered" where either flight lacks data.

## Endpoints

Under `/api/v1/ops/sites/{siteId}/drone/...`, using the same identity, site assignment (environmental capability) and `{error:{code,message}}` patterns as existing survey routes. Mutations use `Idempotency-Key`.

| Method + path | Does |
|---|---|
| `GET/POST routes`, `GET routes/{id}`, `POST routes/{id}/revisions` | Saved routes |
| `GET routes/{id}/export.kml` | KML LineString with altitude, for flight-planning apps |
| `GET/POST flights`, `GET flights/{id}` | Flights |
| `POST flights/{id}/images` | Upload one image (multipart, max 25 MB). Server reads EXIF/XMP, computes footprint/GSD, creates tiles |
| `GET flights/{id}/images/{imageId}/file` | Original image (authorised) |
| `GET flights/{id}/tiles?state=uncounted\|needs_check\|disagree` | Counting queue |
| `POST tiles/{tileId}/counts` | Submit a count (round inferred: first or check) |
| `GET hotspots?flightId=` | Cell grid for one flight |
| `GET compare?before=&after=` | Before/after per cell |
| `GET flights/{id}/labels.zip` | Export checked points as YOLO-format labels + image list, for retraining |
| `POST flights/{id}/referral` | Prepare a referral for a hotspot cell (same trail and package download as survey referrals) |

## UI (environmental workspace)

Routes list and editor (draw on the existing MapLibre map, or paste coordinates), flight upload with progress and per-image metadata status, a counting screen (tile view with zoom, tap to place category points, "no waste", "unusable"), a check queue for a second person, hotspot map (opt-in map with table fallback), before/after view, and referral preparation. Strings in a per-feature messages file (English + Kiswahili).

## Privacy and wording

- Photos may show people. Faces and identities are not processed; originals are visible only to users assigned to the site. Exports of labels include images only after a person confirms they contain no identifiable people (checkbox per export).
- Wording: "Waste counted in this area", "approximate area". Never "pollution source", never naming who caused it, never claims that an authority has been notified unless a referral event says so.

## Fixtures

No real drone photos are committed. Tests use small generated JPEGs with synthetic EXIF/XMP (including DJI-style `drone-dji:RelativeAltitude` and `GimbalPitchDegree`) and a synthetic route near the demo site, all labelled synthetic.

## Out of scope for v1

ML counting, orthomosaic stitching, live drone control or telemetry, automatic referral sending (SMS/email), permit verification.

## Implementation notes (v1 build)

Decisions taken where this contract left room; change them here first.

- **Route revisions** are rows: every revision is a `DroneRoute` row sharing `lineageId` (the id of revision 1); only the latest is `active`. `GET routes/{id}` returns that revision plus all revisions.
- **Extra endpoints**: `GET/POST camera-presets` (POST adds a `user_entered` preset), `POST flights/{id}/upload-complete` (`uploading` → `ready_for_counting`), `GET flights/{id}/referral?cell=` (package download) and `POST flights/{id}/referral/events` (trail steps, body includes `cellKey`).
- **Flight status**: counting is refused until upload is complete; after each count the status is recomputed (`counted` when every tile is agreed or agreed-unusable, otherwise `counting`). New images are refused once counting has started.
- **Metadata**: a minimal built-in JPEG reader (no dependency). DJI XMP `GpsLatitude`/`GpsLongitude` (and the `GpsLongtitude` spelling) are a fallback when EXIF GPS is absent; a 0,0 fix is ignored. `DateTimeOriginal` without `OffsetTimeOriginal` is read as East Africa Time. Typed (`manual`) values are refused with 409 if the file carries any metadata. Drone images must be JPEG.
- **Area**: uses the photo's own pixel width; area is null if the photo's aspect ratio differs from the preset's by more than 2% (cropped or another camera), as well as for oblique/missing pitch, missing altitude or missing preset.
- **Agreement**: the check agrees when, for the total and for every category, it is within 2 items or within 20% of the first count. Agreed tiles use the check's (round 2) values and points. Both unusable = agreed unusable; one unusable = disagree. The check queue hides the first count; the disagree queue shows both.
- **Hotspot cells** key on 1e-7-degree integers (`latIndex:lonIndex`, floor division) so negative latitudes and cell edges are exact. Per cell: max image density per category and total, and "most items in one photo" for images without area.
- **Labels zip** is a stored (uncompressed) zip written in-house. An image is exported only when every tile is agreed and every counted item has a point; boxes are fixed 32 px squares around points. Images are included only with `includeImages=1&confirmNoIdentifiablePeople=1`.
- **Flight referral package** lists the images in the cell by sha256, time and position but does not embed image bytes.
