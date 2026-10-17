# Waste Photo Reporting: Reporter to AI Suggestion

Status: ready-for-agent

## Problem Statement

Community members need a simple way to report marine/coastal waste observations and later see what happened to their submission. In the Mombasa pilot context, variable connectivity and phone-first use make a connected-only form fragile. The application must accept and preserve a report independently of whether the separate ML service is available. Model output is a suggestion, not proof that a report has been verified.

## Solution

Provide an authenticated, mobile-first installable PWA for reporters. A reporter can create an account, save a report draft on the device, and explicitly submit it when online. Submission stores one photo, confirmed location, observation time, and optional description in the Mvuvi backend, then durably queues classification. The reporter sees the report as submitted while classification is queued or processing, then sees result-ready, needs-review, or a clear failure/retry state. AI outputs are always labelled as suggestions.

Human classification and verified/rejected decisions are delivered by the separate Slice 2 specification.

## User Stories

1. As a community reporter, I want to register with email and password so that I can own and revisit my reports.
2. As a reporter, I want to verify my email so that the account address can be used for access recovery.
3. As a reporter, I want to sign in and reset a forgotten password so that I can regain access to my report history.
4. As a reporter, I want the reporting experience to work in English or Kiswahili so that I can use the language I understand.
5. As a reporter using a phone, I want to install Mvuvi as a PWA so that I can open the reporting experience like an app without a separate native application.
6. As a reporter, I want to capture a photo with my camera or choose one from my device so that I can document a waste observation.
7. As a reporter, I want clear image requirements and validation feedback so that I can correct an unsupported or oversized photo before submission.
8. As a reporter, I want to enter or confirm the observation location so that the report is geographically useful.
9. As a reporter, I want to use device location or correct the location on a map when online so that permission or GPS error does not silently assign a wrong place.
10. As a reporter, I want to record when I observed the waste, separately from when I submitted the report, so that offline delay does not distort the observation time.
11. As a reporter, I want to add an optional description so that I can provide context beyond the photo.
12. As a reporter with weak or no connectivity, I want the app to save my draft and photo on the device so that I do not lose an incomplete report.
13. As a reporter, I want drafts to remain editable until I explicitly submit them so that I can verify the contents and location.
14. As a reporter, I want an explicit indicator distinguishing a saved local draft from a server-submitted report so that I know whether Mvuvi has received it.
15. As a reporter, I want to submit a complete draft after connectivity returns so that the report reaches Mvuvi when the network is available.
16. As a reporter, I want failed validation or upload attempts to preserve the draft so that a temporary issue does not erase my work.
17. As a reporter, I want my report saved before classification begins so that ML unavailability does not prevent reporting.
18. As a reporter, I want to see that my report is submitted while classification continues in the background so that I do not need to keep the submission page open.
19. As a reporter, I want to view my own report history so that I can track the reports I submitted.
20. As a reporter, I want to see classification progress and retry/failure status so that I understand what the AI service has or has not done.
21. As a reporter, I want model predictions and scores clearly marked as AI suggestions so that I do not mistake them for verified findings.
22. As a reporter, I want uncertain results identified as needing review so that the limitations of the automated classification are visible.
23. As a reporter, I want report photos and precise locations private to me and authorized reviewers so that my observations are not publicly exposed by default.
24. As a reporter, I want reports from other accounts hidden from my history and direct access so that account boundaries protect my data.
25. As a reporter, I want unsent offline drafts isolated to my signed-in account so that another account on the same device cannot read them.
26. As a reporter signing out with unsent drafts, I want a warning and a choice to cancel or discard the drafts so that I control their removal from the device.
27. As a reporter, I want a previously submitted report to remain unchanged so that the evidence and classification history remain traceable.
28. As a reporter correcting submitted information, I want to submit a new report linked to the original so that corrections do not rewrite the original evidence.
29. As a backend operator, I want classification jobs to survive worker restarts so that accepted reports are not lost during processing.
30. As a backend operator, I want retries to be idempotent so that reconnects, timeouts, and worker recovery do not create duplicate reports or jobs.
31. As a reporter, I want to use the core reporting flow on Android Chrome, iPhone Safari, and desktop Chrome so that the pilot works on target devices.

## Implementation Decisions

- Product baseline is `Concept Note Final.pdf`; this spec narrows the first delivery to waste reporting and AI suggestions.
- Build a full-stack PWA with Next.js App Router, React, TypeScript, and Tailwind CSS. Next.js Route Handlers are the application API boundary.
- Use PostgreSQL for application records, private S3-compatible object storage for photos, and a durable TypeScript worker for classification jobs. Service providers remain open.
- Reporter accounts use email/password, email verification, and password reset. Use a local email-testing service in development and a real email service in the hosted sandbox. Public registration creates reporter-only accounts; reviewer provisioning is in Slice 2.
- A submitted report contains exactly one JPEG, PNG, or WebP image no larger than 10 MB; a confirmed location; observation time; and optional description. Incomplete reports may remain local drafts.
- A missing GPS permission does not prevent drafting. Confirmed location is required before submission. Device location and online map correction are supported.
- Default observation time to when the draft is created, while allowing reporter correction. Store observation time separately from server submission time. UI uses the user's locale/timezone; API persistence uses an unambiguous timestamp representation.
- Drafts are account-bound and device-local. Submission is explicit. Sign-out warns about unsent drafts; cancellation retains them and confirmed sign-out discards them.
- Backend acknowledges submission only after report/photo persistence and durable classification-job acceptance. Client retry uses an idempotency key to prevent duplicate reports.
- Classification runs asynchronously. Classification state is separate from submission state and, in Slice 2, separate from review state.
- Classification states are `queued`, `processing`, `result_ready`, `needs_review`, and `failed`. A failed attempt preserves the report and supports a controlled retry.
- Results display label(s), model-provided confidence/score metadata, and model version as AI suggestions. Score meaning and uncertainty thresholds must be defined by the ML team before the UI assigns semantics.
- Submitted reports are immutable. A correction creates a linked report.
- Reporter report-history and photo/location access are private; authorized reviewers gain access in Slice 2. There is no public feed or hotspot map in these slices.
- The ML integration contract is proposed in `docs/contracts/ml-classification-v1.md`. Application acceptance uses deterministic fixtures; live ML acceptance is an independent gate.
- Initial acceptance includes hosted HTTPS, reproducible local setup, English/Kiswahili reporter flows, local email testing and real hosted email delivery, and actual-device checks for Android Chrome, iPhone Safari, and desktop Chrome, including PWA installation where supported.

## Testing Decisions

- Test observable behavior at the authenticated browser-to-application boundary, substituting deterministic ML fixtures for application acceptance.
- Verify registration, email verification, sign-in, reset, reporter-only signup, private report history, forbidden cross-account access, local email testing, and hosted email delivery.
- Verify photo type/size validation, location confirmation, observation/submission-time distinction, draft preservation, offline persistence, explicit submission, and sign-out cleanup.
- Verify idempotent submission on client retry and that report/photo storage precedes durable job acceptance.
- Verify queued → processing → result-ready, needs-review, failed, and retry paths; verify ML timeouts and worker restart preserve the report and do not duplicate jobs.
- Verify AI labels/confidence-or-score/model version are presented as suggestions; do not test UI text only, test that API/domain state never reports human verification in Slice 1.
- Contract tests validate the application API and versioned ML adapter fixtures.
- Property/fuzz checks target report input, image metadata, idempotency, retry sequences, and classification transitions with stated invariants.
- Device/browser acceptance verifies installation, camera/location permission behavior, offline draft persistence, reconnection, and language selection on Android Chrome, iPhone Safari, and desktop Chrome.
- There is no implementation prior art; the project is being scaffolded. Tests should cover the highest stable external seam and avoid coupling to component or database implementation details.

## Out of Scope

- Human-entered classification, reviewer interface, verified/rejected decisions, and review history (Slice 2).
- Weather and safety dashboards, sales tracking, rewards, public report feeds, hotspot maps, species identification, or institutional response workflows.
- Public reporter access to precise report locations.
- Automatic background submission of offline drafts; reporters explicitly submit after connectivity returns.
- Live ML service availability as a prerequisite for application acceptance.
- A native iOS/Android application.

## Further Notes

- The ML team must confirm supported waste labels, image constraints and transfer method, score semantics, uncertainty policy, version metadata, authentication, response mode, errors, and retryable outcomes.
- Before implementation, finalize API endpoint/payload details in `docs/contracts/application-api.md`, deployment providers, package manager, email service, and validation toolchain.
- Acceptance should label mock-backed and live-ML-backed results distinctly.
