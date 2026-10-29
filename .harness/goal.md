# Pinned Goal

Status: pinned

## Goal

Deliver the Mvuvi waste-reporting MVP through AI-assisted, specification-driven frontend and backend development. Slice 1 provides authenticated community reporters a mobile-first installable PWA to save account-bound drafts offline, submit private waste observations, and receive asynchronous AI classification suggestions from a separately owned ML service. Slice 2 adds human classification and auditable report verification.

## Success criteria

- [ ] Slice 1 passes its user-visible and integration acceptance criteria in the hosted HTTPS sandbox.
- [ ] Slice 2 provides reviewer-controlled classification and verified/rejected decisions with reasons and history.
- [ ] AI suggestions, classification-processing status, and human verification remain distinguishable in data and UI.
- [ ] Reporter records and exact locations remain private to the reporter and authorized reviewers.
- [ ] Local setup is reproducible and applicable validation evidence is recorded.
- [ ] Reporter flows support English and Kiswahili and are checked on the agreed mobile and desktop browsers.

## Constraints and exclusions

- The Mvuvi team owns the PWA, application backend, durable classification jobs, and ML adapter.
- A separate team owns ML datasets, training, evaluation, model versions, and inference service.
- Live ML integration acceptance is separate from application acceptance against mocks.
- The first two slices do not include weather dashboards, sales tracking, rewards, public hotspot maps, species identification, or institutional response workflows.

## Next decision

Complete the user-authorized best-fit reviewer reconciliation under MVUVI-REVIEW-RECONCILE-01, preserving upstream field inputs/auth fixes and local rewards work. Then obtain explicit approval for a named disposable PostgreSQL target and migration/test operations before real reviewer persistence acceptance. No real role provisioning, commit/push or deployment is currently authorized.
