# Application API Contract

**Status:** Authentication routes and behavior accepted for MVUVI-01. The reviewer-only aggregate issue grid was added on 2026-10-27. Fisher observations and catch records were later retired and, on 2026-11-10, their pages and routes were removed. On 2026-11-10 the waste feature was dropped: waste photo reports, their AI classification and their human review were removed from this contract and from the database. Production storage provider remains open.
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

### Species suggestions (BMU)

`POST /api/v1/ops/sites/{siteId}/batches/{batchId}/species-analysis` accepts one multipart `image` from the batch's attendant and returns up to three candidate species. The photo is not persisted. Photos are limited to 10 MiB JPEG/PNG/WebP. The upstream ML token remains server-side. See [`species-classification-v1.md`](species-classification-v1.md); this is not hosted/production-approved.

### Retired fisher records

`POST` and `GET /api/v1/observations`, `GET /api/v1/observations/{observationId}/photo`, and `POST` and `GET /api/v1/catches` were removed on 2026-11-10 together with the fisher pages that used them. Existing rows stay in the database: the issue grid below still aggregates the stored field observations, and catch records are kept but no route reads them.

### Reviewer access and issue grid (additive)

Reviewer access is managed through the trusted administrative `npm run reviewer:provision -- --user-id <opaque-id> --role reviewer|reporter --operator <id> --reason <text>` interface, which defaults to a read-only dry-run; only explicit `--apply` permits a role change. Grant/revoke requires an existing verified account with the exact current `reporter` or `reviewer` role; same-role requests are explicit no-ops. Applying a change uses a transactional row lock and immutable audit. A reviewer grant replaces reporter privileges and is only for a dedicated verified staff account; revocation restores the reporter role. Operator and reason are supplied audit assertions, not independently verified approvals. The CLI never creates or verifies accounts. Public signup never grants this role. Every reviewer route requires the exact verified `reviewer` role; reporter and unverified identities are rejected before any reviewer data is read.

`GET /api/v1/reviewer/issues/grid?fromMonth=YYYY-MM&toMonth=YYYY-MM` is a reviewer-only, aggregate-only map feed of field observations. Both inclusive month keys are evaluated in `Africa/Nairobi`; a query may span at most 12 calendar months. Observations are kept separate by kind (`observation_pollution`, `observation_hazard`, `observation_species_sighting`, `observation_other`). They are reporter-submitted and unreviewed; they are never represented as verified. Catch/sales records and AI predictions are excluded.

Records are bucketed into 1 km Web Mercator cells and grouped by month and layer. A cell/layer/month is returned only if at least five distinct reporters contributed; suppression occurs before results are serialized and is applied independently to every layer. The response contains `cellId`, coarse cell `bounds`, `month`, `layer`, `reportCount`, and `distinctReporterCount`. It never includes record IDs, reporter IDs, descriptions, photos, or precise reporter coordinates. Counts are submission counts, not deduplicated incidents. Empty/suppressed cells are omitted.

### Coastal forecast brief (additive, reporter-only)

`GET /api/v1/coastal-brief?area=mombasa|kilifi|kwale|lamu` returns up to six upcoming hourly ECMWF WAM wave and ECMWF IFS weather forecasts for a manually selected allowlisted coast area. The client sends only the area ID; fixed representative offshore query points are mapped by the server. GPS and reporter/report/catch data are never sent to Open-Meteo. The response includes model/provider attribution, source availability, checked time, and UTC forecast-valid timestamps; the UI displays time in `Africa/Nairobi` and clearly labels this as coarse model guidance, not a measurement, KMD forecast, navigation aid, or safety alert. A partial model failure leaves the other source visible; if both fail, the endpoint returns `503 COASTAL_BRIEF_UNAVAILABLE`. Missing values remain null. See [Coastal Brief API v1](coastal-brief-v1.md) for wire types, variables/units, fixed area points, cache, licensing, and limitations. This non-commercial demo approval is not production/commercial source approval.

`GET /api/v1/reviewer/coastal-brief` is a separate exact-reviewer-role endpoint for the reviewer map. It queries the same four fixed coarse areas server-side and returns per-area available/unavailable states, up to six hourly model values, checked/valid times, and attribution. It accepts no user coordinates or area input and never returns query/model grid coordinates or report data. The browser refreshes it every 30 minutes while the reviewer map is visible; provider caching remains 30 minutes. Forecasts are a separate context layer and do not affect the reviewer issue-grid counts, threshold, or layer status. This route is non-commercial-prototype-only and privately cached.

## Privacy and ownership

- A fisher sees only their own landings and sale details.
- The issue grid is aggregate-only and suppresses any cell with fewer than five distinct reporters.
- Unauthorized requests do not reveal whether another user's record exists.
- No route stores or serves photos: species suggestions forward the image and keep only the result.

The backend owner coordinates client-visible API changes with the frontend owner through this contract.
