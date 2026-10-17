# Application API Contract

**Status:** Authentication routes and behavior accepted for MVUVI-01; reporting endpoint and payload details remain a proposal for implementation-spec review.
**Owner:** Backend agent; frontend agent is the consumer and contract collaborator.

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

| Operation                                     | Purpose                                                                                                                                | Access                                 |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `POST /api/v1/reports`                        | Create a report with one photo, confirmed location, observation time, and optional description; persist it and enqueue classification. | Reporter                               |
| `GET /api/v1/reports`                         | Return the authenticated reporter's paginated report history.                                                                          | Reporter; own reports only             |
| `GET /api/v1/reports/{reportId}`              | Return one report's submission, classification, and (in Slice 2) review state.                                                         | Owning reporter or authorized reviewer |
| `POST /api/v1/reports/{reportId}/corrections` | Create a new report linked to the immutable original.                                                                                  | Owning reporter                        |

## Submission semantics

- A successful submission response is sent only after the report record and photo reference are durably stored and the classification job is durably accepted.
- Use a client-generated idempotency key for retry-safe submission. Replaying the same key and same request returns the original report; key reuse with a different request returns a conflict.
- A successful request reports the stable report identifier and a queued/submitted state. Classification continues asynchronously after the response.
- Input validation failures identify the invalid field and leave any local draft intact.
- A transient ML failure never rolls back or deletes a successfully submitted report.

## State model

Submission is immutable after acceptance. Classification lifecycle is independent:

`queued → processing → result_ready | needs_review | failed`

The Slice 1 API exposes classification attempts/results as AI suggestions. Slice 2 adds independent human review state (`not_reviewed`, `verified`, `rejected`) and any reviewer-entered classification.

## Privacy and ownership

- Reporter history is scoped to the authenticated reporter.
- Exact coordinates and photo access are limited to the reporter and authorized reviewers.
- Unauthorized requests do not reveal whether another user's report exists.
- Photos are stored privately; any browser access mechanism must be time-limited and authorization-checked.

## Payload decisions to finalize before implementation

- Multipart application upload versus a private pre-signed upload flow.
- Exact location representation and precision policy; use WGS84 latitude/longitude if no product restriction is identified.
- Description length and image decoding/re-encoding constraints.
- Pagination cursor and API error envelope.
- Correction linkage and which report fields can be corrected by a new submission.
- Reviewer-specific response fields and authorization policy in Slice 2.

These are implementation contract details, not permission to weaken the approved product behavior or privacy rules.

Reporting payloads, pagination, upload semantics, and reviewer-specific response fields remain open. The backend owner coordinates client-visible auth route or session behavior with the frontend owner through this contract.
