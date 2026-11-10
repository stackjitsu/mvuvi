# Application API Contract

**Status:** Authentication routes and behavior accepted for MVUVI-01. Field observations, voluntary catch/sales records and the reviewer-only aggregate issue grid were added on 2026-10-27; fisher self-service submission of observations and catches was later retired. On 2026-11-10 the waste feature was dropped: waste photo reports, their AI classification and their human review were removed from this contract and from the database. Production storage provider remains open.
**Owner:** Backend agent; frontend agent is the consumer and contract collaborator.

## Boundary

Authenticated clients communicate with the Mvuvi application API. The API owns authorization, persistence, private photo storage, and user-visible state. Clients never call the ML service directly.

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

Better Auth owns credential hashing, single-use verification/reset token lifecycle, and database-backed sessions. The `user.role` field is server-managed, defaults to `reporter`, and is not accepted as public signup input. There is no public reviewer/admin provisioning operation; reviewer access is provisioned with the administrative `reviewer:provision` command. The session user ID is the canonical reporter identity for persistence ownership checks.

Session tokens are carried only in server-managed cookies with `HttpOnly` and `SameSite=Lax`; production HTTPS also sets `Secure`. Browser code must not persist authentication secrets in local storage. Session cookies are not cached in client-readable data; protected server pages and future API handlers must resolve the session on the server and authorize the stored role.

Registration requires a name, a valid email address, and an 8–128 character password. Unverified accounts cannot sign in. Signup and password-reset responses avoid revealing whether an email address is already registered. Verification and reset tokens expire and may be consumed only once. Email delivery uses the configured SMTP adapter; local development defaults to MailDev at `127.0.0.1:1025`.

### Species hackathon demo (additive, local-only)

`POST /api/species/classify` accepts one multipart `image` for the reporter-only single-fish demo. It returns up to three candidate species synchronously and does not create a record or persist the photo. Photos are limited to 10 MiB JPEG/PNG/WebP. The upstream ML token remains server-side. See [`species-classification-demo-v1.md`](species-classification-demo-v1.md); this endpoint is not hosted/production-approved.

### Field observations (additive)

`POST /api/v1/observations` is retired for fisher self-service and returns `410`; existing records stay readable. The historical submission shape was one multipart `observation` JSON part and an optional `photo` part, with `kind` (`pollution`, `species_sighting`, `hazard`, or `other`), `observedAt` (RFC 3339 with offset), a confirmed `location`, optional `description` (1,000 code points), `speciesName` for a species sighting (120 characters), and optional `severity` (`low`, `medium`, or `high`) only for pollution or hazards. Photos were JPEG/PNG/WebP, 10 MiB maximum, signature checked, and privately stored. Submissions used a UUIDv4 `Idempotency-Key`.

`GET /api/v1/observations` is owner-scoped, newest first, with `limit` (default 20, maximum 50) and opaque `cursor`. `GET /api/v1/observations/{observationId}/photo` is owner-scoped and private. Representations contain `kind`, `observedAt`, `submittedAt`, `description`, `speciesName`, `severity`, `location` (`latitude`, `longitude`, `confirmed`, `source`, `accuracyMeters`), nullable `photo.href`, and `submission.status: "submitted"`.

### Voluntary catch and sales records (additive)

`POST /api/v1/catches` is retired for fisher self-service and returns `410`; existing records stay readable. `GET /api/v1/catches` is owner-scoped, ordered by `occurredAt` then ID, with `limit` and `cursor`. Catch records are voluntary economic inputs.

### Reviewer access and issue grid (additive)

Reviewer access is managed through the trusted administrative `npm run reviewer:provision -- --user-id <opaque-id> --role reviewer|reporter --operator <id> --reason <text>` interface, which defaults to a read-only dry-run; only explicit `--apply` permits a role change. Grant/revoke requires an existing verified account with the exact current `reporter` or `reviewer` role; same-role requests are explicit no-ops. Applying a change uses a transactional row lock and immutable audit. A reviewer grant replaces reporter privileges and is only for a dedicated verified staff account; revocation restores the reporter role. Operator and reason are supplied audit assertions, not independently verified approvals. The CLI never creates or verifies accounts. Public signup never grants this role. Every reviewer route requires the exact verified `reviewer` role; reporter and unverified identities are rejected before any reviewer data is read.

`GET /api/v1/reviewer/issues/grid?fromMonth=YYYY-MM&toMonth=YYYY-MM` is a reviewer-only, aggregate-only map feed of field observations. Both inclusive month keys are evaluated in `Africa/Nairobi`; a query may span at most 12 calendar months. Observations are kept separate by kind (`observation_pollution`, `observation_hazard`, `observation_species_sighting`, `observation_other`). They are reporter-submitted and unreviewed; they are never represented as verified. Catch/sales records and AI predictions are excluded.

Records are bucketed into 1 km Web Mercator cells and grouped by month and layer. A cell/layer/month is returned only if at least five distinct reporters contributed; suppression occurs before results are serialized and is applied independently to every layer. The response contains `cellId`, coarse cell `bounds`, `month`, `layer`, `reportCount`, and `distinctReporterCount`. It never includes record IDs, reporter IDs, descriptions, photos, or precise reporter coordinates. Counts are submission counts, not deduplicated incidents. Empty/suppressed cells are omitted.

### Coastal forecast brief (additive, reporter-only)

`GET /api/v1/coastal-brief?area=mombasa|kilifi|kwale|lamu` returns up to six upcoming hourly ECMWF WAM wave and ECMWF IFS weather forecasts for a manually selected allowlisted coast area. The client sends only the area ID; fixed representative offshore query points are mapped by the server. GPS and reporter/report/catch data are never sent to Open-Meteo. The response includes model/provider attribution, source availability, checked time, and UTC forecast-valid timestamps; the UI displays time in `Africa/Nairobi` and clearly labels this as coarse model guidance, not a measurement, KMD forecast, navigation aid, or safety alert. A partial model failure leaves the other source visible; if both fail, the endpoint returns `503 COASTAL_BRIEF_UNAVAILABLE`. Missing values remain null. See [Coastal Brief API v1](coastal-brief-v1.md) for wire types, variables/units, fixed area points, cache, licensing, and limitations. This non-commercial demo approval is not production/commercial source approval.

`GET /api/v1/reviewer/coastal-brief` is a separate exact-reviewer-role endpoint for the reviewer map. It queries the same four fixed coarse areas server-side and returns per-area available/unavailable states, up to six hourly model values, checked/valid times, and attribution. It accepts no user coordinates or area input and never returns query/model grid coordinates or report data. The browser refreshes it every 30 minutes while the reviewer map is visible; provider caching remains 30 minutes. Forecasts are a separate context layer and do not affect the reviewer issue-grid counts, threshold, or layer status. This route is non-commercial-prototype-only and privately cached.

## Privacy and ownership

- Fisher history is scoped to the authenticated reporter.
- Exact coordinates and photos are limited to the owning reporter.
- Unauthorized requests do not reveal whether another user's record exists.
- Photos are stored privately; any browser access mechanism must be authorization-checked.

## Deferred contract decisions

- Production object-storage provider and adapter configuration remain open; local development storage does not satisfy hosted acceptance.

The backend owner coordinates client-visible API changes with the frontend owner through this contract.
