# MVUVI-NEXT-UX-IMPLEMENT-01 — local evidence

Date: 6 November 2026. Local-only implementation and rehearsal; not production, contract, device, or field acceptance.

## Delivered

- Added capability-aware operations navigation, secondary navigation, and a focused fisher home in English and Kiswahili.
- Kept fisher-linked BMU landings and the fisher's own sale/cost entries together while keeping staff tools and environmental duties separate.
- Clarified BMU capture/review states, gross/tare/net, separate checker responsibilities, synthetic simulator provenance, and nonfinancial station boundaries.
- Improved environmental image intake and review, metadata visibility, review history, and the explicit **Prepared—not sent** referral state.
- Added retrievable checking/correction history with measurement-source provenance. A correction is a manual entry, not a new physical-scale reading; its previous checked version remains active until a separate checker approves.

## V2 screen comparison and six-screen reference set

A local visual comparison was made against `fisheries-workflow-v2.png`, `regional-operations-v2.png`, and `waste-drone-workflow-v2.png`. The comparison is for review, not a request to reproduce every concept panel:

- **Fisheries:** the trip-once, species-batch, separate-checker and source-visible direction is represented. The mockup's combined receipt/value panel is deliberately not reproduced: BMU weighing slips must be nonfinancial, while sale/cost details remain fisher-private. Slip retrieval and period summaries are still outstanding.
- **Regional operations:** assigned-capability workspaces are kept separate. A consolidated regional dashboard, map layers, and reporting/release controls are not implemented; their capabilities and disclosure rules remain unresolved.
- **Waste/drone:** original-image intake, human review, unknown location, and prepared-only referral are represented. Drone capture, collection/reconciliation, and external dispatch are not implemented or implied.

Six locally captured screens for product review (all under ignored `test-results/`; not committed evidence):

1. `test-results/field-ops-fisher/fisher-overview-desktop-v2.png`
2. `test-results/field-ops-fisher/fisher-finances-phone-v2.png`
3. `test-results/field-ops-bmu/capture-desktop-v2.png`
4. `test-results/field-ops-bmu/correction-review-provenance-v3.png`
5. `test-results/field-ops-environment/private-image-retrieval-desktop-v2.png`
6. `test-results/field-ops-environment/prepared-not-sent-phone-v3.png`

Additional correction/history and navigation screenshots are in the same feature directories. Product-owner screen/journey review remains pending; do not push these changes before that review.

## Validation

- `npm run static`: passed.
- `npm run lint`: passed.
- `npm run unit`: 382 passed, 1 skipped.
- `npm run contract`: 29 passed.
- Fresh `npm run build`: passed with the disposable local database URL supplied; this is build evidence only.
- Targeted, manually driven loopback browser rehearsals (not the full Playwright suite):
  - BMU synthetic 26 kg gross / 2 kg tare / 24 kg net save, reload, separate-checker verification, and duplicate event replay (`replay: true`). Attendant self-verification was denied (403).
  - A correction request left the checked synthetic values active; a separate checker approved a 23 kg manual correction. The audit retained the old synthetic source, event ID and payload hash, and the current value/source. A separate correction kept unknown gross/tare as `null` rather than zero.
  - Fisher sale/cost entries saved and survived reload. A BMU staff listing exposed no finance fields, and staff finance mutation returned 404.
  - A newer synthetic environmental image was retrieved by an assigned reviewer (HTTP 200, PNG bytes matched the stored SHA-256 and rendered at 1200×900); the fisher was denied (403).
- The full Playwright suite was not run to completion. Earlier interrupted suite results remain incomplete; do not claim full Playwright success.

## Limits and remaining work

Only the disposable `mvuvi-next-disposable` database on loopback port 55432 was used. No production-linked database, push, deployment, phone-reachable storage, physical scale, drone, USSD, official KeFS verification, or field acceptance was used or implied. Synthetic accounts and records are local test fixtures.

The older `LOCAL-ENV-DEMO-01` image remains unavailable through the current configured private root: its file is under the earlier temporary storage root, while the newer image is under `test-results/field-ops-private`. The preview fallback is visible. This proves a local root mismatch, not durable media topology; do not claim the older image or general image workflow is complete.

Both-owner acceptance of `field-operations-v1` decisions remains pending. We did not extend the schema or capabilities for the remaining weighing-slip retrieval, date/quarter summaries and exports, price/kg provenance, report attribution/release states, or disclosure/retention rules. Reconcile those requirements with the manual-aligned brief and obtain owner decisions before adding those interfaces. Manual training guidance is not official form, delegation, or legal verification.
