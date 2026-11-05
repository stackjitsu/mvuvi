# Application owner handoff

Tasks: NEXT-BASELINE, NEXT-CONTRACTS, NEXT-LANDINGS, NEXT-REFERRALS, NEXT-INTEGRATE (full IDs in ledger).
One accountable frontend/backend writer. Reuse current auth/reviews/validation and data; inspect installed Next docs before code changes per AGENTS.
Own Next.js UI/API, Prisma/migrations, app tests, storage/auth/network topology and map rendering. Project owner supplies ML/GIS/device contracts, not direct database writes.
First reproduce startup, commands and failures without printing .env; name disposable DB before migration tests. Resolve phone storage access: loopback photo-storage exception is not a hosted/phone solution.
Implement additive landing + batch + measurement + verification/history with minimum role scope. Build referral preparation and attributed manual external-event records; no agency dispatch. Do not build recovery/payment workflows.
Consume simulator events through agreed ingress; verify session/device trust; keep synthetic provenance. Accept GIS fixtures without changing issue-grid privacy thresholds.
Evidence: changed paths, exact checks/targets, saved/reloaded flows, denied cross-scope actions, migration behaviour, retry/revision conflicts, screenshots EN/SW, known limits. No partial UI masquerading as persisted workflow.

## Concrete changes and joins

Read 08-work-packages.md for acceptance and boundaries. Define site/capability assignments, landing station context, additive landing/batch/measurement history and weighing slip. Add partner/operator survey intake and source-linked review/referral; partner scope must not expose private catch/income. Preserve voluntary existing reporting.

Own both connection receivers: authenticated measurement ingress/binding/confirmation, and original-image upload/private media/provenance persistence. GIS supplies coordinates; IoT supplies transport; ML supplies suggestions. Species result attachment to the selected batch is app-owned and covered by NEXT-INTEGRATE with coordinated ML interfaces. Failures must preserve manual species entry and human review.

Implementation order: baseline -> contracts -> landings -> referrals -> integration. Include supported phone/device topology and private storage before claiming field readiness. No direct device-to-database or browser-to-privileged-ML path.

## BMU procedures to implement

Apply 09-bmu-manual-alignment.md. NEXT-LANDINGS includes compact reusable vessel/trip/effort context, per-type weights and optional sourced price/kg, occurred versus recorded times and measured versus reported-later provenance. Attribute collection/weighing/checking; enforce agreed capabilities and separation. Output a weighing slip that cannot imply payment.

Provide period totals by fish type, completeness/price coverage and a reviewable quarterly summary/export for authorised reporting capabilities. Distinguish prepared/reviewed/exported from external submission. Support unknown fields without fake zero values; no automatic CPUE, official-form compatibility claim or financial ledger. Keep existing CatchRecord semantics and private records.
