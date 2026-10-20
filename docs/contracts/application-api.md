# Application API Contract

**Status:** Authentication routes and behavior accepted for MVUVI-01; reporting submission contract accepted for MVUVI-02 on 2026-10-17; additive classification result/retry response extension coordinated for MVUVI-04 on 2026-10-18. Production storage provider and ML-service transport remain open.
**Owner:** Backend agent; frontend agent is the consumer and contract collaborator. MVUVI-02 payload and MVUVI-04 result/retry additions were reviewed with the frontend consumer.

## Boundary

Authenticated PWA clients communicate with the Mvuvi application API. The API owns authorization, report persistence, private photo storage, durable classification job creation, and user-visible state. Clients never call the ML service directly.

## Proposed operations

### Authentication

The backend mounts the maintained authentication library at `/api/auth/*`. The reporter UI consumes these operations through the same-origin auth client.

| Operation | Method and path | Purpose | Access |
|---|---|---|
| Register | `POST /api/auth/sign-up/email` | Create an unverified reporter account and send verification email. | Public; grants reporter role only |
| Verify email | `GET /api/auth/verify-email` | Confirm the address using the single-use token from email. | Verification token |
| Sign in | `POST /api/auth/sign-in/email` | Establish a reporter session only after email verification. | Public credentials |
| Sign out | `POST /api/auth/sign-out` | Revoke the current session and clear its cookie. | Authenticated session |
| Request password reset | `POST /api/auth/request-password-reset` | Send a generic-response password recovery email when the account exists. | Public |
| Complete password reset | `POST /api/auth/reset-password` | Set a new password using a single-use email token and revoke active sessions. | Password-reset token |
| Read session | `GET /api/auth/get-session` | Return the current user and stable user ID for later ownership checks. | Authenticated session |

Better Auth owns credential hashing, single-use verification/reset token lifecycle, and database-backed sessions. The `user.role` field is server-managed, defaults to `reporter`, and is not accepted as public signup input. There is no public reviewer/admin provisioning operation; reviewer access is provisioned administratively in a later ticket. The session user ID is the canonical reporter identity for future persistence ownership checks.

Session tokens are carried only in server-managed cookies with `HttpOnly` and `SameSite=Lax`; production HTTPS also sets `Secure`. Browser code must not persist authentication secrets in local storage. Session cookies are not cached in client-readable data; protected server pages and future API handlers must resolve the session on the server and authorize the stored role.

Registration requires a name, a valid email address, and an 8–128 character password. Unverified accounts cannot sign in. Signup and password-reset responses avoid revealing whether an email address is already registered. Verification and reset tokens expire and may be consumed only once. Email delivery uses the configured SMTP adapter; local development defaults to MailDev at `127.0.0.1:1025`.

### Reporting

| Operation                                                | Purpose                                                                                                                                | Access                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `POST /api/v1/reports`                                   | Create a report with one photo, confirmed location, observation time, and optional description; persist it and enqueue classification. | Reporter                               |
| `GET /api/v1/reports`                                    | Return the authenticated reporter's cursor-paginated report history.                                                                   | Reporter; own reports only             |
| `GET /api/v1/reports/{reportId}`                         | Return one report's submission and classification state (review state is added in Slice 2).                                            | Owning reporter or authorized reviewer |
| `GET /api/v1/reports/{reportId}/photo`                   | Stream the report photo through an ownership-checked private route.                                                                    | Owning reporter or authorized reviewer |
| `POST /api/v1/reports/{reportId}/corrections`            | Create a new report linked to the immutable original.                                                                                  | Owning reporter                        |
| `POST /api/v1/reports/{reportId}/classification/retries` | Retry the existing failed classification job without creating another report or job.                                                   | Owning reporter                        |

## Submission semantics

- Create and correction requests use `multipart/form-data` with one `photo` part and one `report` part containing JSON. The JSON object has `observedAt` (RFC 3339 timestamp with an explicit offset), `location` (`latitude`, `longitude`, and `confirmed: true`), and optional `description`. Coordinates are WGS84 decimal degrees; latitude is in `[-90, 90]` and longitude in `[-180, 180]`.
- The photo must be a JPEG, PNG, or WebP, at most 10 MiB (10,485,760 bytes). The server checks the file signature and records the detected media type; this slice does not re-encode images. Description is optional and limited to 1,000 Unicode code points; blank text is normalized to `null`.
- Observation time is normalized to UTC and stored separately from server-assigned `submittedAt`. Location is accepted only when the reporter explicitly confirms the coordinates; obtaining coordinates through GPS or a map is outside MVUVI-02.
- The client sends a UUIDv4 in the `Idempotency-Key` header. Keys are unique per reporter and retained with the report. A same-key, same-content replay returns the original report with `200 OK` and `Idempotent-Replay: true`; reuse with different normalized metadata or photo bytes returns `409 Conflict`.
- A newly accepted submission returns `201 Created` with `Location: /api/v1/reports/{reportId}` and a report representation containing its stable ID, observation/submission times, description, precise location, private same-origin `photo.href`, `correctionOf` (null for an original), and `classification.status: "queued"`. Submission is represented as `submission.status: "submitted"`; classification status is an independent field. Slice 1 does not return or imply a human-review state.
- `GET /api/v1/reports` accepts `limit` (default 20, maximum 50) and opaque `cursor`; ordering is newest first by `submittedAt`, then report ID. It returns `{ "items": [...], "nextCursor": string | null }` and no total count.
- List, detail, correction, and photo queries are scoped to the authenticated reporter's user ID. A missing report and a report owned by someone else return the same `404` response. The photo URL is a same-origin authenticated route, never a public object URL or storage key; it returns `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.
- Validation errors use `{ "error": { "code": string, "message": string, "fieldErrors"?: Record<string, string[]> } }`. Use `401` for no session, `403` for a non-reporter role, `413` for an oversized photo, `415` for an unsupported image type, `422` for other invalid fields, `404` for missing/non-owned reports, and `409` for idempotency conflicts.
- The backend writes the private photo first, then creates the report and its queued classification-job record in one PostgreSQL transaction. It responds only after both the file write and transaction succeed. If the database transaction fails, it attempts to remove the unreferenced photo. The development implementation may use a private filesystem adapter outside `public/`; production must supply a durable private object-storage adapter before hosted acceptance.
- A correction uses the same multipart payload and a fresh idempotency key. It creates a new report with `correctionOf` pointing to the original; it never edits or deletes the original report, photo, or classification history. The correction must be submitted by the owner of the original.
- Input validation failures identify the invalid field and leave any local draft intact.
- A transient ML failure never rolls back or deletes a successfully submitted report.

## Classification result and retry semantics (MVUVI-04)

- Report submission remains independent of classification: create returns the existing `submission.status: "submitted"` and `classification.status: "queued"` representation after the report, private photo, and durable classification job are accepted. It never waits for inference.
- `classification.status` remains one of `queued`, `processing`, `result_ready`, `needs_review`, or `failed`. Classification output is always an AI suggestion; it is not a human verification state.
- When a result is available, `classification.suggestion` may contain `contractVersion`, `requestId`, `predictions` (`label`, numeric `score`, and explicit `scoreSemantics` per prediction), `model` (`name`, `version`), and `responseAt`. Labels and scores are opaque ML-owned values. The UI must not call a score confidence, convert it to a percentage, rank it, or apply thresholds without agreed score semantics.
- `classification.attemptCount` records the number of persisted attempts. A terminal failure may include a stable safe `failure.code`; raw provider errors, credentials, and image bytes are never returned. `classification.retry.allowed` is computed by the backend and controls whether the reporter is offered a retry.
- `POST /api/v1/reports/{reportId}/classification/retries` is reporter-owner-only and operates on the existing job lineage. It returns the report representation after durable retry acceptance (`202 Accepted`). A retry while work is already queued or processing returns the current representation without creating/resetting another job. A terminal state that does not allow retry returns a stable conflict response. Retry requests never modify the submitted report or photo and never erase attempt history.
- Deterministic mock results and error codes exercise this shape. Mock taxonomy, model identifiers, and score semantics are fixture-only and do not assert compatibility with the separate ML service.

## State model

Submission is immutable after acceptance. Classification lifecycle is independent:

`queued → processing → result_ready | needs_review | failed`

The Slice 1 API exposes classification attempts/results as AI suggestions. Slice 2 adds independent human review state (`not_reviewed`, `verified`, `rejected`) and any reviewer-entered classification.

## Privacy and ownership

- Reporter history is scoped to the authenticated reporter.
- Exact coordinates and photo access are limited to the reporter and authorized reviewers.
- Unauthorized requests do not reveal whether another user's report exists.
- Photos are stored privately; any browser access mechanism must be time-limited and authorization-checked.

## Deferred contract decisions

- Production object-storage provider and adapter configuration remain open; local development storage does not satisfy hosted acceptance.
- ML request/response transport, labels, score semantics, uncertainty policy, retryability mapping, and authentication remain coordinated with the separate ML team in `docs/contracts/ml-classification-v1.md`. The MVUVI-04 application representation is additive and does not finalize that external contract.
- Reviewer-specific response fields and authorization policy are Slice 2 decisions.

These implementation decisions do not weaken the approved product behavior or privacy rules. The backend owner coordinates client-visible API changes with the frontend owner through this contract.
