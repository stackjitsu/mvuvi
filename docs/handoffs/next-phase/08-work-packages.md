> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

> Current integration amendment (6 November): read `docs/handoffs/next-phase/11-interactive-integrations.md` together with `10-delivery-reset.md`. Target real species/waste inference inside operational records and confirmed hardware interaction; simulation is a labelled fallback/test aid. Unknown hardware blocks only its physical acceptance.

> Dispatch update (6 November): read `10-delivery-reset.md` in this directory first. Its ALIGN queue, visual references and scoped local authority supersede conflicting sequencing/blanket holds below. This file supplies domain detail, not a competing plan.

# Implementation work packages

Authority: user clarification, 5 November 2026. This document is the planning baseline plus a status handoff; the local prototype has started, but its flows are not contract, field, or production acceptance. The remaining package criteria below are not implied complete. This document refines the existing task queue rather than creating competing implementation tasks.

## Local prototype status (6 November 2026)

- `/fisher` shows the signed-in fisher’s own profile, BMU-linked landings and personal sale/cost entries. Self-entered identity details are not KeFS verification; incomplete costs are not zero.
- `/bmu` provides assigned-site participant entry, trip context, manual species weights, landing history and separate-checker verification. It does not yet generate an official weighing slip, correction history or quarterly report.
- `/environment` supports assigned-site image upload, human review, and referral preparation/download. The package is not sent. Upload is a file workflow, not a live drone connection.
- After sign-in, `/dashboard` routes a user with one field assignment to that workspace; users with both field workspaces can choose. Unassigned direct access returns to the appropriate home. The shell only offers assigned staff workspaces.
- `npm run field-ops:seed-local` creates synthetic roles and records only for the guarded disposable Docker database. It is not production account/site provisioning. No official KeFS connection, external referral dispatch, scale acceptance, or field deployment is claimed.

The prototype currently uses provisional interface choices. Contract acceptance, hosted/phone-reachable media topology, local forms/delegations, slip/reporting requirements, and field validation remain open.

## Product boundary

Make the fisher's landing process easier through a BMU-assisted shared station. Mvuvi Net operators and environmental partners collect and review pollution evidence; fishers do not need a phone, drone or waste-reporting duty to use the landing service. Existing voluntary reporting remains available. Partner roles are proposed application permissions, not confirmed partnerships or official authority.

The common connection is a scoped coastal site and authorised access. Catch records and reviewed pollution observations remain separate records. A site overview may show both, but cannot infer that waste caused a catch decline, certify sustainability or expose private fisher income to environmental partners.

## Work allocation

| Package / task                          | Responsible lane                        | Changes and paths                                                                                                                          | Depends on              | Reviewable output                                                                                           |
| --------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| Baseline / NEXT-BASELINE                | Application                             | Reproduce startup/build/checks; inspect current auth, storage, migrations and model routes; evidence only unless a separate fix is claimed | None                    | Exact current results; named test target; network/storage gaps                                              |
| Interface agreement / NEXT-CONTRACTS    | Orchestrator with both owners           | docs/contracts/field-operations-v1.md, decision log, application API documentation coordinated with app owner                              | Baseline                | Accepted actor matrix, events, payloads, errors, media limits and test topology                             |
| Landing station / NEXT-LANDINGS         | Application, one writer                 | prisma/**, src/server/application/**, src/server/auth/**, src/app/**, src/features/**, tests/**                                            | Contracts               | Scoped participants, landings, batches, measurements, history, verification and weighing slip               |
| Environmental workflow / NEXT-REFERRALS | Same application writer, after landings | Same app-owned paths; reuse private report/media/review foundations                                                                        | Contracts and landings  | Partner/operator evidence intake, survey metadata, authorised review and referral export                    |
| AI compatibility / NEXT-ML              | Project owner / ML agent                | ml-service/**, src/server/ml-adapter/**, docs/ml/** and ML contracts                                                                       | Baseline                | Waste/species fixtures, supported labels, runtime evidence and failure behaviour; aerial evaluation limits  |
| Drone/GIS inputs / NEXT-GIS             | Project owner / GIS agent               | integrations/gis/**, docs/gis/**                                                                                                           | Contracts               | Original-image/provenance examples, coordinate fixtures, transfer procedure and import checks               |
| Measurement connector / NEXT-IOT        | Project owner / IoT agent               | integrations/iot/**, docs/iot/**                                                                                                           | Contracts               | Replay adapter and event suite; equipment/protocol readiness; actual app delivery waits for ingestion route |
| Joining flows / NEXT-INTEGRATE          | Application with project owner          | App-owned paths; coordinate any ML adapter changes                                                                                         | Feature and input tasks | Two saved/reloaded journeys, species suggestion attached to selected batch, tested device/media handoffs    |
| Acceptance / NEXT-RELEASE               | Independent reviewer                    | Read product source; write assigned evidence only                                                                                          | Integration             | Findings, exact checks, permissions/persistence evidence, startup and fallback                              |
| Actual equipment / NEXT-FIELD           | Project owner with app support          | Assigned field evidence; fixes require separate owner claims                                                                               | Release                 | Phone/network, actual scale and original drone export outcomes: pass/fail/not tested                        |

Full task IDs use MVUVI-NEXT-<NAME>-01. Roles do not imply additional humans: one developer owns app frontend/backend, project owner owns AI/ML/GIS/IoT. One active writing task per owner; independent owned paths may proceed only after explicit dispatch. Do not spawn workers from this document alone.

## Connection A: shared scale to verified landing

1. Attendant signs in and selects the assigned site, participant, landing and species-separated batch.
2. App creates an authorised station context. Connector receives only the binding/reference needed for that context; a public Wokwi project holds no real credentials.
3. Capture produces a stable event ID, reading basis, units and gross/tare values when available. The current Wokwi event is standalone demo output; synthetic site/batch IDs must be mapped to the authorised app context, not copied as authority.
4. Connector submits through the accepted authenticated API. The app checks scope, identity, event conflicts and units, derives net and stores a pending reading. Sensor preview never creates catch records automatically.
5. Attendant reviews and confirms the candidate. Verification is a separate authorised online action; weighing slip retrieval survives reload. Corrections preserve history.

Contract decisions: endpoint and response names; connector authentication; session expiry; gross/tare versus net-only input; rounding/limits; binding revision; durable retry ownership; duplicate/conflict handling. App owns ingress, validation and persistence; IoT owner owns transport and raw-device conversion. DeviceId and a source string are not authentication.

First delivery can replay captured Wokwi JSON through a local connector. Live Wokwi networking is optional and depends on the chosen topology. Physical transport is selected only after the real scale protocol is known. Manual weights remain attributable and distinct from simulated/device readings.

Acceptance examples: 26 kg gross minus 2 kg tare gives 24 kg net; duplicate retry produces one measurement; changed-payload replay conflicts; changing fisher/batch invalidates stale binding; forbidden scope is denied; unstable/invalid input cannot silently verify; server-confirmed source stays simulated for the simulator channel.

## Connection B: drone imagery to partner-reviewed pollution evidence

1. Mvuvi Net operator or assigned partner exports an original image from the controller/card to an authorised phone/laptop. Hardware transfer method remains equipment-dependent.
2. Authenticated upload saves actual bytes privately, with checksum, site, survey/source reference and known capture metadata. Preserve original separately from any resized inference image.
3. Record camera position separately from observed-waste position. Unknown GPS remains unknown; manual placement records estimation and uncertainty.
4. Optional waste inference returns a suggestion with model version. A reviewer can correct/continue when AI fails or misses waste. Existing ground-image model performance is not aerial acceptance.
5. Authorised human reviews evidence, then prepares a restricted referral package. Downloading it does not notify an agency. External handoff/acknowledgement/action claims are separately attributed records.

App owns upload storage, survey persistence, private map views, review permissions and exports. GIS owner supplies provenance/coordinate fixtures. ML owner supplies supported input and result/failure semantics. No new live flight SDK, video stream, fish counting or automated oil diagnosis.

Acceptance examples: original bytes and metadata survive retrieval; missing EXIF does not fabricate a location; camera marker is not reused as waste marker; wrong-role access is denied; AI failure still allows human review; partner sees only assigned evidence, not private catch/income; export has no dispatch side effect.

## Required system changes

- **Access:** define capabilities for landing attendant, environmental operator and reviewer, assigned to sites/organisations. Decide how these extend existing reporter/reviewer checks; do not promote all accounts or grant partners blanket access.
- **Data:** additive site/assignment, participant, landing/batch/measurement, survey/provenance and referral records or equivalent accepted schema. Preserve existing CatchRecord, Report and FieldObservation semantics. A reviewed FieldObservation needs explicit new review authority.
- **Media/network:** configure private storage that supports the chosen phone/device environment. Current loopback-only filesystem exception is not phone or hosted acceptance. Document auth origin, upload limits, service reachability and reconnect behaviour without printing secrets.
- **Landing UI:** participant/batch selection, tare/weight preview, source/status, confirmation, verification/history and weighing slip. Species suggestion is editable and attributed; adding unsupported species needs data and evaluation, not a dropdown-only claim.
- **Partner UI:** survey upload, evidence details, camera/object position handling, AI suggestion, human review and referral package/history. Do not make fishers collect environmental evidence.
- **Site overview:** role-filtered landing and reviewed environmental summaries with separate units/time periods. No causal impact score or public exact fishing locations.
- **Recovery:** clear pending/failed/saved states, replay safety, input preservation and manual weighing/image-import fallback. Do not advertise complete offline support without tests.

## Agent dispatch and evidence

Before writing, each agent returns its full task ID, allowed paths, dependency status, proposed changes, contract references and checks. Orchestrator records the claim in tasks.json. Workers never edit that ledger/plan/blockers or another owner's product paths. Each writes only .harness/evidence/field-ops/<TASK-ID>/** for evidence.

Handoff must include changed paths, interface/version consumed, exact commands and outcomes, fixtures used, persisted/retrieved evidence where applicable, known limits and the next owner action. No tested claim from a diagram, screenshot alone or model file presence. Review agents report findings to owners; fixes require an owner task.

Keep current Next.js/TypeScript/PostgreSQL/Prisma application and Python model service. The existing Wokwi Arduino simulation is reusable. No Rust rewrite, new broker, PostGIS migration, payment system or cold-chain deployment is needed for these two workflows.

## Start and finish gates

Start now: baseline, then accepted contracts. Read-only hardware inventory and model inspection can inform contracts without changing product code. Do not wait for hardware to reproduce the application.

Monday target: a saved/retrievable landing and weighing slip using manual/simulated weights, plus a saved/retrievable partner observation and referral from an imported image. Run agreed checks with honest skips. Tuesday target: test actual equipment and network paths; record unavailable equipment as not tested. These are prototype gates, not proof of improved income, reduced overfishing or environmental recovery.

## BMU manual refinement

Read 09-bmu-manual-alignment.md as part of this work package. NEXT-CONTRACTS accepts reusable vessel/crew/gear/grounds/duration context, source/missing-value rules, collector/weigher/checker capabilities and reporting states. NEXT-LANDINGS implements these with nonfinancial weighing slips and period/quarterly summaries. IoT supplies weight only; ML supplies suggestions only; GIS keeps fishing-ground data distinct and restricted. NEXT-INTEGRATE and NEXT-RELEASE verify the combined journey and no payment/revenue/official-submission claims.

Financial receipts, automatic fees, full FM accounting, banking, audit and patrol/enforcement remain deferred. Local official forms, delegations and current rules still need validation before compliance claims.
