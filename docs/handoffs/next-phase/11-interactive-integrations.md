> Current pilot alignment (7 November): read `docs/handoffs/next-phase/13-coastal-site-pilot.md`, `docs/next-phase/Mvuvi-Net-Concept-Note-2026-11-07.md` and `docs/next-phase/Mvuvi-Net-Judges-Facts-and-Defence-2026-11-07.md`. Fisheries stays core; one waste-point handoff is bounded. Species/weight IoT is reported available by the project owner: link actual evidence rather than rebuild or assume physical acceptance. Waste Wokwi is deferred and is not a current release dependency. Earlier requirements apply only where compatible.

> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

# Interactive integrations — current requirements, 6 November 2026

Read with 10-delivery-reset.md. This amendment is authorised by the user's request for actual interactive model and hardware connections. It supersedes simulator-first completion criteria and older domain handoffs where they conflict. This is implementation guidance, not evidence that equipment, services or artifacts are available. No code is changed by this document.

## What must work

The demonstrator operates real screens, selects a participant/batch, supplies a device reading or an explicitly identified fallback, submits a real image to the configured model, sees actual results, confirms/corrects them, saves and reloads the linked record. A separate checker reviews the landing; environmental review produces a prepared referral. No fixed chart or rotating sample is a substitute.

Every integration reports its actual mode: configured, connecting, ready, reading/analysing, saved, failed or disconnected as applicable. Use evidence-specific labels: physical scale, browser-generated sample, replayed device event, live Wokwi transport, imported original drone image, phone camera image, real model or fixture. Do not show Connected from a configured URL, Ready from a health response alone or Saved before server confirmation.

## Existing seams and missing joins

| Integration         | Existing source to reuse                                                                                                                    | Required new join                                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Species             | `src/app/api/species/classify/route.ts`; `ml-service/app/species.py`; `docs/contracts/species-classification-v1.md`                         | Capture/select one fish sample from the BMU batch flow; real inference; persist model metadata/candidates and attributable human selection against that batch. Existing endpoint is transient and does not save media/results.      |
| Waste               | `src/server/ml-adapter/**`; `ml-service/app/main.py`, `inference.py`, `registry.py`; waste contract                                         | Saved survey original → authenticated app/worker → real waste model → source-linked suggestion → human review. Do not leave working inference stranded on a demo route.                                                             |
| Combined image demo | `src/app/api/image-analysis/classify/route.ts`                                                                                              | Reuse appropriate client/service primitives, not a universal both-model call. Fish batches request species; coastal evidence requests waste. Preserve each model's score semantics and independent errors.                          |
| Scale               | Pending batch ingestion route under `src/app/api/v1/ops/sites/[siteId]/batches/[batchId]/simulated-measurements/`; current wizard and Wokwi | A confirmed physical interface → connector → authenticated, server-bound batch ingestion. Keep simulated route semantics; introduce/agree a physical-source route or source-aware boundary rather than relabelling simulated input. |
| Drone/camera        | Current survey/photo/review/referral routes; `src/features/environment/environmental-workspace.tsx`                                         | Actual exported image or phone capture → preview → private original → model and review. Hardware transfer and model evaluation are separate from uploaded-image persistence.                                                        |

## Real model execution

1. Inspect existing local configuration and locate trusted model files without exposing secrets or printing .env. `ml-service/models.json` registers waste model `mvuvi-v3-waste-ft`, relative weight path `mvuvi_v3_waste_finetune_original_data-2/weights/best.pt`. A registry entry does not prove the file loads. The species contract describes a trusted scikit-learn bundle with BioCLIP embeddings and 36 classes; resolve its actual settings and encoder/artifacts from `ml-service/app/settings.py` and `species.py`.
2. Reuse the installed environment and `ml-service/README.md`; do not recreate environments or download weights/encoders unless actually missing and authorised. Existing launch pattern is `uvicorn app.main:app --host 127.0.0.1 --port 8000` from ml-service. Follow actual dependencies/runtime requirements, not guessed package upgrades.
3. App config uses `ML_MODE=live`, `ML_SERVICE_URL` (default loopback 8000), server-only `ML_SERVICE_TOKEN`, and applicable `ML_MODEL_ID`. Service uses `ML_MODELS_DIR`, `ML_MODELS_CONFIG` and matching token. Reuse actual species settings; never invent an env key. No secrets in browser/public firmware/Git/screenshots.
4. Exercise `POST /v1/species/classify` with one clearly visible fish and `POST /v1/classify` with waste evidence, through the application. Model metadata endpoints help diagnosis, but acceptance requires actual image inference and app display. Read the current versioned request/response contracts before changing consumers.
5. Species UI shows candidate names, actual score semantics, model/version and Confirm / Choose another / Enter manually. Species identity is human-confirmed; no automatic fingerling, size or legality verdict. Persist selected batch/sample linkage, suggestion metadata and actor/time. Decide image retention explicitly; the transient species demo currently stores no image.
6. Waste UI shows real result/outcome and model/version. Existing registry is waste-only; do not invent plastic categories, oil-spill diagnosis, calibrated probabilities, bounding boxes or georeferenced detections the response does not provide. If boxes are genuinely available, validate them before overlaying. No_match means no model match, not a clean beach.
7. Persist evidence first, then analyse by the existing job pattern or a bounded synchronous approach with explicit timeout/retry. Do not route survey data into another user's community report to reuse a worker. Application writer owns job/linkage/schema; ML owner changes service/adapter in coordination.
8. Real service unavailable must produce a visible unavailable state, manual continuation and retry. Never silently substitute mock output. Use fixtures for automated tests, real inference for integration acceptance. Aerial performance is not implied by ground-photo success.

## Physical weighing connection

First implementation action: check available equipment/ports and existing connector configuration; record manufacturer/model, interface, units, gross/net/tare basis, stability behaviour and one raw reading. Read-only inventory can proceed. If absent, ask one concise equipment question while continuing all independent work. Do not claim a physical connection or buy/design speculative electronics.

Choose exactly the confirmed path:

- USB/serial scale: local connector reads its documented stream, validates complete stable readings and posts to the app. Document explicit port selection, baud/protocol, reconnect and reference-weight test. Do not assume every USB scale is serial.
- Bluetooth scale: use only its documented supported protocol/profile and actual browser/OS support. A Web Bluetooth button is not a generic bridge for arbitrary devices.
- Network scale or existing ESP32/HX711: use its confirmed transport and calibration procedure. Custom electronics only if actually available; no MQTT/platform migration by default.

Connector owns transport/queue; backend owns auth, site/station/batch binding, normalization, idempotency and saved state. Physical-source identity comes from authorised configuration, not a request-body flag. Bind the selected active batch; a device never chooses arbitrary fishers. No direct device-to-database write.

UI: select station/port if applicable → connect → show actual status → select batch → show reading/basis/time/stability → capture → save confirmation. Tare is a real device action only when supported; otherwise record separately measured tare with source. Do not subtract tare twice from an already-net reading. Clarify whether displayed net is derived or device-reported. Changes to verified records follow correction/checking rules.

A minimal unmeasured pending batch lifecycle must be agreed before posting readings; current guard rejects already weighted batches. Preserve event identity and payload across retry. Reject wrong site, invalid units, impossible tare, stale/unstable readings per supported protocol and locked batches. Reconnect/resend must not duplicate a landing. Record calibration/reference checks; software verification is not legal trade certification.

When hardware is absent, implement the connector against documented captured events and show that exact mode. This can pass software acceptance but leaves physical acceptance **not tested**; it cannot close the physical-device criterion. Wokwi and browser samples stay optional test aids, not the primary product connection.

## Drone, phone and GIS interaction

Drone minimum: actual camera/controller export by supported cable/card/file transfer → choose original image in the app → preview → submit privately → retrieve original → run waste analysis → human review → prepared referral. Record actual drone/controller and transfer method when available. A live SDK/stream is not needed for original-image integration, and must not be fabricated.

Allow a supported phone camera/file picker as another real input. Preserve original upload separately from preview/analysis derivatives. Extract supported EXIF only where implemented; show missing capture time/GPS explicitly. Camera coordinates differ from waste-object coordinates; allow reviewer correction with provenance and uncertainty. A pixel detection is not a ground coordinate without a validated georeferencing method.

Phone access requires an address reachable from that phone and a supported secure context for camera/GPS features. `127.0.0.1` on a phone points to the phone, not the development computer. Application owner documents actual binding/origin/cookies/HTTPS and private-media reachability; keep ML credentials/backend inaccessible to the client. Do not expose unauthenticated service listeners or weaken storage/auth guards just to make a LAN demo work. If no approved topology is available, continue local desktop uploads and mark phone/device acceptance pending.

GIS renders scoped site/evidence information and uncertainty where supported. Do not add invented satellite feeds, public exact fishing grounds or causal waste/catch analytics. Environmental staff never gain individual income access from sharing a site.

## Delivery schedule and ownership

The Monday 9 November software target and Tuesday 10 November physical/connectivity tests remain. Work in demonstrated increments; do not defer all joining to Tuesday.

| Slice          | Application owner                                              | Project owner (AI/ML/GIS/IoT)                                  | Observable finish                                                                                           |
| -------------- | -------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| BMU screen     | Focused reference-aligned capture/checking/shell               | Confirm input meaning                                          | Populated desktop/phone comparison                                                                          |
| Real ML        | Batch/survey linkage, UI, private originals, persistence/retry | Trusted artifacts, runtime, supported labels, actual inference | Species and waste analysed in their real operational screens, saved and reloaded                            |
| Scale          | Authorised binding/ingestion, unmeasured batch, station UI     | Confirm hardware, transport adapter, raw data/calibration      | Actual reading captured and persisted, or explicitly bounded software-only evidence with physical task open |
| Environment    | Preview/review/referral UI and storage                         | Original image transfer, coordinates, aerial limitations       | Original image → live model suggestion → human review → prepared export                                     |
| Fisher/outputs | Overview/detail, private finances, slips/summaries             | Validate domain meaning                                        | Linked checked landing and private result, nonfinancial output                                              |
| Acceptance     | Current build/role/data/browser evidence                       | Device/model/phone evidence                                    | Rehearsal manifest lists each connection as real, replay, fixture, failed or not tested                     |

One app writer at a time. ML and connector owners may prepare disjoint owned-path work after explicit assignment; the active task ledger governs joins. No document spawns agents. Missing scale identity does not block real ML, image intake or screen work. Read-only equipment/model discovery occurs within the assigned slice, not a new planning phase.

## Completion evidence and interaction script

Maintain one evidence manifest: source revision/dirty diff, actual run commands (no secrets), service/model versions, equipment/interface, input source, authenticated actor/site, record/batch IDs, persisted outputs, screenshots and exact failures. Use both contract fixtures and real inference/device evidence; do not conflate them.

Rehearse: attendant selects fisher/batch → captures actual scale reading if available → photographs/selects one fish → real species suggestions → human confirms → landing saves → separate checker verifies → linked fisher sees catch and personal finances. Then operator imports an original aerial/phone image → real waste inference → reviewer assesses → downloads Prepared—not sent package. Reload both journeys and exercise connection/model failures without data loss.

The finish line includes the required visual comparison from 10-delivery-reset.md. Real integration does not excuse a form-heavy UI; polished screenshots do not prove real integration. Do not mark all complete while hardware is absent, model calls are mocked or records are not linked. Log missing dependencies once, assign the owner, and complete unaffected authorised work.
