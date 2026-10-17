# Reviewer Classification and Verification

Status: ready-for-agent

## Problem Statement

An AI classification is not a confirmed environmental finding. Mvuvi needs an authorized human review workflow so uncertain or failed classifications can be assessed and a report can receive a traceable verification decision without overwriting the submitted evidence or model output.

## Solution

Add an administrator-provisioned reviewer role and a private review interface. Authorized reviewers inspect a report's photo, location, description, AI attempts, and status; they may record a human classification and mark the report verified or rejected with a reason. Preserve the reviewer, timestamp, rationale, and prior decisions. Keep classification and human verification states separate.

## User Stories

1. As an administrator, I want to provision reviewer accounts so that report access is granted only to authorized reviewers.
2. As a reviewer, I want a protected sign-in and review queue so that I can find reports awaiting attention.
3. As a reviewer, I want to inspect submitted evidence and the AI output separately so that model predictions do not bias the record into appearing already verified.
4. As a reviewer, I want to see failed, uncertain, and completed model attempts so that I can review reports even when ML is unavailable.
5. As a reviewer, I want to add a human classification independent from the ML labels so that an unavailable or insufficient model does not prevent review.
6. As a reviewer, I want to mark a report verified or rejected with a required reason so that the decision is interpretable and auditable.
7. As a reviewer, I want each decision attributed to my account with a timestamp so that the review has clear accountability.
8. As a reviewer, I want previous decisions retained when a later review changes the outcome so that review history is not silently erased.
9. As a reporter, I want to see the review state and decision outcome for my own report so that I understand whether it has been human-reviewed.
10. As a reporter, I want the human decision clearly distinguished from the AI suggestion so that the two sources are not conflated.
11. As an unauthorized reporter, I want reviewer operations and other users' reports inaccessible so that role and ownership boundaries are enforced.
12. As a system operator, I want review state and classification state independently stored so that a failed ML attempt can coexist with a later human decision.

## Implementation Decisions

- This is Slice 2 and depends on the Slice 1 reporting record, account model, classification lifecycle, private storage, and API.
- Reviewer access is administrator-provisioned; public signup remains reporter-only.
- Review operations require server-side authorization and expose report evidence only to the reporter and authorized reviewers.
- Keep two independent state dimensions: classification (`queued`, `processing`, `result_ready`, `needs_review`, `failed`) and human review (`not_reviewed`, `verified`, `rejected`).
- Reviewer-entered classification is a human record, not a rewrite of ML output. Preserve both with actor/source and timestamp.
- Require a reason for verified/rejected decisions. Preserve decision history with actor, time, reason, and any superseding decision relationship.
- Verification means that an authorized reviewer accepted/rejected the report and its classification for this product workflow; it does not indicate institutional response, cleanup, enforcement, or incident resolution.
- Keep original report evidence immutable. A reporter correction is a new linked report, not an edit to the original.
- The reporter sees the final/current human review state for their own report; no public report feed is added.

## Testing Decisions

- Test externally visible behavior through reviewer and reporter roles at the application API/browser boundary.
- Verify reporter signup cannot obtain reviewer privilege, and reviewer authorization is required for queue, evidence, classification, and decision operations.
- Verify reviewer access, report ownership access, photo access, and unauthorized responses across user/role combinations.
- Verify required reason validation, actor and timestamp attribution, history retention, and non-destructive decision updates.
- Verify a reviewer can classify after ML failure and that human classification does not erase or relabel the ML attempt.
- Verify a human decision does not change the classification lifecycle and an AI result does not automatically create a verification decision.
- Contract tests cover reviewer API behavior and any API changes consumed by the reporter PWA.
- Property tests cover legal/illegal review transitions and history invariants.
- No prior implementation exists; test the observable API/UI contract rather than internal UI components or database schema details.

## Out of Scope

- Institutional notifications, incident assignment, partner acknowledgements, intervention, or incident resolution.
- Public review data, community moderation, dispute/appeal workflows, or multi-step escalation.
- Changing or deleting original submitted evidence.
- Automated model retraining or feedback loops from reviewer decisions.
- Reward points or public hotspot maps.

## Further Notes

- Define reviewer provisioning and administrative audit policy before implementation.
- Review queue ordering, filters, reviewer reassignment, and decision reversal semantics need confirmation during the Slice 2 implementation spec; the current product contract requires decision history to be preserved.
