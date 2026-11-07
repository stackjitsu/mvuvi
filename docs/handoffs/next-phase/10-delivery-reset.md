> Current pilot alignment (7 November): read `docs/handoffs/next-phase/13-coastal-site-pilot.md`, `docs/next-phase/Mvuvi-Net-Concept-Note-2026-11-07.md` and `docs/next-phase/Mvuvi-Net-Judges-Facts-and-Defence-2026-11-07.md`. Fisheries stays core; one waste-point handoff is bounded. Species/weight IoT is reported available by the project owner: link actual evidence rather than rebuild or assume physical acceptance. Waste Wokwi is deferred and is not a current release dependency. Earlier requirements apply only where compatible.

> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

> Current integration amendment (6 November): read `docs/handoffs/next-phase/11-interactive-integrations.md` together with `10-delivery-reset.md`. Target real species/waste inference inside operational records and confirmed hardware interaction; simulation is a labelled fallback/test aid. Unknown hardware blocks only its physical acceptance.

# Mvuvi Net delivery authority — 6 November 2026

This is the current implementation brief, authorised by the user's request to align the harness with the agreed product, design mockups and integrations. It supersedes contradictory dispatch/approval instructions in earlier plans and handoffs for the local prototype. It does not assert acceptance of the entire proposed field contract or authorise production actions. Read AGENTS.md, this brief, the relevant contract and your assigned task; do not restart historical planning.

## Product and scope

Make BMU-assisted fisheries records easy to capture, check and use, while environmental operators/partners independently document coastal waste and prepare referrals. Shared sites connect the workflows; private fisher finances remain separate. Fishers need neither a smartphone nor a waste-collection duty. Records support management; they do not prove stock health, legal compliance or pollution-caused catch changes.

Primary routes: `/` explains the product; `/sign-in` authenticates; `/dashboard` routes; `/fisher`, `/bmu`, `/environment` perform the core jobs. Retain community reports/reviews, personal catch notes, rewards and simulations as labelled secondary services. Preserve existing records and route compatibility.

Required local outcomes: role-shaped UI; linked fisheries records; separate checking/correction history; nonfinancial weighing slip and bounded period summary; device-to-record delivery with explicit fallback; original aerial-image intake with provenance, real species/waste model integration and human-optional model use and human review; prepared referral download. Full accounting, collection/facility logistics, autonomous drone control and automatic external sending remain deferred.

## Dispatch and authority

- The active correction queue is `MVUVI-NEXT-ALIGN-*` in tasks.json, after REALIGN-01. Earlier NEXT tasks are retained for history and gap traceability; do not dispatch duplicate work from them.
- One application writer owns UI/API/schema/shared tests. Orchestrator alone edits ledger/plan/blockers. ML/GIS/IoT owners provide owned-path inputs; coordinate before changing shared contracts. No worker is launched by this file.
- Claim the assigned bounded task, preserve the dirty tree, inspect existing implementation and extend it. Do not rebuild working auth, roles or records. A short source reconciliation belongs inside the task, not a new audit phase.
- Existing user-authorised local code and synthetic workflows may be corrected now. Resolve routine layout, labels, validation and local adapter choices without another blanket approval request.
- Use the existing least-privilege site assignment and separate-checker behaviour. Never add a single-person verification exception by inference.
- Reproduce the named disposable target before persistence tests. Existing project records identify `mvuvi-next-disposable` on loopback 55432, but older notes disagree about availability. Check current target identity without printing credentials. If absent, record the exact blocker; continue UI/fixture/connector work. Never substitute configured Neon/production.
- Existing approval for a disposable target applies only if it can be verified from the local setup/evidence. Do not migrate, seed or provision roles on an unidentified target. Missing hosted HTTPS/private object storage blocks phone/hosted acceptance, not local UI work.
- Physical protocol/calibration, official procedures, production access, data-sharing/retention policy and real external dispatch remain decisions requiring their actual owners. Limit a blocker to the affected slice. Record any unresolved request/response choice in the contract before its consumer is changed; do not label the entire draft accepted.

## Visual specification: borrow composition, not only colours

References live at `../design-mockups/` relative to repository root. Open the PNGs before implementation. They are concept images, not shipped behaviour or feature authority.

| Reference                   | Apply                                                                                                                 | Adapt/exclude                                                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| fisheries-workflow-v2.png   | Compact labelled rows, strong green stage header, large gross/tare/net, clear next action, consistent task navigation | BMU output is a nonfinancial weighing slip; private sale/cost editing belongs to fisher. No juvenile or sustainability certification.                                   |
| waste-drone-workflow-v2.png | Large original-image preview, camera/object-position distinction, human-review actions                                | Use import → review → prepared referral. Do not build collection, facility receipts, collector payouts or cleanup claims.                                               |
| regional-operations-v2.png  | Workspace shell, section hierarchy, pending-task emphasis, consistent icons                                           | No broad regional access, invented metrics or combined private-income dashboard. Map only if an existing scoped source supports it; never add a map just to fill space. |

Use warm neutral backgrounds, coastal green, restrained mint, clear typography, thin borders and a consistent icon family. Avoid nested cards for every label and oversized introductory banners on operational screens. Match visual hierarchy and task density, not literal generated text or decorative tablet frames.

### Screen acceptance

1. **Shared shell:** stable brand/site/role context, assigned navigation, EN/SW and sign-out. Phone header/drawer/bottom navigation must not obscure inputs or actions. Test at top and mid-scroll; full-page sticky captures alone cannot prove viewport correctness.
2. **BMU capture:** participant → trip → species/measurement → review/save. Show one stage at a time. During weighing, measurement source/status and gross/tare/net dominate; Continue is primary. Put checking queue and full history in distinct views, not below a permanently open form.
3. **BMU checking:** pending/returned queue → selected record with attribution and history → verify or return with reason. Recorder cannot check their own entry. Corrections preserve lineage and require checking where applicable.
4. **Fisher overview/detail:** compact account heading, readable totals with completeness basis, compact landing list and visible incomplete-record action. Open detail to edit finances; no default wall of batch forms. Profile remains secondary. Weight verification and self-recorded financial completeness are separate statuses.
5. **Environmental intake:** choose/capture supported image → large preview → essential metadata → submit. Preserve file/input on recoverable failure. GPS is optional; camera location never silently becomes waste location.
6. **Environmental review:** large image beside/before context and decision actions; technical identifiers/hash in a disclosure. Missing original image is an explicit evidence gap, not valid visual evidence. Reviewed/dismissed/pending states are clear. Download retains Prepared—not sent.

Capture full-shell 390px and 1440px screenshots, EN and SW, with populated synthetic data. Include overview, detail, capture measurement stage, checker decision, intake preview and review. Save the viewport at top and scroll/action area as well as optional full page. For each screen record reference → implemented elements → remaining differences. Do not claim visual completion from a colour change, component fixture, screenshot existence or test pass count.

## Connected scale slice — physical-first amendment

Read 11-interactive-integrations.md for current physical-source requirements. A physical connection is a required target when compatible equipment is available; replay cannot close physical acceptance. Current distinction: Wokwi firmware emits serial; the browser wizard generates a local sample; a simulated-measurement endpoint exists. These are separate pieces until a connector delivers and persists the event.

Target: Wokwi serial/exported event → local connector → authenticated application ingestion → selected pending site/landing/species batch → save/reload → separate checking. A captured-event replay can prove the adapter/software boundary; only observed Wokwi-to-connector transport proves that live simulator connection. Neither proves physical hardware.

- Reuse `integrations/iot/wokwi/**`, existing event fixtures and `src/app/api/v1/ops/sites/[siteId]/batches/[batchId]/simulated-measurements/route.ts`. Reconcile actual payloads with firmware; no fictional endpoint.
- Implement the smallest adapter in `integrations/iot/connector/**`; application writer owns receiving route/UI and server-authorised station/batch binding. Use a local authenticated operator session or a separately scoped accepted connector mechanism, never public hardcoded credentials/deviceId trust. Document session acquisition without logging cookies.
- Reconcile lifecycle first: existing ingestion expects a current pending unweighted batch. Provide an explicit unmeasured capture state or another documented valid transaction; do not send events into already weighted batches and then bypass the guard.
- Display Manual / Browser demo / Imported simulator event / Live simulator transport / Physical device only when supported by evidence. Keep received, saved, failed and disconnected distinct; human verification is separate.
- Prove same-event replay, changed-payload conflict, invalid units/tare, wrong-site denial, retry after disconnect, locked/verified-record rejection and no extra landing on retry. UI must reflect a persisted reading after reload.
- Physical device model, connection, calibration and permissions remain confirmation items. Do not choose a fictitious Bluetooth/drone SDK or rewrite the app in Rust.

## Aerial evidence and AI slice

Target: original exported drone/field image → private intake/preview → saved/retrieved original and provenance → optional versioned waste suggestion → human review → prepared referral download. Live drone flight/control/streaming is outside this slice.

Reuse `src/features/environment/environmental-workspace.tsx`, current surveys/photo/review/referral routes and the versioned ML adapter. Confirm actual model input/output before connecting it; no fabricated detections or confidence values. Demonstrate ground/aerial evaluation separately. Missing model, timeout or no_match must not block evidence storage or human review. Species assistance attaches to the selected batch and remains an optional suggestion; no new training/species promise without model-owner evidence.

Preserve camera versus observation positions, unknown/estimated/confirmed states, capture versus upload time and original-image identity. No public exact fishing locations. Missing image/GPS/ML must produce useful recoverable states. Include one original drone export when available; a synthetic upload proves software only.

## Operational output slice

Reuse existing officer/record fields before adding schema. Disclose recorder, actual collector/weigher if recorded, checker and times with unknowns preserved. Nonfinancial weighing slip: record ID, site, participant reference, trip/capture context, species/weights/units/source, verification state, attribution and correction lineage. Label it as a prototype record, not an official financial receipt.

Bounded date/site summary: landing/batch counts, verified/pending separation, weights by species/source, missing-data coverage and CSV/print export. Price/kg must disclose source/date/currency/coverage if used. Do not infer market price, collect levies or expose private fisher sales to staff to fill an aggregate. Keep price absent where authority/data is missing. Quarterly is a date range, not a new accounting module.

## Execution and finish line

Order: ALIGN-BMU → ALIGN-ML; then ALIGN-CONNECT and ALIGN-ENV use the prepared live interfaces under one app writer. ALIGN-FISHER → ALIGN-OUTPUTS → ALIGN-ACCEPT completes software delivery. ALIGN-DEVICE records physical/phone outcomes separately. ENV depends on ML, not hardware availability; see ledger dependencies. Each slice includes its own UI, relevant API work and evidence. Do not postpone all integration until the final review. Project-owner inputs can be prepared in disjoint owned paths after explicit assignment; shared files stay single-writer.

For each implementation slice run targeted format, lint, static and relevant unit checks; contract/fuzz for changed boundaries and parsers. At integration run current build, route/persistence tests and role-specific browser journeys. Follow docs/testing/testing-contract.md. Record exact revision plus dirty diff, commands, failures/skips, database/fixture provenance, screenshots and remaining gaps. No extra mirrored implementation tests just to raise counts.

Acceptance is two gates: visual comparison to the named references AND authenticated saved/reloaded user journeys. Verify wrong-role access, private fisher finances, self-check denial, corrections, duplicate retry, missing GPS, missing image and ML failure. Triage existing map/GPS/draft failures; preserve behaviour and disclose unresolved failures instead of claiming the full suite green. Production, physical equipment and field outcomes stay separate.

A task ends with a concrete working delta and evidence, or a specific blocker with owner and next action. Do not return another broad audit when implementation is authorised. Do not mark the product aligned while screen differences or connector gaps remain. Do not push or deploy under this documentation-only request.
