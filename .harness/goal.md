# Pinned goal

Status: pinned
Updated: 5 November 2026

Deliver a bounded Mvuvi Net hackathon prototype by Monday 9 November; reserve Tuesday 10 November for actual device/connectivity tests. Preserve existing private reporting, reviews, catch records and AI demonstrations while adding:

- BMU-assisted landings with reusable trip/effort context, batch weights, attributable human verification, nonfinancial weighing slips and reviewable period summaries.
- Manual and explicitly simulated measurement ingestion with stable IDs and server authorisation.
- Pollution observations, optional AI context, human review and referral preparation/manual external acknowledgement.
- Imported aerial evidence with separate camera and observed-object positions.

## Success gates

- [ ] Actual baseline build/check results recorded, including failures/skips and storage/network limits.
- [ ] Landings and trip context save/reload; weights, late-entry provenance, verification/history and permissions pass.
- [ ] Weighing slip is nonfinancial; period summaries disclose source/price coverage and export does not imply external submission.
- [ ] Synthetic device messages exercise the agreed contract; no physical scale claim.
- [ ] Reports can reach human review despite AI timeout/no_match; referral package persists and exports.
- [ ] Prepared, manually reported sent, acknowledged, action reported and resolution evidence remain distinct.
- [ ] Aerial evidence/provenance survives retrieval; no automatic aerial validation or public exact positions.
- [ ] Both flows run from documented startup; repeatable synthetic demo and fallback exist.
- [ ] Tuesday actual outcomes are pass/fail/not tested, separate from Monday software evidence.

## Exclusions

No new training requirement, fish counting/juvenile certification, autonomous oil diagnosis, live drone control/streaming, government registry mirroring, public fishing positions, automatic agency dispatch, payments/rewards, full FM accounting/banking/levies or patrol case management, automatic CPUE/stock assessments, full PostGIS upgrade or collection/facility recovery module.

## Ownership and authority

Application: one frontend/backend developer. Project owner: AI/ML, GIS meaning and IoT/device design. Agent roles assist these owners under bounded handoffs; they do not invent additional humans. Existing auth remains; platform access is not BMU membership or licensing.
Manual demo setup is allowed only in an explicitly designated test environment. This harness authorises code/specification work within current scope, not production migration, real role grants, external messaging, purchases, flights, push or deployment.

## Manual aligned requirements

Read docs/handoffs/next-phase/09-bmu-manual-alignment.md. Preserve known/unknown trip and price values, measured versus late-reported provenance, scoped collection/check/report responsibilities and separate financial domains. Support BMU officers; do not replace authority, certify legal compliance or assume FIMS integration. Source examples are not local rates/baselines.

## Next action

Claim MVUVI-NEXT-BASELINE-01, reproduce the current application, and confirm a named disposable DB plus the phone-access/storage topology. Then complete MVUVI-NEXT-CONTRACTS-01 before new feature implementation.
