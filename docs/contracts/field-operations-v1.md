> Current pilot alignment (7 November): read `docs/handoffs/next-phase/13-coastal-site-pilot.md`, `docs/next-phase/Mvuvi-Net-Concept-Note-2026-11-07.md` and `docs/next-phase/Mvuvi-Net-Judges-Facts-and-Defence-2026-11-07.md`. Fisheries stays core; one waste-point handoff is bounded. Species/weight IoT is reported available by the project owner: link actual evidence rather than rebuild or assume physical acceptance. Waste Wokwi is deferred and is not a current release dependency. Earlier requirements apply only where compatible.

> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

> Current integration amendment (6 November): read `docs/handoffs/next-phase/11-interactive-integrations.md` together with `10-delivery-reset.md`. Target real species/waste inference inside operational records and confirmed hardware interaction; simulation is a labelled fallback/test aid. Unknown hardware blocks only its physical acceptance.

# Active delivery authority — 6 November 2026

Read `docs/handoffs/next-phase/10-delivery-reset.md`. The user has authorised local product reconciliation, reference-aligned UI and connected simulator/image workflows. Dispatch only `MVUVI-NEXT-ALIGN-*` tasks after REALIGN-01; older tasks remain traceability, not a second queue. Preserve product edits already in progress. No workers are launched by this documentation.

Earlier instructions below apply only where compatible with that brief. Blanket contract/hosted-setup holds do not block authorised local corrections; actual access, physical and external decisions remain scoped gates.

# Field operations contract v1

Status: implementation design baseline; exact endpoint names, payload fixtures and state transitions must be accepted by both owners under MVUVI-NEXT-CONTRACTS-01 before implementation. Existing application and ML v1 contracts remain unchanged.

## Common rules

Stable record/event IDs; actor and organisation/assigned scope checked server-side. Server arrival time plus supplied capture time. Idempotency key and payload conflict detection on mutations. Expected revision on conflicting state changes. Decimal-safe kg, integer minor units and currency if financial fields are included. Error structure includes code, message, field errors where relevant and retryability; secrets never returned. No new public data endpoints.

## Participant and landing

Participant reference contains scoped local ID, optional external reference/issuer and evidence-check state/time. Account approval, BMU membership and licensing remain independent. Landing owns batches and attributable verification events. Measurement stores gross/tare/net kg, source manual/simulated/device, scale reference if known, raw-event reference, operator and times. Reject negative/non-finite values or tare > gross; net derives from comparable units. Verification does not certify physical accuracy. Corrections append/supersede with reasons.

## Measurement transport

Use smallest fit HTTP/local connector first; no MQTT mandate. Proposed event: eventId, deviceId, capturedAt, sequence if available, units, gross, tare, stable if supplied, batchRef. Trust source and device scope from authenticated ingestion configuration, not a client-controlled flag. No device authorisation based on deviceId alone; no real credentials in public simulator projects.
Backend sets receivedAt, normalised netKg and provenance. Invalid/missing linkage remains rejected/pending explicitly. Same ID/same payload is replay-safe; same ID/different payload conflicts. Reconnect retries cannot create extra landings. Draft ingestion cannot verify records.
Freeze representative valid, duplicate, unit-error, tare-error, out-of-order and disconnect fixtures before coding.

## Referral

A case must explicitly link sourceType Report or FieldObservation and sourceId. FieldObservation currently has submission only, not Report review rights; define additive authorised review before referral. Never expose all private observations to existing reviewers or relabel submitted as verified.
A human-reviewed case has evidence IDs and a restricted export, recipient category/optional verified contact reference, reviewed summary, location provenance and selected disclosure fields.
Separate referral-prepared state from external events. Minimum externally recorded event types: sent_manual, acknowledged_external, action_reported, resolution_evidence_recorded. They are attributed claims with optional evidence, not an automatic state sequence. Rejected/unreviewed case behaviour and urgent/suspected pollution routing must be agreed. AI uncertainty/failure never suppresses a genuine human referral.
Exporting returns a package/download only. No email/SMS/API dispatch, invented contacts or partner claims.
Expected revision/unique event IDs prevent duplicate or stale updates. Keep external timestamps distinct from Mvuvi recording time.

## Survey

surveyId, media reference/checksum, source, capturedAt if known, uploadedAt, cameraPosition optional, observationPosition optional, positionStatus estimated/confirmed/unknown, accuracy/source, reviewer/history. Unknown metadata remains unknown; never manufacture precision. Preserve original separately from thumbnails/tiles.
GIS owner provides GeoJSON/coordinate fixtures; app owner owns map rendering and filtered endpoints. Do not feed a new survey pipeline through the signed waste ML contract without agreement; no inference is required for Monday.

## Required design decisions

Choose demonstrated roles and scope enforcement; target DB and migration procedure; private storage and phone network topology; endpoint/payload fixtures; allowed referral transitions and export fields; measurement limits/rounding; original image limits; actor-owned field visibility. Log each in .harness/decisions/field-ops-v1.md. Unresolved decisions are blockers, not silent defaults.

### Fisher dashboard

The fisher dashboard is the fisher's private, phone-friendly home for their own landing history and weighing slips, status/correction follow-up, and clearly labelled period summaries. It must not require a fisher phone during a BMU-assisted landing. Personal voluntary CatchRecord entries stay visibly distinct from BMU-recorded, checked landings; neither is silently converted into the other. BMU membership/licence evidence status is informational and not official registration or approval. Environmental records/actions are not required on this screen. USSD is deferred; a later gateway must use the same ownership and site-scope rules.

Fisher BMU/KeFS references, licence details, and default vessel/gear metadata are stored on a private account-linked profile, separately from the BMU's participant record. Profile input is explicitly self-reported until an authorised verification process is designed; it does not assert KeFS lookup or registration. Landing records retain the actual trip context (vessel, ownership/registration, crew, grounds, gear/count and duration), while per-species batches retain measured weight and source. Per-batch sale status, amount and direct cost categories are fisher-entered financial records. Report received sales and recorded costs separately; calculate a net result only when payment is marked received and the fisher has marked direct costs complete. Incomplete values are not zero, and summaries are not receipts, official BMU accounts or verified profit.

### Local prototype topology

Local application development and software acceptance use a dedicated Docker PostgreSQL test container (`mvuvi-next-disposable`, loopback port 55432) and the existing private filesystem adapter under its local-only loopback restriction. Never target the production-linked database for tests. The container proves local schema/persistence only; it is not a selected hosted server, phone-reachable upload topology, physical-device acceptance, or field readiness. Keep media local and private until a supported deployed storage/network target is separately selected.

## Revised actor and connector agreement

NEXT-CONTRACTS must define site/capability grants for landing attendants, Mvuvi Net environmental operators and environmental reviewers. Existing reporter/reviewer roles do not automatically grant all new capabilities. Partner environmental scope must not expose private catches/income; fisher participation does not require environmental reporting.

Freeze station-context binding/expiry and connector authentication, plus original-image upload/provenance and optional inference interfaces. The standalone Wokwi event's demo IDs/source labels are not authenticated server scope. Define species suggestion linkage/version and manual confirmation for selected batches with the ML owner; preserve the separate existing species contract until an explicit coordinated change. Exact routes remain unaccepted until NEXT-CONTRACTS completes.

## Manual aligned contract requirements

Read 09-bmu-manual-alignment.md in docs/handoffs/next-phase. Agree a compact trip context and reuse references across batches: vessel type/length/unit, registration/ownership evidence, crew size, grounds, gear type/count, fishing duration/unit, catch types/weights and optional price/kg/currency/source/time. Define known/unknown/not-collected states and required/optional validation before implementation. Do not silently drop these fields or fabricate zeros to satisfy a payload. Sensor events reference the authorised batch, not the whole trip form.

Store occurred/recorded times, original measurement source and late-report/check history. Preserve collector/weigher/checker attribution; accept an explicit checker-separation policy including the bounded synthetic demo case. Weighing slip is a nonfinancial output, not FM 02 or proof of sale. Missing prices exclude the applicable record from value calculations with disclosed coverage; recorded catch value is not payment, BMU revenue or company profit.

Freeze report period, included verification/source states, completeness/coverage fields and prepare/review/export states. External submission is separately attributed. Actual local forms/officer delegations and current rules require confirmation before official/field compliance claims. No new financial transaction or CPUE endpoint is part of this contract. Agree purpose/access/custody/retention/backup/export/disclosure rather than assuming unrestricted Mvuvi data ownership.

## Official record numbers (8 November 2026)

People see and quote official record numbers, never internal ids.

- Format: `<PREFIX>-<YEAR>-<NUMBER>`, where `NUMBER` is a database sequence (`recordNumber`, unique across all years, at least five digits) and `YEAR` is the creation year in East Africa Time. A number never changes after creation.
- Prefixes: `LDG` landing (also the weighing record number), `ENV` environmental observation, `REF` referral.
- Shared formatter: `src/lib/record-number.ts` (`formatRecordNumber`). Existing rows were numbered in creation order by migration `20261108020000_official_record_numbers`.

Where the numbers appear:

| Endpoint | Field |
| --- | --- |
| `GET/POST /api/v1/ops/sites/{siteId}/landings`, verify, correction | `reference` (landing number) |
| `GET /api/v1/landings` (fisher) | `items[].reference`; `items[].batches[].saleReceivedAt` |
| `GET /api/v1/landings/{landingId}/slip` | `record.recordNumber`; file name `mvuvi-weighing-<number>.json` |
| `GET/POST /api/v1/ops/sites/{siteId}/surveys` | `officialNumber`; `fieldReference` (typed reference only, `null` when none); `referral.officialNumber` |
| `GET/POST /api/v1/ops/sites/{siteId}/surveys/{surveyId}/referral` | `officialNumber`; export `observation.officialNumber`, `observation.fieldReference` |
| `GET /api/v1/ops/sites/{siteId}/assistance` | `items[].landingReference` |

`surveyReference` is kept for compatibility. New observations without a typed reference store an empty value instead of a random id.

## Referral handoff steps and repeat visits (8 November 2026)

- `POST /api/v1/ops/sites/{siteId}/surveys/{surveyId}/referral/events` with `{ action, note? }` records an operator-reported step. Allowed path: `prepared → sent_by_operator → acknowledged → actioned`; `returned` from sent or acknowledged; a returned referral can be sent again. Requires `environment_reviewer`. Mvuvi never dispatches a referral.
- `GET/POST /api/v1/ops/sites/{siteId}/fixed-points` and `POST .../fixed-points/{pointId}/visits` record repeat counts at a fixed point with a required area (m²) and method. The list returns the newest 200 visits, oldest first, with `itemsPerSqm`.
- `POST /api/v1/ops/sites/{siteId}/landings/{landingId}/batches/{batchId}/sale` lets a `landing_checker` set the sale status. `saleReceivedAt` is set when money is first marked received and cleared when the status moves away; `saleStatusSetById` records the checker.
