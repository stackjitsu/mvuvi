> Current pilot alignment (7 November): read `docs/handoffs/next-phase/13-coastal-site-pilot.md`, `docs/next-phase/Mvuvi-Net-Concept-Note-2026-11-07.md` and `docs/next-phase/Mvuvi-Net-Judges-Facts-and-Defence-2026-11-07.md`. Fisheries stays core; one waste-point handoff is bounded. Species/weight IoT is reported available by the project owner: link actual evidence rather than rebuild or assume physical acceptance. Waste Wokwi is deferred and is not a current release dependency. Earlier requirements apply only where compatible.

> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

> Current integration amendment (6 November): read `docs/handoffs/next-phase/11-interactive-integrations.md` together with `10-delivery-reset.md`. Target real species/waste inference inside operational records and confirmed hardware interaction; simulation is a labelled fallback/test aid. Unknown hardware blocks only its physical acceptance.

# Field operations acceptance

Current phase tests are separate from historical app acceptance.
Evidence record: task, commit/tree or changed-file identity, environment/DB target, command or procedure, time, result, failures/skips, actor/source and artefact path. Never record tokens or personal data.

## Monday software

- Baseline: installed runtime/build, all seven configured checks as applicable; exact failures and missing adapters.
- Landing: create/save/reload, batches, kg/tare/net errors, verification permission, corrected history and retrievable summary. Cross-scope fetch/update denied.
- Measurement: valid simulated event, duplicate/replay, same ID conflict, unassigned batch, bad unit/tare, disconnect/retry; cannot change verified record or impersonate device/source.
- Pollution: durable evidence; ML no_match/timeout does not suppress human review. Suspected oil takes human route.
- Referral: prepared export contains only authorised selected fields; export sends nothing. Manual sent/ack/action events require actor/time; no fabricated automatic acknowledgement/resolution. Replay/revision conflicts handled.
- Survey: original and provenance retrieve privately; camera/object coordinates distinct; unknown metadata preserved; aggregate grid unchanged.
- Regression: existing reports/catch logs/reviewer auth/offline drafts and sign-out boundaries.
- Application flow: EN/SW mobile/desktop, real persistence and separately stubbed service errors. Build/start from instructions.
- Monday freeze: no unexplained critical defect; exact unsupported scopes disclosed.

## Local-only role and workflow preview

For local synthetic BMU and environmental workflows, migrate only the disposable `mvuvi-next-disposable` database and run `npm run field-ops:seed-local` with `DATABASE_URL` explicitly set to `postgresql://mvuvi_test:mvuvi_local_test_only@127.0.0.1:55432/mvuvi_next_test` and `ALLOW_LOCAL_FIELD_OPS_DEMO=1`. The script refuses any other host, port or database. It creates separate attendant, checker, environmental-operator and environmental-reviewer demo accounts and one clearly labelled synthetic site/participant/landing. The script prints local-only passwords. Open `/bmu` for BMU station operations and `/environment` for the waste-evidence workspace. Do not copy these credentials, records, sample image or database URL into a deployed environment. They do not establish official registration or field readiness.

## Tuesday actual devices

Phone/network/app/DB save-reload; intended HTTPS/camera/GPS permissions; ML live service latency/error; actual scale connector if available; original drone image export/import; network loss and recovery; battery/data limits.
A simulator cannot pass physical accuracy. Imported imagery cannot pass flight acceptance. Camera position cannot pass object-location confirmation. Loopback access cannot pass external-phone connectivity. Outcomes are pass/fail/not tested.

## Evidence locations

.harness/evidence/field-ops/{task-id}/ with README.md, check log and non-sensitive fixtures/screenshots. App tests remain tests/** under application ownership. No real target database is selected by this document.

## Revised operator and partner gates

- Landing attendant completes the fisher workflow without requiring the fisher's phone or a waste report.
- Assigned environmental operator can submit imagery and authorised reviewer can review it; unassigned actors are denied. Environmental access alone does not expose private catch/income.
- Species suggestions are attached to the intended batch and can be corrected; unsupported/error inputs permit manual entry.
- Original image bytes/provenance survive retrieval; camera GPS and waste position remain distinct. Human review remains available after inference failure.
- Synthetic measurement delivery is tested against app ingestion separately from standalone Wokwi and physical scale checks. Repeated events cannot duplicate weighing slips or change verified weights.
- Evidence includes target/build, exact checks, real persistence/retrieval and known skips; prototype acceptance never implies field impact.

## BMU manual aligned gates

- Accepted trip context round-trips across batches with explicit units and unknown/not-collected states. Required fields follow the accepted contract; omitted prototype fields are disclosed.
- Occurrence and recording times differ correctly for late entries; reported weights cannot claim live device provenance. Collector/weigher/checker identities and agreed separation rules are tested, including denied actions.
- Generated weighing slip has no payment, fee, sale, licensing or sustainability certification claim. No FM financial receipt is produced.
- Period/quarterly totals match included species batches; filters, verification/source states, missing effort and price coverage are visible. Missing price is not zero; estimated catch value is not realised income.
- Reporting capabilities prepare/review/export without automatic external submission. Exact grounds and private catch/income remain restricted.
- Actual local form/delegation/current-rule confirmation is a field/official-fit gate, not a prefilled pass or a reason to block synthetic software tests. No CPUE, banking or full FM accounting acceptance is claimed.
