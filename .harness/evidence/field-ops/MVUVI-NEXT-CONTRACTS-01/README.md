# MVUVI-NEXT-CONTRACTS-01 — proposed field-operations contract package

**Status: PROPOSED CONTRACT REVIEW — not accepted implementation authorization.**

This package gives the orchestrator and both owners a concrete interface to review. It does not amend `docs/contracts/field-operations-v1.md`, does not resolve `.harness/decisions/field-ops-v1.md`, and does not authorize schema, route, UI, migration, device, media, referral, or production work. No database or network was used for this review.

## Ownership, dependencies, and boundaries

| Item                       | Status                                      | Required next owner/action                                                                                                                                           |
| -------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Baseline                   | **Available, read-only**                    | Application owner and orchestrator use `.harness/evidence/field-ops/MVUVI-NEXT-BASELINE-01/README.md`; it reports current gaps and no field acceptance.              |
| Application contract       | **Proposed**                                | Application owner accepts or changes HTTP, persistence, authorization, revision, and export shapes.                                                                  |
| IoT/measurement contract   | **Blocked pending owner choice**            | Project owner chooses connector authentication, device protocol, and physical limits.                                                                                |
| ML/GIS/media contract      | **Blocked pending owner fixtures/topology** | Project owner supplies species/linkage, aerial provenance, coordinate, and inference fixtures; application owner selects private HTTPS/media topology with approval. |
| Field procedures           | **Open**                                    | Field owner confirms current forms, delegations, checker staffing, disclosure, and retention. Training manuals remain guidance, not local authority.                 |
| Disposable test target     | **Open blocker**                            | Obtain explicit approval and provision the named disposable target or an approved equivalent; never use the configured Neon target for this work.                    |
| Production/phone readiness | **Open blocker**                            | Select and approve hosted HTTPS and private media. Current loopback filesystem and `localhost` origin are not field acceptance.                                      |

### Exact scope boundary

Included in this proposed package:

1. Assisted BMU landing capture for a scoped participant, compact trip context, species batches, manual/simulated/device measurements, attribution, checker verification, correction history, and a nonfinancial weighing slip.
2. Authenticated measurement ingress bound to an authorised station and selected batch, with a manual fallback.
3. Private environmental survey/evidence intake, optional AI suggestion, human review, referral preparation/export, and separately attributed external-event records.
4. Period/quarterly reporting and export with source, verification, completeness, and price-coverage disclosure.
5. Least-privilege site assignment, privacy, custody, retention, and disclosure proposals.

Explicitly excluded: payments, sale receipts, BMU/Mvuvi accounting, fees, levies, banking, CPUE, stock assessment, sustainability or legal certification, KeFS/FIMS mirroring, public exact fishing locations, automatic agency dispatch, live drone control/video, autonomous oil diagnosis, fish counting/size or compliance claims, collection/transport/recovery/facility records, and a full offline guarantee. A weighing slip is not a financial receipt, payment, licence, or sustainability claim.

The proposed paths are compatible with the current implementation but intentionally supersede provisional details only after owner acceptance. Current compatibility evidence includes:

- Current landing create/list and validation: `src/app/api/v1/ops/sites/[siteId]/landings/route.ts:126-329`.
- Current checker separation and revision check: `src/app/api/v1/ops/sites/[siteId]/landings/[landingId]/verify/route.ts:28-83`.
- Current simulated measurement replay/tare rules: `src/app/api/v1/ops/sites/[siteId]/batches/[batchId]/simulated-measurements/route.ts:37-173`.
- Current survey metadata and unknown-coordinate handling: `src/app/api/v1/ops/sites/[siteId]/surveys/route.ts:84-203`.
- Current review and prepared-only referral behavior: `src/app/api/v1/ops/sites/[siteId]/surveys/[surveyId]/review/route.ts:11-67` and `.../referral/route.ts:17-190`.
- Current schema has provisional assignment strings, landing fields, survey positions, and batch source fields but no event/history/report state models: `prisma/schema.prisma:336-484`; the baseline records the resulting gaps at §5.2–§5.8.

No current route shape is treated as accepted merely because it exists. Existing `reporter` and `reviewer` roles remain unchanged; neither automatically grants these capabilities.

## Proposed actor and capability matrix

Every operational field action below requires an authenticated identity **and an assignment to the target site**. A global role or being a participant does not substitute for site assignment. Capability strings below are proposed application vocabulary, not official BMU, KeFS, agency, or legal appointments.

| Actor/capability                   | May do                                                                                                                                                                                    | May not do                                                                                                                                                                                                | Scope condition                                                                                                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `fisher` / participant             | View their own authorised landing/slip and explicitly separate voluntary catch/sales records; correct their own voluntary records through existing rules.                                 | Create a BMU landing as station staff, weigh/ingest a station event, verify/check a landing, review environmental evidence, see another fisher's income, or submit a referral by virtue of participation. | Own-account access only; no field capability is implied. A fisher need not have a phone during assisted capture.                            |
| `landing_attendant`                | Select an assigned participant, create/update an unverified landing, capture trip context, enter manual weights, open a station context, and submit an authorised simulated/device event. | Verify/check the landing, change a verified record in place, infer payment/licence/sustainability, or access environmental evidence unless separately assigned.                                           | Assigned site; participant and batch must belong to that site. Collector/weigher attribution is server-recorded.                            |
| `landing_checker`                  | Read assigned-site landing evidence and verify or reject a pending landing when separation rules pass; record a correction/review event as permitted.                                     | Verify a landing they recorded/weighed, ingest measurement as a connector, alter immutable history, or access private fisher income by default.                                                           | Assigned site; checker identity must differ from the relevant collector/weigher in real workflow.                                           |
| `reporting_officer` **(proposed)** | Prepare, independently review, and export assigned-site period summaries using only permitted landing/report fields; record report state and attribution.                                 | Submit automatically to an authority, create payments/accounting/CPUE, expose raw fisher income or exact grounds by default, or release an unreviewed report.                                             | Assigned site/organisation; report preparer and reviewer must differ. A second account with the same capability is not an invented role.    |
| `environment_operator`             | Upload/import private survey media and metadata for an assigned site; view only environmental evidence authorised for that assignment.                                                    | Review their own survey, access private catch/income, infer causal catch impact, or dispatch a referral.                                                                                                  | Assigned site; source record access is explicit and selected, not blanket.                                                                  |
| `environment_reviewer`             | Review assigned environmental evidence, distinguish AI suggestion from human decision, prepare and export a restricted referral, and record an actually performed external event.         | Review their own upload in real workflow, see private catch/income, send automatically, or mark acknowledgement/action/resolution without an attributed event.                                            | Assigned site; reviewer must be separate from uploader for real workflow.                                                                   |
| `admin` / `project owner`          | Provision/revoke assignments through an auditable administrative process; approve contract, field, ML/GIS/IoT, storage, and disclosure decisions.                                         | Gain operational access merely from administration/project ownership, bypass site scope, or act as an official BMU/agency authority.                                                                      | Must receive an explicit site capability assignment to perform field actions. Break-glass access, if approved later, is separately audited. |

Existing `reporter` and `reviewer` roles do **not** automatically grant any row above. A reviewer of existing reports is not an environmental reviewer or landing checker unless explicitly provisioned and site-assigned.

## Shared wire and error conventions

All four boundaries use UUID/opaque stable IDs, RFC 3339 timestamps with offsets at input, UTC storage, server `recordedAt`/`receivedAt`, private no-store responses, and server-side site/organisation authorization. Mutating requests use an idempotency key where a human/client submits a new record; connector events use stable `eventId` plus a request hash. A successful exact retry returns the original representation with `replay: true` (normally `200`); changed content for the same key/ID returns `409` and never creates a second record.

Proposed errors have the existing application envelope:

```json
{
  "error": {
    "code": "STABLE_MACHINE_CODE",
    "message": "Safe explanation",
    "fieldErrors": { "field": ["reason"] },
    "retryable": false
  }
}
```

Use `401` for no session, `403` for capability/separation/privacy denial, `404` for an unowned or out-of-scope resource without existence leakage, `409` for idempotency/revision/state/binding conflicts, `413` for oversized media, `415` for unsupported media, `422` for invalid fields, and `500/503` only for safe service failures. Never return credentials, raw connector errors, private storage keys, or unredacted provider errors.

## Frozen proposed compact trip context

The following is a proposed shape to make implementation executable. It is not accepted until the application owner and field owner approve requiredness and local terminology. All keys are present in a stored context. A value-bearing field has `state: "known"`; missing fields must use one of `unknown`, `not_collected`, or `not_applicable`, and never silently collapse to `null`, zero, or an empty string. The proposed JSON uses the current codebase's camel-case spellings: `lengthM` (`length_m`), `registrationReference`, `ownershipReference`, `crewCount` (`crew_count`), `fishingGround` (`fishing_ground_ref` plus `restrictedDescription`), `gear.type`/`gear.count`, and `duration` (`duration_hours`).

```json
{
  "vesselType": { "value": "canoe", "state": "known" },
  "lengthM": { "value": 7.25, "unit": "m", "state": "known" },
  "registrationReference": { "value": null, "state": "unknown" },
  "ownershipReference": { "value": null, "state": "not_collected" },
  "crewCount": { "value": 4, "unit": "persons", "state": "known" },
  "fishingGround": {
    "reference": null,
    "restrictedDescription": "south reef sector",
    "state": "known",
    "disclosure": "restricted"
  },
  "gear": {
    "type": "gillnet",
    "count": 2,
    "countUnit": "items",
    "state": "known"
  },
  "duration": { "value": 6.5, "unit": "h", "state": "known" }
}
```

Proposed validation: `lengthM` is non-negative, max `100.00`, rounded to `0.01 m`; `crewCount` is an integer `0..1000`; gear count is integer `0..10000`; duration is `0..1000 h`, rounded to `0.01 h`; text references are bounded and trimmed. Grounds are restricted by default and never exposed to environmental actors or public feeds. Registration and ownership references are evidence strings, not approvals. The owner must decide whether any context field is mandatory beyond a site, participant, occurrence time, and at least one species batch; until then, a missing state is required for every omitted context value.

Every landing also records:

- `occurredAt`: when the trip/catch happened; required and distinct from recording time.
- `recordedAt`: server time when Mvuvi accepted the record; immutable.
- `lateEntry`: `{ "isLate": boolean, "reason": string|null }`, derived/confirmed from the occurrence versus recording policy and never a client-only assertion.
- `collector`: server-attributed user ID/capability for trip/context capture.
- `weigher`: server-attributed user or authenticated connector actor for each measurement.
- `checker`: append-only verification/rejection actor, nullable until checked.
- `delegatedAuthority`: optional explicit delegation reference, validity interval, and granting owner; it is not inferred from a role name.
- `provenance.source`: one of `manual`, `simulated`, `device`, or `reported_later`. `reported_later` is never presented as a live device capture.

### Proposed landing states and source values

Landing state is one of `pending`, `verified`, `rejected`, or `superseded`. A new landing is `pending`; a checker can move it to `verified` or `rejected`; a correction appends a new pending revision and marks the old record `superseded`. Verified records and their measurements are immutable except through an append/supersede correction with a reason. A batch may carry `measurementSource` `manual`, `simulated`, `device`, or `reported_later`; the server sets this from the authenticated path and never trusts a client flag. There is no `payment_received`, `receipt`, `licence_approved`, or `sustainable` landing state.

The generated **weighing slip** is a read-only representation of participant/site reference, landing/trip times, context completeness, species batches, weights, source, attribution, verification state, correction lineage, and a prominent statement: **“Nonfinancial weighing record — not a receipt, payment confirmation, licence, or sustainability certification.”** It contains no sale amount, fee, payment, revenue, licence decision, or sustainability claim. Fisher sale/cost records remain separate from the BMU landing.

## Boundary 1 — landing HTTP API v1

**Purpose.** Create/retrieve scoped assisted landings, reusable trip context, species-separated batches, verification/rejection, correction lineage, and nonfinancial weighing slips.

**Proposed operations and shapes.**

- `POST /api/v1/ops/sites/{siteId}/landings` with `Idempotency-Key` and `{participantId, occurredAt, tripContext, lateEntry?, batches:[{batchId?, speciesName, measurement?}]}`. `measurement` may initially be absent, manual, simulated, or device-linked; all source and attribution fields are server-derived.
- `GET /api/v1/ops/sites/{siteId}/landings` returns `{items:[landing], nextCursor}`. A landing includes IDs, state, context/missing states, occurrence/recorded times, late provenance, source counts, collector/weigher/checker attribution subject to actor disclosure, revision, and batches.
- `POST /api/v1/ops/sites/{siteId}/landings/{landingId}/verify` with `{expectedRevision, decision:"verified"|"rejected", reason?}`. It returns the new revision and append-only event, not a claim of physical accuracy.
- `POST /api/v1/ops/sites/{siteId}/landings/{landingId}/corrections` creates a superseding record with `{expectedRevision, reason, changedFields}`; it never rewrites history.
- `GET /api/v1/ops/sites/{siteId}/landings/{landingId}/weighing-slip` returns the nonfinancial slip representation; it does not create a receipt or external submission.

**Actors.** `landing_attendant` creates/captures; `landing_checker` verifies/rejects only within site and separation rules; `fisher` reads only their own authorised landing/slip; `reporting_officer` reads only fields allowed for a report; admin/project owner has no runtime access without assignment.

**Idempotency, revisions, errors.** Human creates/corrections require an idempotency key scoped to actor and operation. Exact replay is `200` with `replay:true`; changed payload is `409 IDEMPOTENCY_CONFLICT`. Verification/correction requires `expectedRevision`; stale or immutable records return `409 LANDING_REVISION_CONFLICT`. Invalid context/weight returns `422`; missing assignment `403 SITE_ACCESS_REQUIRED`; self-check `403 SEPARATION_REQUIRED`.

**Privacy.** Site scope is checked on every query and mutation. Exact fishing grounds are restricted to authorised landing/reporting actors; environmental access never exposes private catch or income. Voluntary `CatchRecord` and fisher financial fields are never silently merged into this landing API.

**Implementation owner.** Application owner, after both-owner contract acceptance; field owner approves operational names/disclosures. Current compatible routes are listed above, but their current response omits attribution and history and is therefore provisional.

## Boundary 2 — measurement ingress v1

**Purpose.** Accept a manual fallback or an authenticated simulated/device measurement for one authorised batch without allowing a preview to create a landing or an untrusted device to impersonate a source.

**Proposed request/response.**

- Manual endpoint: `POST /api/v1/ops/sites/{siteId}/batches/{batchId}/measurements/manual` with `{idempotencyKey, source:"manual"|"reported_later", capturedAt?, readingBasis:"gross_with_separate_tare"|"net_only", grossKg?, tareKg?, netKg?, note?}`. A manual net-only value must say `readingBasis:"net_only"`; a gross/tare value derives net server-side.
- Connector endpoint: `POST /api/v1/ops/measurement-ingress/v1/events` with `{eventId, connectorId, deviceId, stationContextId, stationBindingRevision, batchRef, capturedAt, sequence?, unit:"kg", stable:true, readingBasis:"gross_with_separate_tare", grossKg, tareKg}`. Connector authentication is out-of-band and server-verified; `deviceId` is descriptive and never sufficient.
- Response: `{measurementId, batchId, source, grossKg, tareKg, netKg, capturedAt, receivedAt, weigher, status:"accepted"|"pending", replay:false|true}`. The simulator cannot return `device` and a physical device cannot be relabelled `simulated` by payload.

**Limits/units/rounding.** Weight unit is kilograms only in v1; numeric values are finite, non-negative, max three decimal places, max gross `1000.000 kg`, tare `<= gross`, and derived net is rounded half-up to `0.001 kg`. A stable gross/tare event must have positive net. The application owner and IoT owner must approve whether a future net-only connector is allowed; it is not accepted by this package for device events.

**Station binding.** The server creates a single-use-or-replay-safe station context bound to site, landing, batch, actor/connector purpose, and binding revision. Proposed expiry is **15 minutes from creation or last accepted event, whichever comes first**, with immediate invalidation on batch reassignment, landing correction, verification, revocation, or site-scope change. An event with an expired/mismatched revision is `409 STATION_BINDING_STALE`. Unknown/unassigned events are retained as `pending` only if the owner approves that store; they never create a catch record automatically.

**Authentication and fallback.** A connector must use an authenticated server-approved connector protocol/credential bound to the station context. The protocol (signed request, mTLS, or another owner-approved mechanism) remains a blocker; no public Wokwi credential is allowed. The application must always offer an attributable manual fallback when connector authentication, network, or hardware is unavailable. Manual fallback is not relabelled as device data.

**Actors.** `landing_attendant` may open a manual/synthetic context at an assigned site; an authenticated connector submits only to its bound context; `landing_checker` does not ingest; no fisher/environment actor can submit. Verification remains a separate checker action.

**Replay/conflict/errors.** Same `eventId` and canonical payload returns `200` replay; same ID with changed payload returns `409 MEASUREMENT_CONFLICT`; bad units/tare/finite/limit returns `422 MEASUREMENT_INVALID` or a stable field code; expired binding returns `409 STATION_BINDING_STALE`; verified batch returns `409 LANDING_LOCKED`. A rejected event never changes a batch.

**Privacy and owner.** Connector payload contains only the authorised site/batch context needed for weighing, no participant income, licence, or environmental data. Application owner owns ingress authorization/persistence; IoT owner owns device conversion/protocol and physical readiness. The standalone Wokwi event remains a fixture, not device acceptance.

## Boundary 3 — environmental evidence/referral v1

**Purpose.** Import private environmental evidence, preserve provenance and coordinate uncertainty, allow optional AI assistance followed by human review, and produce a restricted referral package without dispatch.

**Survey request/response shape.** `POST /api/v1/ops/sites/{siteId}/surveys` is multipart with original `media`, metadata JSON `{surveyReference, sourceType:"Report"|"FieldObservation"|"imported_media", sourceId?, capturedAt?, cameraPosition?, observationPosition?, positionStatus:"confirmed"|"estimated"|"unknown", accuracyMeters?, provenance}`. `uploadedAt`, checksum, detected media type, uploader, and storage reference are server-set. Original bytes are retained separately from any derivative/inference image. Response is `{surveyId, surveyReference, checksum, capturedAt, uploadedAt, cameraPosition, observationPosition, positionStatus, aiSuggestion:null|suggestion, review:{state:"pending"...}}`.

Camera position and observed-object position are different nullable objects. Unknown GPS stays unknown; missing EXIF never becomes a fabricated coordinate. `cameraPosition` is where the camera/platform was; `observationPosition` may be estimated or confirmed for the observed waste and carries source/uncertainty.

**Review and referral.** `POST .../surveys/{surveyId}/review` takes `{expectedRevision, decision:"reviewed"|"dismissed", summary, humanFinding?, aiAssessment?}` and records reviewer/history. AI is a suggestion with model/version/outcome; it is not a human decision, and `no_match`, timeout, or model failure never suppresses human review. `POST .../surveys/{surveyId}/referral` takes selected disclosure fields, `recipientCategory`, summary, and optional **verified** contact reference; it returns a prepared case. `GET .../referral` downloads a bounded package only. Export is not send.

**Source access.** A case explicitly records `sourceType` and `sourceId` when based on an existing `Report` or `FieldObservation`. `Report` remains private to its owner and explicitly authorised reviewers; `FieldObservation` is not automatically a reviewed report and is exposed only when the assigned environmental scope and source authorization permit it. An environmental actor cannot discover all reports/observations by site. Environmental access never exposes private catch/income, and fishing-ground references remain restricted.

**External events.** Separate append-only records use only attributed types `sent_manual`, `acknowledged_external`, `action_reported`, and `resolution_evidence_recorded`, with actor, recorded time, optional external time, channel, contact/reference source, evidence IDs, and expected revision. They are claims of an event actually performed, not an automatic sequence. No email/SMS/API dispatch, invented contact, automatic acknowledgement, or automatic cleanup/resolution occurs.

**Actors, errors, owner.** `environment_operator` uploads assigned-site evidence; `environment_reviewer` reviews, prepares, exports, and records performed events but cannot self-review in real workflow; `reporting_officer` sees only explicitly authorised report aggregates; no one receives catch/income through environmental membership. Replay is `200`; changed idempotency or stale revision is `409`; unreviewed referral is `409 REVIEW_REQUIRED`; wrong role/site is `403 SITE_ACCESS_REQUIRED`; invalid media/metadata is `413`, `415`, or `422`. Application owner owns storage, authorization, and state; project owner owns GIS/ML provenance and fixtures; field owner confirms disclosure/contact semantics.

## Boundary 4 — reporting/export v1

**Purpose.** Produce reviewable period summaries from scoped landing data without becoming accounting, payment, CPUE, stock, or government-submission software.

**Request/response shape.** `GET /api/v1/ops/sites/{siteId}/reports/landings?from=...&to=...&species=...&verificationState=...&sourceState=...&completeness=...&priceCoverage=...` uses an inclusive period in `Africa/Nairobi` (the final timezone requires owner confirmation). Filters are echoed in the response:

```json
{
  "reportId": "report_test_001",
  "period": {
    "from": "2026-10-01",
    "to": "2026-12-31",
    "timezone": "Africa/Nairobi"
  },
  "filters": {
    "species": ["species_alpha"],
    "verificationState": ["verified"],
    "sourceState": ["manual", "simulated"],
    "completeness": "all",
    "priceCoverage": "reported_only"
  },
  "totals": {
    "batches": 2,
    "netKg": 36.5,
    "bySpecies": [
      { "species": "species_alpha", "netKg": 24.0 },
      { "species": "species_beta", "netKg": 12.5 }
    ]
  },
  "coverage": {
    "completeContext": 1,
    "incompleteContext": 1,
    "priceReported": 0,
    "priceMissing": 2,
    "excluded": []
  },
  "state": "prepared",
  "attribution": {
    "preparedBy": "user_test_reporting",
    "reviewedBy": null,
    "exportedBy": null
  },
  "estimatedValue": null
}
```

Proposed lifecycle is `prepared → reviewed → exported`; an export is a download/package event, not a submission. A report must disclose included verification/source states, incomplete context, missing effort, price coverage, excluded records, and whether any estimated value is omitted. Estimated catch value is allowed only when the owner accepts price/kg semantics and sufficient coverage; it is labelled estimated and is never sale proceeds, BMU revenue, Mvuvi revenue, or a payment. No CPUE/payment/accounting fields or calculations are included.

**Actors and concurrency.** An assigned `reporting_officer` prepares a report; a different assigned reporting officer reviews it; an authorised reporting officer exports only after review. Landing checkers do not automatically become reporting officers. Each transition takes `expectedRevision`, actor attribution, reason where relevant, and idempotency; stale transitions are `409 REPORT_REVISION_CONFLICT`. No automatic external submission exists; any later handoff would be a separate attributed event and contract.

**Privacy and owner.** Reports disclose site-scoped aggregates and approved context completeness, not individual fisher income, sale/cost rows, or exact fishing grounds by default. Environmental partners receive no landing report through site membership. Application owner implements the report; field/project owner approves disclosure, retention, and period semantics. The current all-time fisher finance summary (`src/app/api/v1/landings/route.ts`) is not this report and must not be relabelled as one.

## Checker separation and bounded synthetic exception

Real workflow: the checker must not be the landing collector or weigher for the record under review; a landing attendant cannot verify their own landing. An environmental reviewer must not review the survey they uploaded. A reporting reviewer must not review a report they prepared. Separation is enforced server-side, recorded in history, and tested with denied actions; a role name or a second browser tab does not bypass it.

Bounded synthetic exception: a single synthetic test actor may perform collector, weigher, checker, or environmental review actions **only** when every request carries `fixtureMarker: "synthetic_field_ops_demo_v1"`, all IDs/media are synthetic, the test capability is explicitly provisioned in the disposable target, and no external event is sent. The response and evidence must say `synthetic_demo_only: true`. This exception cannot be used in a hosted/real target, cannot prove staffing or field/legal compliance, and must never be called field acceptance. A normal assigned actor without that marker receives `403 SEPARATION_REQUIRED`.

## Data custody, retention, and disclosure proposals

These are review proposals, not accepted policy:

- **Custody:** the application is custodian of operational rows, immutable history, checksums, and access audit; the media adapter stores original bytes privately and never exposes a public URL. ML receives only an owner-approved derivative/input and returns a suggestion; GIS owns semantic coordinate interpretation; IoT owns raw-device conversion. No raw data may be sold or disclosed by implication.
- **Retention proposal:** synthetic records and media are disposable with the approved local test target. For a hosted prototype, retain landing/audit/event rows for 24 months after last activity, original environmental media for 12 months after final review/referral, and prepared referral packages/events for 24 months after the last event, subject to a field-owner/legal review. No automatic deletion runs until this schedule is approved and a backup/restore rule is recorded.
- **Disclosure proposal:** fishers see their own slips; landing staff see only assigned-site operational landing fields; reporting officers see approved aggregates and coverage; environmental operators/reviewers see only assigned environmental evidence and selected source records; external referral exports contain selected survey media/provenance/review fields and a verified recipient reference only. Exact grounds, private catch, sale, cost, and income are excluded by default. Admin/project owner access is administrative, not blanket data access.
- **Correction/export:** append-only corrections preserve old values and actor/time; exports are private, no-store, bounded, checksum-linked, and logged. Backups inherit access/retention controls. A deletion or disclosure request requires an owner-approved policy and audit entry rather than an ad hoc route.

### Owner approvals required before acceptance

The orchestrator must obtain explicit approval for: disposable DB target; hosted HTTPS/private media topology; actual local forms, delegations, current rules, and field staffing; final capability names and assignment semantics; required/optional context and missing states; report/export disclosure and retention; connector authentication/device protocol and physical limits; ML/GIS fixtures and species/batch linkage; verified external referral contact source; and the bounded synthetic single-operator exception. No manual statement alone resolves these.

## Proposed decision-to-acceptance map and blockers

| Decision                        | Contract acceptance evidence required                                                                                                                               | Current blocker                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| D1 test target                  | Orchestrator records approved disposable DB name/host guard, migration/seed procedure, and a no-Neon persistence run.                                               | **OPEN-BLOCKER:** baseline §3 says no target/approval; Docker/PostgreSQL binaries absent.                                                  |
| D2 HTTPS/private media          | Owner records hosted HTTPS origin, private media provider/limits, auth/cookie/reconnect behavior; phone retrieves an original privately.                            | **OPEN-BLOCKER:** loopback-only storage/origin; baseline §4.                                                                               |
| D3 local procedures             | Field owner supplies current form/delegation/checker rules and marks official-fit claims or exclusions.                                                             | **OPEN-BLOCKER:** manuals are training guidance, not current local authority.                                                              |
| D4 capabilities                 | Both owners sign final names, assignment scope, separation rules, and denial matrix; automated cross-site/role checks pass.                                         | **OPEN-BLOCKER:** current `String[]` capabilities are provisional; existing roles do not grant these.                                      |
| D5 trip context                 | Contract fixture round-trips every field/unit and all three missing states; late entry and attribution survive reload.                                              | **OPEN-BLOCKER:** current nullable fields and client `reportedLate` conflate states (`prisma/schema.prisma:386-397`, route `:271-328`).    |
| D6 connector auth               | IoT owner supplies authenticated connector protocol, credential lifecycle, simulator boundary, and event fixture; deviceId-only request is denied.                  | **OPEN-BLOCKER:** current route trusts session/capability and stores no raw event/auth/binding (`simulated-measurements/route.ts:37-107`). |
| D7 measurement limits/binding   | Approved kg limits/rounding/expiry plus valid, replay, conflict, tare, stale-binding and verified-lock fixtures pass.                                               | **OPEN-BLOCKER:** current route has only provisional 3-decimal/1000 kg rules and no station binding/history.                               |
| D8 ML/GIS linkage               | Project owner provides supported species/model and aerial coordinate/provenance fixtures; human correction and unknown GPS are preserved.                           | **OPEN-BLOCKER:** existing model availability is not aerial validation or taxonomy approval.                                               |
| D9 referral source/contact      | Field/project owner approves Report vs FieldObservation access, recipient categories, verified contact source, selected export fields, and external event evidence. | **OPEN-BLOCKER:** current referral has no source link/contact/event model (`.../referral/route.ts:53-90`; baseline §5.7).                  |
| D10 report/disclosure/retention | Approved period timezone, filters, state machine, price coverage, retention schedule, and privacy review; export has no dispatch side effect.                       | **OPEN-BLOCKER:** no period report/states or final custody/disclosure policy (baseline §5.4).                                              |
| D11 synthetic exception         | Disposable-target fixture is explicitly marked, single-actor behavior is accepted, production/field paths reject marker, and evidence says demo-only.               | **OPEN-BLOCKER:** owner must approve exception; it cannot be inferred from a seed/manual.                                                  |
| D12 endpoint package            | Application owner accepts exact paths, JSON/multipart shapes, status/code vocabulary, idempotency, revision, and owner assignments in this README/fixtures.         | **OPEN-BLOCKER:** current routes are provisional and do not cover corrections, slips, reports, or external events.                         |

Acceptance of this package requires the orchestrator to record decisions and evidence separately. Until then, every fixture in `fixtures.md` is **PROPOSED**, even where it mirrors a current route behavior.
