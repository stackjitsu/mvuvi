# Drone evidence connection draft

Status: draft, 5 November 2026. Manufacturer/controller and real export formats pending evening confirmation. No flight, live stream, SDK connection or aerial model acceptance is claimed.

## Purpose

Turn imported imagery into a restricted reviewed coastal observation at the same proposed Site used by landing records. The drone does not connect to weighing or certify fish stock health.

```mermaid
flowchart LR
  A[Drone camera and controller] --> B[Original file export]
  B --> C[Authorised phone or laptop upload]
  C --> D[Private evidence and metadata]
  D --> E[Human confirms observation and position]
  D -. optional experimental analysis .-> F[Existing waste model suitability check]
  F --> E
  E --> G[Restricted site observation]
  G --> H[Reviewed referral package]
```

## Monday minimum

Original exported image -> authenticated upload -> private file reference/checksum -> survey record -> human review -> restricted map/detail -> referral preparation. No direct SDK/control link is needed. Prefer still images initially; video frame extraction is a separate bounded task, with parent-video reference and frame offset if later used.

## Inputs and source states

Fields: surveyId, proposed siteRef, media reference, source real_export/illustrative/synthetic, original filename/media type, checksum computed on actual uploaded original, capturedAt if known, uploadedAt set by server, cameraPosition if known, observationPosition if estimated/confirmed, uncertainty and review history.
Do not store a filename/path string as proof a real upload occurred. Hash actual bytes; never populate a made-up digest in evidence. Unknown metadata remains unknown. Device clock is not automatically accurate; preserve timezone/raw value where available.

## Position workflow

Camera GPS marks where the drone/camera was, not necessarily the object. Operator places/adjusts an observed-object marker and records estimation method; an authorised reviewer confirms what was checked. Clicking a map is still an estimate, not a surveyed coordinate.
Use WGS84; GeoJSON is longitude then latitude. Preserve location source and accuracy/uncertainty if actually supported; do not invent a one-metre precision. Keep exact coordinates in restricted case detail. Existing five-reporter issue-grid suppression remains unchanged; do not insert one drone observation as a hotspot.

## AI boundary

Current waste service is a generic single-class beta detector. File decoding and a successful response do not establish aerial suitability. Preserve original and any derived crop relation; do not silently replace original evidence. Compare predictions with independent annotations on waste and clean scenes. State image altitude/view/resolution when known.
Glare, shadows, waves, small object scale and vegetation can cause errors; no detection is not evidence the area is clean. Oil-looking surfaces remain suspected pollution requiring suitable review, not a generic waste-model diagnosis. Referral preparation does not wait for this optional AI experiment.

## Proposed application design

Routes/DTOs to be frozen with app owner: create survey, upload private evidence, record observation position and append human review, link to an authorised Report or FieldObservation source and referral case.
Do not extend access to all FieldObservation records by reusing broad reviewer UI. Domain permissions and consent/disclosure rules must be explicit.

## Tests

Real imported original vs illustrative fixture; missing EXIF; wrong timezone; camera/object positions differ; unknown uncertainty; malformed or swapped coordinates; denied file access; upload retry; reload; ML unavailable; human review/referral still possible.
Tuesday: controller export -> laptop/phone transfer -> upload over intended network -> retrieve private image -> confirm observation -> prepare report. A successful import does not demonstrate flight or live connection.

## Evening hardware confirmation

Drone manufacturer/model; controller model and export access; example original JPEG; video availability; GPS/EXIF metadata; cable/card/transfer method; battery/charging. SDK/live streaming only after a demonstrated need beyond Monday scope.
