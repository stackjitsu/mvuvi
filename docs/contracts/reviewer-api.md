# Reviewer API v1 — MVUVI-07/08

Status: frozen for frontend/backend implementation under orchestrator GO. Backend owns this contract; reviewer/reporter PWA is consumer. Database and hosted acceptance remain gated.

## Approved amendments (authoritative over initial proposal)

- Existing `/api/v1/reports/{id}` and `/photo` retain pre-existing authorized-reviewer compatibility. No widening of any other reporter endpoint. Reviewer UI uses dedicated reviewer photo hrefs.
- Core report representations and queries are UNCHANGED. Reporter summary is ONLY `GET /api/v1/reports/{reportId}/review` -> `200 ReviewSummary` (not an envelope), strictly owning reporter. Authenticate before parsing; other-owner/missing report -> 404. Role failures use REPORTER_REQUIRED. No history is exposed to reporters. This independent request may return 503 REVIEW_SERVICE_UNAVAILABLE without breaking the reporter app.
- New review endpoints return 503 REVIEW_SERVICE_UNAVAILABLE when review schema/database is unavailable. Existing list/detail/create/ML queries never depend on new tables, relations, or columns. No Report/User scalar additions.
- A decision records `assessedClassification: {eventId,revision}|null`: combined commands assess the classification in that same event; decision-only commands assess the current human classification; null means none existed. Summary includes `classificationChangedAfterDecision` (latest human classification revision > latest decision revision). Classification-only changes preserve the decision and state but MUST display a warning when this flag is true; older verification never covers newer classification. Example: classification+verified at revision 1, classification-only at revision 2 -> state verified, flag true, assessedClassification revision 1. A new decision at revision 3 assesses revision 2 and clears the flag.
- Trusted CLI supports `--role reviewer|reporter` (grant/revoke), dry-run default and explicit `--apply`. Both transitions require an existing verified account with current exact reporter/reviewer role, operator and reason, transactional row lock and immutable audit. Same-role request is an explicit no-op. Reviewer grant is ONLY for a dedicated verified staff account; it REPLACES reporter privileges. Never create/verify accounts or automatically promote personal reporters. No public provisioning endpoint. No real CLI DB reads/runs are authorized in this delivery.

**Provisioning limitation:** The CLI cannot establish whether an account belongs to dedicated staff: `operator` and `reason` are operator-supplied audit assertions, not independently verified credentials or approvals. Before `--apply`, a trusted operator must independently confirm the existing verified account is dedicated staff and record the approval in the reason. This is an operator-enforced policy, not a machine-enforced safety boundary; a verifiable staff designation or independently checked approval is required before treating it as one.

## Exact exported wire types

The imports below refer to unchanged application-api report/AI shapes. These types define the frozen wire shape.

```ts
import type {
  ClassificationSuggestion,
  ReportRepresentation,
} from "../reports/types";

export type ReviewState = "not_reviewed" | "verified" | "rejected";
export type Actor = { userId: string };
export type ReviewCommand = {
  expectedRevision: number;
  humanClassification?: string;
  decision?: { outcome: "verified" | "rejected"; reason: string };
};
export type ClassificationReference = { eventId: string; revision: number };
export type ReviewEvent = {
  id: string;
  reportId: string;
  revision: number;
  schemaVersion: 1;
  actor: Actor;
  recordedAt: string;
  humanClassification: { text: string; source: "human" } | null;
  decision: {
    outcome: "verified" | "rejected";
    reason: string;
    supersedesDecisionEventId: string | null;
    assessedClassification: ClassificationReference | null;
  } | null;
};
type Attribution = {
  eventId: string;
  revision: number;
  actor: Actor;
  recordedAt: string;
};
export type ReviewSummary = {
  revision: number;
  state: ReviewState;
  humanClassification:
    (NonNullable<ReviewEvent["humanClassification"]> & Attribution) | null;
  decision: (NonNullable<ReviewEvent["decision"]> & Attribution) | null;
  classificationChangedAfterDecision: boolean;
};
export type ReviewerReport = Omit<ReportRepresentation, "photo"> & {
  photo: { href: string };
  review: ReviewSummary;
};
export type AiAttempt = {
  attemptNumber: number;
  startedAt: string;
  finishedAt: string | null;
  outcome: "completed" | "needs_review" | "no_match" | null;
  error: { code: string; message: string; retryable: boolean } | null;
  durationMs: number | null;
  contractVersion: string | null;
  model: { id: string | null; version: string | null } | null;
  suggestion: ClassificationSuggestion | null;
};
export type Page<T> = { items: T[]; nextCursor: string | null };
export type ReviewQuery = {
  limit: number;
  state: ReviewState | "all";
  after: { submittedAt: string; id: string } | null;
};
export type HistoryQuery = { limit: number; after: number };
export const emptyReview = (): ReviewSummary => ({
  revision: 0,
  state: "not_reviewed",
  humanClassification: null,
  decision: null,
  classificationChangedAfterDecision: false,
});

export function foldReview(
  previous: ReviewSummary,
  event: ReviewEvent,
): ReviewSummary {
  const attribution = {
    eventId: event.id,
    revision: event.revision,
    actor: event.actor,
    recordedAt: event.recordedAt,
  };
  const humanClassification = event.humanClassification
    ? { ...event.humanClassification, ...attribution }
    : previous.humanClassification;
  const decision = event.decision
    ? { ...event.decision, ...attribution }
    : previous.decision;
  return {
    revision: event.revision,
    state: decision?.outcome ?? "not_reviewed",
    humanClassification,
    decision,
    classificationChangedAfterDecision: !!(
      decision &&
      humanClassification &&
      humanClassification.revision > decision.revision
    ),
  };
}
```

## HTTP behavior

### Workflow rules

- Reviewer-protected overview at `/review`; the private queue is `/review/queue` (frontend-owned), with default filter `not_reviewed`, oldest submission first. No reviewer assignment, claims, public feed, or queue totals are part of the queue contract.
- Filters: `not_reviewed`, `verified`, `rejected`, and `all`; all AI lifecycle states included, including failed and processing. `not_reviewed` means no verification decision yet; classification-only events do not remove a report from this queue.
- A classification-only event changes the current human classification and revision but not review state. Decision-only events retain the current classification. A combined event changes both atomically.
- Any authorized reviewer may append a later verified/rejected decision, including reversal or reaffirmation, with a fresh reason. No reset-to-not_reviewed/delete/update operations. No assignment/escalation/appeal or cleanup/resolved status.
- Verification/rejection does not require a human classification. A decision made without one records a null assessedClassification reference.

### HTTP interface (contract v1)

Base `/api/v1/reviewer/reports`:

1. `GET /api/v1/reviewer/reports?state=not_reviewed&limit=20&cursor=...` -> 200 `{items: ReviewerReport[], nextCursor: string|null}`. Limit integer 1–50. Defaults state=not_reviewed, limit=20. Order `(submittedAt ASC, id ASC)`. Fetch limit+1, keyset cursor strictly greater than last tuple. Cursor canonical base64url JSON `{v:1,state,submittedAt,id}`; validate bounded encoded length, exact fields, timestamp, UUID, and matching filter. State changes between requests can move items out of a filtered queue: pagination is a live view, not a frozen snapshot; reload starts a fresh traversal. Invalid/unknown/duplicate query params -> 422.
2. `GET /api/v1/reviewer/reports/{reportId}` -> 200 `ReviewerReport`.
3. `GET /api/v1/reviewer/reports/{reportId}/photo` -> private image bytes, validated stored MIME/hash. Authorize before report or storage lookup. No redirect/public storage URL.
4. `GET /api/v1/reviewer/reports/{reportId}/attempts?limit=20&cursor=...` -> 200 `{items: AiAttempt[],nextCursor:string|null}`. Order attemptNumber ascending. Separate bounded history avoids unlimited detail payload. All attempts including open/interrupted/failed returned with safe error mapping, never raw provider errors/results.
5. `GET /api/v1/reviewer/reports/{reportId}/events?limit=20&cursor=...` -> 200 `{items: ReviewEvent[],nextCursor:string|null}`. Order revision ascending. Cursor bound to report ID; same limit bounds. History immutable, live append pagination.
6. `POST /api/v1/reviewer/reports/{reportId}/events`, JSON and required UUIDv4 `Idempotency-Key` -> 201 `{event:ReviewEvent}`; `Location` points at the event history collection. Identical authorized retry -> 200 same persisted event with `Idempotent-Replay: true`, even if later events exist. Caller refetches detail for current summary; do not misrepresent replayed event as current state.

All JSON/image success and failure responses: `Cache-Control: private, no-store`; image responses/errors also `X-Content-Type-Options: nosniff`. No session -> 401 AUTHENTICATION_REQUIRED. Authenticated unverified/non-reviewer -> 403 REVIEWER_REQUIRED, regardless of whether ID exists. Authorized missing report -> 404 REPORT_NOT_FOUND. Auth is performed before ID/body parsing, existence probes, repository/photo access. Never serialize reporter identity/email/name or auth/session/storage keys. Mutation requires same-origin Origin validation (reject absent, malformed, cross-origin or null Origin with 403 ORIGIN_NOT_ALLOWED); use trusted deployment origin, not arbitrary forwarded headers. Content-Type must be application/json (415); bound streamed body to 16 KiB (413); bad JSON/fields -> 422 VALIDATION_FAILED. Stable existing `{error:{code,message,fieldErrors?}}` envelope. Stale revision -> 409 REVIEW_REVISION_CONFLICT; changed key payload -> 409 IDEMPOTENCY_CONFLICT. On conflict refetch detail/history and require conscious re-submission with a fresh key/expectedRevision; no automatic overwrite.

Commands require at least one of `humanClassification` or `decision`; unknown keys and null values are rejected. `expectedRevision` must be an integer from 0 through 2147483646. Human classification is trimmed plain text of 1–200 Unicode code points; a decision requires a trimmed reason of 1–2000 Unicode code points. Empty/whitespace-only values are rejected with 422 VALIDATION_FAILED. History cursors are canonical base64url JSON `{v:1,reportId,kind,after}`, bound to the report and `events`/`attempts` kind; `after` must be an integer from 1 through 2147483647. Encoded cursors are at most 1024 characters.

Human classification is plain bounded text, not an ML-owned label/score/taxonomy. Empty or null input cannot erase an existing classification. Strings are treated as text, not markup; no normalization beyond trim unless agreed. Current classification and decision can come from different events. All original evidence and classification job/attempt lineage remain independent. Reporter receives current summary through the separate owner-only endpoint, not core report payloads or full reviewer history. Opaque actor IDs provide attribution without exposing names/emails; frontend must not assume identity-display lookup.

## Reviewer coastal-map context (additive prototype)

`GET /api/v1/reviewer/coastal-brief` requires a verified exact `reviewer` role and returns the four fixed allowlisted coarse coastal forecast areas from [Coastal Brief API v1](coastal-brief-v1.md). It returns only area identifiers, source/model metadata, checked/valid timestamps, and up to six hourly model values; there are no reporter, report, photo, catch, precise-coordinate, or provider-grid-coordinate fields. Each area has an explicit `available` or `unavailable` status. The authenticated response is private/no-store; upstream requests remain server-side cached for 30 minutes.

The reviewer map refreshes forecast context every 30 minutes and report aggregates every 5 minutes while visible. A page-session in-app notice may appear when a current-month issue cell first enters the existing five-distinct-reporter threshold. It is derived only from the issue-grid response, has no persistent notification history, and does not send SMS/USSD or contact partners. Environmental forecasts and any future satellite imagery do not create or alter issue cells, report counts, review state, or hotspot thresholds. Satellite imagery is not connected pending an approved GEE project/source.

## Deployment and evidence gate

Schema installation, true PostgreSQL concurrency/rollback/triggers, persisted-session role behavior and production/browser acceptance require separately authorized disposable infrastructure. In-memory tests cannot satisfy them. No migrations or role changes are performed by this implementation task.
