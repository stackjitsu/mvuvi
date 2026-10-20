# 05: Deliver the bilingual installable PWA in the hosted sandbox

**What to build:** Reporters can use the complete mock-backed reporting flow in English or Kiswahili from an installable PWA, and the team can reproduce the app locally and verify it on target browsers/devices.

**Blocked by:** 03 — Save offline drafts and submit after reconnecting; 04 — Process classification asynchronously with mock ML results.

**Status:** blocked

- [x] The app has a manifest and assets required for installation where the browser supports PWA installation; actual device installation remains unverified.
- [ ] Reporter-facing reporting and account flows are available in English and Kiswahili.
- [ ] Local setup is documented and reproducible, including local email testing.
- [ ] A hosted HTTPS sandbox is available with real email verification and password-reset delivery.
- [ ] Core flows are checked on Android Chrome, iPhone Safari, and desktop Chrome.
- [ ] Device checks cover installation where supported, camera/photo selection, location permission, offline draft persistence, reconnect submission, and language selection.
- [x] Mock-backed results are visibly distinguished from live ML integration.
- [x] Application acceptance against mocks is recorded independently from live ML acceptance.

The selectable English/Kiswahili UI and local setup instructions are implemented, but this ticket remains blocked: verification and password-reset email content is still English-only; a clean local setup reproduction has not been recorded; hosting/database/private-photo-storage/real-email providers and deployment are undecided; and target-device access plus GPS/map location scope remain open. No provider was selected or deployed.
