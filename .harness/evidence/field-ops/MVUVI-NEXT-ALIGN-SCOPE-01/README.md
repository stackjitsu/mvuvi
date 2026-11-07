# Operated-service local checkpoint — 7 November 2026

Scope: brief 12. This is local implementation evidence, not visual, hosted, production, physical-device, official or field acceptance. Existing dirty work remains unpushed.

## Implemented

- Retired public self-report, personal catch/observation creation, report correction, profile and finance self-edit mutations at the route boundary (410), preserving historical reads and existing records. Registration messaging and legacy simulation navigation were removed; old demo/sandbox surfaces redirect. Fisher profile and finances are informational; assisted-finance updates remain unavailable.
- Generic owner-linked assistance requests contain no finance values or proposed changes. A distinct `assistance_coordinator` capability is required to read the site queue. Requests do not send messages or alter landings. Only the disposable local BMU operator was assigned this capability.
- Added compact Open-Meteo/ECMWF weather and wave context with partial/error/stale states, source, EAT time and a visible unavailable-tides state. No tide source is approved. Production/commercial provider terms remain unresolved.
- Added optional live waste inference against the saved survey original, hash-checked and persisted separately from human review. Added live species suggestions and attributable human selections on a pending batch; images are transient and selections do not alter verified species or bypass a checker. Mock mode cannot silently pass as live.
- Added nonfinancial JSON weighing records and site-scoped, bounded EAT date-range CSV summaries. They exclude finance/price columns and do not dispatch information. Official form/authority, final reporting semantics and owner acceptance remain open.

## Local results

- Trusted local waste and species artifacts loaded on CPU, with offline cached BioCLIP. Real sample inference returned waste model `mvuvi-v3-waste-ft` version `2026-10-19+18dd7cfb85bb` and species model `mvuvi-fish-species-demo` version `61bba26ae174da077d49b9f9536bf87e765ceee5650b3915f53a56a041fdb76d`. Inputs were existing training/validation samples, not held-out or aerial performance evidence.
- On isolated loopback application port 3002 and authenticated ML port 18080, against only the named disposable database `mvuvi-next-disposable` (`127.0.0.1:55432/mvuvi_next_test`): manual synthetic landing saved; species inference and human selection persisted and reloaded for a separate checker; checker verified; later selection was rejected 409. Saved generic assistance request replayed idempotently; coordinator read it, ordinary checker received 403. Fisher downloaded nonfinancial JSON; environmental operator was denied 404. Station CSV returned 200; environmental operator was denied 403. Real waste inference on the newer stored local survey persisted and reloaded. Local synthetic test landing `fd38fe98-4b1b-415a-8fe0-fcf5570ab575`, batch `af4b6118-bc30-4e11-a83a-e20a0a998865`, and survey `bc2fae07-e61b-4f0a-86ad-b6c5007fd21d`.
- Three additive migrations applied only to that disposable database; migration status was up to date. No production-linked target used. Initially concurrent synthetic logins hit 429; sequential retry succeeded. `test-results/operated-integration-smoke.mjs` is local ignored rehearsal code, not committed evidence.
- Final local checks: lint, static/Prisma validation, 400 unit tests passed and one skipped, 29 contract tests, production build and `git diff --check`. The reviewer-navigation cleanup is included. A loopback-only review app is running at `127.0.0.1:3002`, with an authenticated ML service at loopback port 18080 and the disposable database. The production-mode preview disables synthetic weights; manual input remains available.

## Open

- User screen/journey review and populated EN/SW desktop/phone screenshots not completed; no Playwright run in this slice.
- Physical scale, live Wokwi transport, actual drone export, phone-reachable HTTPS/private durable storage, external referral dispatch and verified tides remain untested/unavailable. Existing older local survey image remains unavailable from current private root.
- Species selection is stored as context and does not yet replace the landing's species name. Financial transcription/confirmation, coordinator request completion, and both-owner contract decisions remain open. CSV/slip are prototype exports, not official statements. The public `/demo` is fictional and not evidence of a saved record.
