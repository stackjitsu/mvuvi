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

## Revised actor and connector agreement

NEXT-CONTRACTS must define site/capability grants for landing attendants, Mvuvi Net environmental operators and environmental reviewers. Existing reporter/reviewer roles do not automatically grant all new capabilities. Partner environmental scope must not expose private catches/income; fisher participation does not require environmental reporting.

Freeze station-context binding/expiry and connector authentication, plus original-image upload/provenance and optional inference interfaces. The standalone Wokwi event's demo IDs/source labels are not authenticated server scope. Define species suggestion linkage/version and manual confirmation for selected batches with the ML owner; preserve the separate existing species contract until an explicit coordinated change. Exact routes remain unaccepted until NEXT-CONTRACTS completes.

## Manual aligned contract requirements

Read 09-bmu-manual-alignment.md in docs/handoffs/next-phase. Agree a compact trip context and reuse references across batches: vessel type/length/unit, registration/ownership evidence, crew size, grounds, gear type/count, fishing duration/unit, catch types/weights and optional price/kg/currency/source/time. Define known/unknown/not-collected states and required/optional validation before implementation. Do not silently drop these fields or fabricate zeros to satisfy a payload. Sensor events reference the authorised batch, not the whole trip form.

Store occurred/recorded times, original measurement source and late-report/check history. Preserve collector/weigher/checker attribution; accept an explicit checker-separation policy including the bounded synthetic demo case. Weighing slip is a nonfinancial output, not FM 02 or proof of sale. Missing prices exclude the applicable record from value calculations with disclosed coverage; recorded catch value is not payment, BMU revenue or company profit.

Freeze report period, included verification/source states, completeness/coverage fields and prepare/review/export states. External submission is separately attributed. Actual local forms/officer delegations and current rules require confirmation before official/field compliance claims. No new financial transaction or CPUE endpoint is part of this contract. Agree purpose/access/custody/retention/backup/export/disclosure rather than assuming unrestricted Mvuvi data ownership.
