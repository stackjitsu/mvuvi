# Review and field handoff

Tasks MVUVI-NEXT-RELEASE-01 and MVUVI-NEXT-FIELD-01.
Reviewer is read-only for product source; report findings with severity and reproducible evidence to the owning worker. Do not silently fix another owner's files. Claim a task/evidence path.
Review actual changed diff, privacy boundaries, additive migration, actor scopes, idempotency and expected revisions. Verify no_match/failure cannot block human pollution review, exports cannot send, manual external events remain attributed claims, and simulations remain synthetic.
Monday acceptance: current build plus required configured checks and scoped browser/PostgreSQL tests, with exact target and skips. Rehearse startup and prepare fallback recording. Do not infer physical/live/hosted pass from mocks.
Tuesday: record device/browser/build, network route, service versions, measurement source, original drone image, capture/upload times and evidence. Test phone->app->DB, app/worker->ML, drone export->reviewed observation, and scale only if available. Verify actual network loss/retry and account isolation. Pass/fail/not tested, never a prefilled success.
No new flights or field contacts are authorised by this handoff. Existing user intent for field testing does not identify a safe site/operator or authorise specific operations.

## Updated acceptance focus

Read 08-work-packages.md. Verify the fisher can use the shared station without a personal phone or environmental reporting duty. Verify partner/operator permissions are site-scoped and cannot reveal private catches/income. Check species suggestion-to-batch attribution and manual correction, original drone evidence retrieval, camera/object positions and AI-failure review.

Standalone Wokwi compilation and tare/capture/replay were completed under NEXT-WOKWI; backend delivery and physical tests remain separate. Earlier draft-only wording in this file is historical.
