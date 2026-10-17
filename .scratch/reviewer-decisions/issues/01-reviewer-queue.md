# 01: Provide an authorized private reviewer queue

**What to build:** An administrator can provision reviewer access, and an authorized reviewer can inspect a private queue of submitted reports, including reports whose ML classification is uncertain or unavailable.

**Blocked by:** `waste-photo-reporting/05` — Deliver the bilingual installable PWA in the hosted sandbox.

**Status:** ready-for-agent

- [ ] Public signup creates reporter accounts only; reviewer privileges require administrative provisioning.
- [ ] An authorized reviewer can access a protected review queue and open a report for inspection.
- [ ] Reviewer views include submitted photo, location, observation time, optional description, and classification attempts/results as distinct information.
- [ ] Reviewers can inspect reports even when classification failed or is uncertain.
- [ ] Reporters cannot access reviewer queue operations or other reporters' reports.
- [ ] Reporters and authorized reviewers retain their respective permitted access to a report; exact locations and photos remain private.
- [ ] Automated checks cover role provisioning, permitted access, and forbidden role/ownership combinations.
