# ML Classification Contract v1 — Handoff Proposal

**Status:** Proposed; joint review with the separate ML team is required before this is a published contract.
**Mvuvi owner:** ML integration owner.
**External collaborator:** Separate ML team.

## Purpose and ownership

Classify a submitted marine/coastal waste report image and return an AI suggestion. The Mvuvi backend owns durable job state, report persistence, user-facing processing status, retries, authorization, and result storage. The separate ML team owns its service, labels/taxonomy, model versions, evaluation, and inference behavior.

The end-user submission is asynchronous: Mvuvi stores the report and durably queues a job before acknowledging submission. A worker calls the ML service afterward. Whether the service call itself is synchronous with a bounded timeout or asynchronous with a polling/callback protocol must be agreed with the ML team.

## Proposed request information

- Contract version and stable classification request identifier.
- Mvuvi report identifier for correlation (not as an authorization token).
- Exactly one image in an agreed transfer representation.
- Optional locale only if it changes model behavior and is accepted by the ML team.

The image transfer method is unresolved: agreed options include request bytes or a short-lived private object reference. The ML team must confirm image constraints, preprocessing responsibility, request-size limits, authentication, retention, and whether the service may fetch a private object reference.

## Proposed result information

- Request/correlation identifier.
- Outcome: completed, uncertain/needs-review, or rejected-invalid-input.
- Zero or more predicted waste labels using the ML team's versioned taxonomy.
- Per-prediction score value and an explicit score-semantics field/documentation.
- Model name/version and response timestamp.
- A stable machine-readable error code and retryability when no result is returned.

Labels, score calibration/meaning, uncertainty threshold, model-version shape, and error vocabulary must be agreed with the ML team. Mvuvi will not infer these meanings from a bare numeric score.

## Behavior and safety invariants

1. The API report submission succeeds independently of ML availability.
2. A classification failure preserves the report, records the attempt, and exposes retry or failed status.
3. A retry refers to the existing report and classification job lineage; it never creates another report.
4. A result is displayed as an AI suggestion, not as a verified environmental finding.
5. `needs_review` is a classification outcome; it does not itself mean a human has reviewed the report.
6. Contract version, model version, and attempt timestamps are retained with the result.

## Proposed HTTP boundary

Use a versioned HTTPS endpoint and machine-readable JSON metadata. Exact route, authentication, request body encoding, sync/async response, timeout, retry policy, and rate limits are open until the two teams agree them. Mock fixtures should cover:

- valid result with one or more labels;
- uncertain result requiring review;
- valid no-match/unsupported category if the ML team supports it;
- invalid or unsupported image;
- timeout or transient service error;
- permanent service error and retry exhaustion.

## Acceptance gates

- **Application gate:** Mvuvi report submission, job recovery, state presentation, and retry behavior pass against deterministic mock fixtures.
- **Live integration gate:** agreed contract compatibility, service authentication, supported image inputs, real service errors, and result metadata are verified against the ML service.

Passing the mock gate does not imply live ML integration is complete.
