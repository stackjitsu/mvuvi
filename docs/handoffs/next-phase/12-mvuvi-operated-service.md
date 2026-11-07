> Current pilot alignment (7 November): read `docs/handoffs/next-phase/13-coastal-site-pilot.md`, `docs/next-phase/Mvuvi-Net-Concept-Note-2026-11-07.md` and `docs/next-phase/Mvuvi-Net-Judges-Facts-and-Defence-2026-11-07.md`. Fisheries stays core; one waste-point handoff is bounded. Species/weight IoT is reported available by the project owner: link actual evidence rather than rebuild or assume physical acceptance. Waste Wokwi is deferred and is not a current release dependency. Earlier requirements apply only where compatible.

# Mvuvi-operated coastal service — 7 November 2026

Latest product authority: the user requested retirement of incentives and self-reporting, Mvuvi-led technical work, useful tides/weather in dashboards, an aligned demo, and approved shadcn/ui, Three.js and Motion. This document supersedes conflicting product/navigation/actor instructions in briefs 10 and 11, old prompts and mockups. Those briefs still govern visual quality and real integration evidence where compatible. This is a documentation handoff; product removal and connections are not completed by writing it.

## Vision and responsibility

Mvuvi provides an assisted coastal service: capture and check fisheries records, help fishers understand their records and financial information, document coastal waste for reviewed referral, and present sourced coastal conditions. Mvuvi handles devices, media, models, technical metadata and support. BMU and partner collaboration remains site-scoped; Mvuvi employment does not confer BMU or government authority.

Fishers receive information and assisted service. No phone, waste report, model operation, incentive scheme or technical form is required from a fisher. Capture is performed by an assigned Mvuvi operator with the fisher/BMU. Separate authorised checking remains mandatory for checked landings. Environmental operators and reviewers perform their assigned work. A user account does not prove membership, licence or KeFS verification.

## Final surface map

| Surface                  | Job                                                                                                                                  | Explicit changes                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public entry/sign-in     | Explain the service and enter an allowed workspace                                                                                   | Remove community self-report CTA and reward invitations. Keep assigned routing; no self-selected staff role.                                             |
| Fisher /fisher           | Read own linked landings, check/financial status, useful coastal brief and slip; request assistance/correction                       | Replace technical/profile/catch-entry forms and personal logs with readable information. Requests go to Mvuvi and do not directly edit a checked record. |
| BMU /bmu                 | Mvuvi-assisted participant/trip/batch capture, real device/model assistance, separate checking, corrections and nonfinancial outputs | Staff assignment and BMU delegation remain explicit; station access alone does not grant private-finance access.                                         |
| Environment /environment | Mvuvi-led original-image capture/import, real waste suggestion, human review, prepared referral                                      | Technical intake is staff-owned. No public environmental self-report requirement.                                                                        |
| /demo                    | Guided preview of the current service and its real limitations                                                                       | Only landing capture/check, fisher view, coastal information, evidence review/referral and honest connection states.                                     |

Keep compatibility routing for /dashboard. A user with multiple legitimate assignments gets a chooser. Remove public self-service signup messaging if onboarding is now assisted; retain operator-managed account/link recovery through an authorised flow, without public role escalation. Never require a fisherman account before an assisted landing can be recorded.

## Retire and preserve

Remove incentives, points, rewards balances/redemption, USSD/carrier fantasies, decorative water-sensor dashboards, simulated agency response, satellite/GEE claims and unrelated sandboxes from current navigation, public pitch and /demo. Do not leave them under a broad More services menu.

Retire user-facing community self-report creation and independent personal catch creation/editing. Existing /reports/new and /catches entry points should lead to a clear service/assistance destination appropriate to identity; navigation hiding alone is insufficient. Scope retirement at the mutation/API boundary so old links or requests cannot create new self-reported records. Preserve authorised read/history access and recovery/export where needed; retain existing media privacy and historical reviewer records. Never delete existing records or blanket-remove all report infrastructure: private media, worker and review primitives may still serve staff-led evidence. Document route/consumer compatibility before changing APIs.

Historical points and reports remain historical records, not current reward promises or newly verified official data. No destructive DB migration, deletion or new external messaging is authorised by retirement.

## Fisher financial information and corrections

Fisher view becomes informational with assisted updates. A fisher supplies real sale/cost facts to Mvuvi where they choose to; a narrowly authorised operator records them on their behalf. Preserve provider/source, recording actor/time, fisher confirmation and unknown/incomplete coverage. Staff transcription is not independent payment verification. No bank/mobile-money integration is implied.

Add/agree a dedicated private-finance assistance capability and owner-scoped record authorisation before staff finance mutations. Do not grant every landing attendant, checker or environmental operator income visibility. If this capability is not yet implemented, keep financial data readable to its owner and mark assisted updates unavailable; never silently widen access. Include assisted confirmation/correction procedure in the handoff. Requests are internal saved tasks only unless actual contact dispatch is separately implemented and authorised.

Profile/licence/reference corrections are likewise assisted and attributable, not registry verification. A correction request does not alter source evidence or a verified weight; normal correction/checking lineage applies.

## Coastal information: useful, sourced and bounded

Place a compact Coastal conditions panel on the fisher dashboard and relevant station views, with area/station, forecast valid time in Africa/Nairobi, provider, fetched/updated time and availability/staleness. Show only supported weather, wind and wave variables with units and clear labels. Keep detailed forecasts in a focused view so dashboards remain task-oriented.

Reuse docs/contracts/coastal-brief-v1.md and current server adapter first. Existing prototype covers weather and waves; it does not establish tide predictions. Wave height is not tide height. Existing exact-reporter/reviewer endpoint guards must be deliberately adapted for assigned station users without granting report/photo access.

Tides are a required integration target: identify an appropriate Kenyan coastal station/source, coverage, prediction datum/units, timezone, issuance and usage permission. Select one verified source and record its agreement in the coastal contract before implementation. No invented tide heights, lunar heuristics or substitution of waves. Until verified, display Tides unavailable with a useful official-source link when known; leave integration task open. A manually entered official tide table may be supported only if its source/date/station and transcription are reviewable and accurately labelled.

Handle partial availability, stale cache, offline state and retry. Do not show stale values as current or infer safe-to-sail recommendations, fish locations, stock status, pollution or guaranteed catch. Forecast context complements official bulletins. Existing Open-Meteo approval is for the non-commercial prototype, not a production commercial licence or KMD partnership; preserve attribution and reassess use for the real deployment. Do not transmit private fishing-ground coordinates to forecast providers; existing coarse-area approach remains.

## Approved UI tooling and preview

User approves shadcn/ui, Three.js and Motion for implementation. This is permission to use suitable packages/components, not a command to install duplicates or replace the current stack. Inspect actual dependencies first and follow applicable installed Next.js guidance and UI UX Pro Max; apply Ponytail to keep the change focused.

- shadcn/ui: accessible drawer/dialog, tabs, tables, form controls, dropdowns, badges and progressive disclosure, consistently themed to the coastal design. Preserve accessibility when customising; do not overwrite existing components blindly.
- Motion: restrained transitions for step changes, disclosures, saved/error feedback and workspace navigation. Respect reduced-motion preferences; preserve keyboard focus, input state and predictable scrolling. No entrance animation on every row or animation delaying capture/review.
- Three.js: one optional, lazily loaded coastline visual on public/demo preview if it improves explanation. Label it illustrative; provide static/reduced-motion fallback. No 3D background on capture/checking screens, hidden GIS claims, invented sensor feeds or blocking WebGL dependency.

The product's polish comes from composition, typography, task clarity and feedback, supported by these tools. Reuse the V3 visual references but remove their Community reporting, personal editing and out-of-scope navigation elements. Mockup README/product authority overrides generated image text. Produce corrected application screenshots before closing work; new image generation is not an implementation substitute.

## Demo script and acceptance

The aligned preview follows one story: Mvuvi attendant identifies participant → measures/captures species with honest source/model states → separate checker → fisher reads linked record/private information and coastal conditions. Then Mvuvi operator imports original evidence → real waste suggestion where available → human review → prepared-not-sent referral. Guided demo data is isolated from real users and visibly labelled; real connectivity claims require actual calls and saved records. A demo route must not expose private staff records or side-step role grants.

Required interactions: real available model/device inputs; clear failures/manual staff fallback; saved/reloaded linkage; scoped assistance/correction request; current/partial/stale coastal context; original-image retrieval; referral download. No reward/USSD/agency/satellite controls. Source versions, record evidence and unsupported integrations stay explicit.

Acceptance includes populated full-shell EN/SW phone/desktop comparisons; tests of retired mutation routes and preserved history; role/finance isolation; recorder/checker separation; device/model failures and retries; forecast source/time/stale/unknown tide states; and reduced-motion/WebGL fallback. Complete concrete implementation slices with evidence, not another scope audit.

## Execution

Orchestrator first reconciles active claims at the next handoff; do not race an existing writer. ALIGN-SCOPE retires obsolete routes/surfaces and defines assisted access. Existing BMU/ML/CONNECT/ENV/FISHER tasks adopt these actors immediately. ALIGN-COAST delivers supported weather/waves and verified tides or explicitly open tide acceptance. OUTPUTS and ACCEPT use the new workflow. Physical tests remain separate. All app mutations remain under one writer; project owner supplies actual models, hardware and GIS inputs.

No additional product features are required to make the story coherent. Success is a useful assisted service, linked evidence, clear responsibilities, useful coastal information and demonstrated connections. Institutional setup/subscription/support remains a business hypothesis; rewards, take-rates, savings and impact figures are not invented to complete a pitch.
