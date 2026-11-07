> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

> Current integration amendment (6 November): read `docs/handoffs/next-phase/11-interactive-integrations.md` together with `10-delivery-reset.md`. Target real species/waste inference inside operational records and confirmed hardware interaction; simulation is a labelled fallback/test aid. Unknown hardware blocks only its physical acceptance.

> Dispatch update (6 November): read `10-delivery-reset.md` in this directory first. Its ALIGN queue, visual references and scoped local authority supersede conflicting sequencing/blanket holds below. This file supplies domain detail, not a competing plan.

# BMU manual alignment for implementation

Accepted design direction from the user on 5 November 2026 after review of the supplied KeFS training manuals. Read with 08-work-packages.md. This adds precision to the two accepted workflows; it does not commission a full financial or enforcement system.

## Source basis and limits

Sources are the supplied Beach Management Unit Financial Management Trainer's Manual and Fisheries Co-Management Trainer's Manual. Both covers identify 2024; filenames include 20-25, PDF metadata is May 2025, and some headings/dates and cross-references are inconsistent. Treat these as training guidance. Verify current instruments, local bylaws, actual forms and officer delegations before claiming legal or operational compliance. Do not implement penalties, fee rates or authority from copied training text.

| Design basis                                                                                     | Manual location                                                    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Ecosystem approach includes pollution reduction, waste minimisation, habitat and human wellbeing | Co-management PDF page 22, printed page 12                         |
| Weighing and recording roles; daily landing and effort context                                   | Co-management PDF pages 38 and 39, printed pages 28 and 29         |
| Vessel, crew, gear, fishing grounds/duration, weights by fish type, price and late arrivals      | Co-management section 6.3, PDF page 77, printed page 67            |
| Secretary analysis and chairperson reporting; performance indicators                             | Co-management PDF page 78, printed page 68                         |
| Storage, integrity, FIMS and retrieval                                                           | Co-management PDF pages 41, 42 and 79, printed pages 31, 32 and 69 |
| Financial roles and scrutiny                                                                     | Financial Management PDF pages 16 and 17, printed pages 6 and 7    |
| Payment receipt FM 02 and income register FM 04                                                  | Financial Management PDF pages 33 and 37, printed pages 23 and 27  |
| Income/expenditure report FM 09 and document-backed review                                       | Financial Management PDF pages 59 and 60, printed pages 49 and 50  |
| Approved revenue sources, serialised receipting and banking procedure                            | Financial Management PDF page 87, printed page 77                  |

Original PDFs remain outside the repository. This mapping is sufficient for handoff navigation; it is not an independent source authentication or latest-law check. Training figures, sample names and fee examples are not field baselines or agreed rates.

## Required terminology and financial boundaries

The current landing output is a **landing slip** or **weighing slip**. It records catch and measurements and is not proof of payment, sale, licensing or sustainable catch. Earlier completed task evidence using receipt remains historical; current implementation must use weighing slip.

Financial receipt means a separate record of money actually received by an authorised party. No FM 02 receipt, payment confirmation, levy, deduction or bank reconciliation is implemented in this phase. Keep fisher catch/sale information, BMU funds and Mvuvi service revenue separate. Estimated catch value is not sale proceeds, BMU revenue or company profit. A missing price is unknown, never zero.

## Landing context and data provenance

NEXT-CONTRACTS must freeze a compact landing/trip context, with agreed field names and units, for:

- Assigned site, participant and landing/trip identity.
- Vessel reference, type, length with unit, registration and ownership where available. Registration reference is evidence, not a platform approval.
- Crew size, fishing-ground reference or appropriately restricted description, gear type/number and fishing duration with unit.
- Species-separated batches, total and per-type weights, measurement basis/source and optional recorded price per kilogram with currency, price source and observation time.
- Occurrence time, recording time, collector, weigher, checker and delegated authority as applicable. These are responsibilities/capabilities, not invented staff or automatic grants.
- Measured, manually entered and reported-later information with separate source/check status. Late records must not be shown as live device captures.

Capture vessel/trip details once and reuse them across batches; do not repeat the full form for every sensor sample. Required/optional fields and missing-value reasons must be accepted with the app owner. Unknown values are preserved and visible in completeness summaries. Any field omitted for the prototype is explicitly documented, not silently treated as collected.

The training notes describe two clerks for weighing and recording. Model the responsibilities separately and retain their attribution. A single-operator synthetic demo may exercise both responsibilities only under an explicit test capability; do not imply that this validates staffing, overrides local procedure or permits self-approval in an actual deployment. Freeze any checker separation rule before coding and test it.

## Operational reporting and governance

The app supports officers' work. Data collectors enter records; permitted checkers review them; the secretary's reporting capability prepares summaries; chairperson/designated reporting capability records authorised release or external submission. Final capability names and assignments are implementation decisions, not legal appointments. Treasurer/finance controls are distinct and remain future implementation scope.

Support date/period-filtered totals by fish type and record completeness, plus a reviewable quarterly summary/export. If price coverage is sufficient, a clearly labelled estimated value may be derived from recorded weights and prices. Disclose missing price/effort data, excluded records, source states and period. Do not call estimated value actual sales or infer stock status. No automatic CPUE score until comparable effort definitions, units, coverage and validation have been agreed in a separately bounded task.

Prepared export, internally reviewed report and externally submitted report are distinct. Record who prepared/checked/released it and when; record an external handoff only if actually performed. No direct FIMS API, automatic government dispatch or certified official form compatibility is implied. Validate exact form mapping with the participating BMU before claiming compatibility.

Agree purpose, access, correction, custody, retention, backup, export and partner disclosure. Existing private records stay private. Environmental partners do not receive individual catch/income merely through site membership. BMU record-inspection/reporting arrangements need a deliberate disclosure design; they do not justify making precise data public. Capture through Mvuvi does not grant unrestricted platform ownership or permission to sell raw personal data.

## Agent changes and acceptance

- **Application owner:** implement compact trip context and sources, distinct capabilities, additive weighing slips and period reporting/export; preserve source records and existing auth. Test unknown fields, late reporting, actor scope, correction history and denied access.
- **IoT owner:** continue transmitting measurements only. Link to app-authorised batch context; do not infer vessel, effort, fish type, prices, licences or financial transactions from the sensor.
- **ML owner:** species suggestions need human confirmation; size/age/compliance and mixed-catch conclusions are excluded. Preserve model version and human correction. No new taxonomy/training obligation arises from the manuals.
- **GIS owner:** distinguish restricted fishing-ground context from drone-camera and waste-object locations. No disclosure of exact grounds to environmental partners by default, public points or causal overlays.
- **Orchestrator:** freeze the capability/field/export choices with both owners under NEXT-CONTRACTS. Keep actual-local-form/delegation questions visible. No extra accounting or patrol task is silently added.
- **Reviewer:** confirm a weighing slip makes no payment claim; estimated value is not revenue; late entries are not device captures; missing price remains unknown; prepared exports are not submitted; new scopes cannot expose existing private records. A synthetic demo is not field/legal acceptance.

## Scope and next dispatch

Keep: assisted landing to verified weighing slip and summary; operator/partner image to reviewed pollution observation and referral preparation. Add the manual-aligned context and reporting requirements inside those existing tasks.

Defer: full FM 01 to FM 09 accounting, custody/banking, automatic levies or deductions, financial audit, patrol/enforcement case management, legal compliance certification, live registry synchronisation and new stock assessments. A future finance task requires actual local approval/rate/form evidence and its own accepted contract.

The local software prototype now exercises manual BMU landing entry, separate-checker verification, environmental human review, and prepared-only referral export. It does not satisfy all landing, weighing-slip, correction, reporting, or finance criteria above. Next product step is to freeze the remaining interfaces and responsibilities in MVUVI-NEXT-CONTRACTS-01, then continue the single-writer landing/referral work. The named disposable database supports local persistence tests only; phone/hosted storage, current local procedures, officer delegations and legal/field acceptance remain open. Actual scale model/protocol still blocks physical-device acceptance, not manual-entry testing.
