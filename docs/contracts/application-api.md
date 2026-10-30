# Application API Contract

**Status:** Authentication routes and behavior accepted for MVUVI-01; reporting API contract accepted for MVUVI-02 on 2026-10-17. The beta classification result/retry fields were added on 2026-10-20 and remain subject to ML-team contract sign-off; the extension is additive and coordinated for MVUVI-04. Private location source and GPS-accuracy fields were added additively on 2026-10-26; browser GPS is opt-in and reporter-confirmed. Field observations, voluntary catch/sales records, reviewer queue, and human verification were added on 2026-10-27 as additive application boundaries. The append-only reviewer API and the reviewer-only aggregate issue-grid scope were approved on 2026-10-27. Production storage provider remains open.
**Owner:** Backend agent; frontend agent is the consumer and contract collaborator. MVUVI-02 payload decisions and the beta classification result/retry additions were reviewed with the frontend consumer.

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

Better Auth owns credential hashing, single-use verification/reset token lifecycle, and database-backed sessions. The `user.role` field is server-managed, defaults to `reporter`, and is not accepted as public signup input. There is no public reviewer/admin provisioning operation; reviewer access is provisioned with the administrative `reviewer:provision` command. The session user ID is the canonical reporter identity for persistence ownership checks.

Session tokens are carried only in server-managed cookies with `HttpOnly` and `SameSite=Lax`; production HTTPS also sets `Secure`. Browser code must not persist authentication secrets in local storage. Session cookies are not cached in client-readable data; protected server pages and future API handlers must resolve the session on the server and authorize the stored role.

Registration requires a name, a valid email address, and an 8–128 character password. Unverified accounts cannot sign in. Signup and password-reset responses avoid revealing whether an email address is already registered. Verification and reset tokens expire and may be consumed only once. Email delivery uses the configured SMTP adapter; local development defaults to MailDev at `127.0.0.1:1025`.

### Species hackathon demo (additive, local-only)

`POST /api/species/classify` accepts one multipart `image` for the reporter-only single-fish demo. It returns up to three candidate species synchronously, does not create a report or persist the photo, and is explicitly separate from waste-report classification/retry and human review. Photos are limited to 10 MiB JPEG/PNG/WebP. The upstream ML token remains server-side. See [`species-classification-demo-v1.md`](species-classification-demo-v1.md); this endpoint is not hosted/production-approved.

### Reporting

| `POST /api/v1/reports/{reportId}/corrections` | Create a new report linked to the immutable original. | Owning reporter |
| `POST /api/v1/reports/{reportId}/classification/retry` | Requeue one failed classification job without creating another report. Returns `202 Accepted` with the report representation. | Owning reporter |

### Field observations (additive)

`POST /api/v1/observations` accepts one multipart `observation` JSON part and an optional `photo` part. The JSON object has `kind` (`pollution`, `species_sighting`, `hazard`, or `other`), `observedAt` (RFC 3339 with offset), required confirmed `location`, optional `description` (1,000 code points), optional `speciesName` for a species sighting (required for that kind, 120 characters), and optional `severity` (`low`, `medium`, or `high`) only for pollution or hazards. The photo, when supplied, follows the report photo rules: JPEG/PNG/WebP, 10 MiB maximum, signature checked, private storage. The reporter sends a UUIDv4 `Idempotency-Key`; same-key same-content replay returns `200 OK` with `Idempotent-Replay: true`, and changed content returns `409 IDEMPOTENCY_CONFLICT`.

`GET /api/v1/observations` is owner-scoped, newest first, with `limit` (default 20, maximum 50) and opaque `cursor`. `GET /api/v1/observations/{observationId}/photo` is owner-scoped and private. Representations contain `kind`, `observedAt`, `submittedAt`, `description`, `speciesName`, `severity`, `location` (`latitude`, `longitude`, `confirmed`, `source`, `accuracyMeters`), nullable `photo.href`, and `submission.status: "submitted"`.

### Voluntary catch and sales records (additive)

`POST /api/v1/catches` accepts JSON with `occurredAt`, `speciesName` (120 characters), positive `quantity` (up to 3 decimals), `unit` (20 characters), optional non-negative integer `totalValueCents`, optional three-letter `currency` (default `KES`), optional `fishingArea` (120 characters), optional `notes` (1,000 code points), and optional confirmed `location`. It requires a UUIDv4 `Idempotency-Key` and follows the same replay/conflict rules as reports. `GET /api/v1/catches` is owner-scoped, ordered by `occurredAt` then ID, with `limit` and `cursor`. Catch records are voluntary economic inputs; they do not create a waste report or classification job.

### Reviewer queue and human verification (additive)

Reviewer access is managed through the trusted administrative `npm run reviewer:provision -- --user-id <opaque-id> --role reviewer|reporter --operator <id> --reason <text>` interface, which defaults to a read-only dry-run; only explicit `--apply` permits a role change. See the [canonical provisioning policy and limitation](reviewer-api.md#approved-amendments-authoritative-over-initial-proposal). Grant/revoke requires an existing verified account with the exact current `reporter` or `reviewer` role; same-role requests are explicit no-ops. Applying a change uses a transactional row lock and immutable audit. A reviewer grant replaces reporter privileges and is only for a dedicated verified staff account; revocation restores the reporter role. Before applying a grant, the trusted operator must independently confirm dedicated staff approval and record it in the reason: operator/reason are supplied audit assertions, not independently verified credentials or approvals. The CLI never creates or verifies accounts or automatically promotes personal reporters. Public signup never grants this role. Every reviewer route requires the exact verified `reviewer` role; reporter and unverified identities are rejected before report, storage, or review work.

The canonical reviewer wire contract is [`reviewer-api.md`](reviewer-api.md). `GET /api/v1/reviewer/reports` returns a private queue with `state=not_reviewed|verified|rejected|all` (default `not_reviewed`), `limit` (1–50, default 20), and an opaque cursor; ordering is oldest-first. `GET /api/v1/reviewer/reports/{reportId}` returns the report plus its current `ReviewSummary`. `GET /api/v1/reviewer/reports/{reportId}/photo`, `GET /api/v1/reviewer/reports/{reportId}/attempts`, and `GET /api/v1/reviewer/reports/{reportId}/events` are separate private bounded resources. `POST /api/v1/reviewer/reports/{reportId}/events` records one append-only human-review event and requires a UUIDv4 `Idempotency-Key`; an exact authorized retry returns the original event with `Idempotent-Replay: true`, while changed content or a stale `expectedRevision` returns a stable conflict. Human classification, decisions, and AI suggestions remain separate; prior events are never rewritten.

`GET /api/v1/reports/{reportId}/review` returns the owning reporter's current [`ReviewSummary`](reviewer-api.md#exact-exported-wire-types) directly, without an envelope or history. Its top-level `state` (not `review.status`) is `not_reviewed`, `verified`, or `rejected`; the summary also contains the current human classification, decision, attribution, and `classificationChangedAfterDecision` as defined by the canonical type. Core report representations do not embed this summary. A review-service failure may return `503 REVIEW_SERVICE_UNAVAILABLE` without breaking the reporter's core report, photo, or classification requests. The former `POST /api/v1/reviewer/reports/{reportId}/reviews` writer is retired: it authenticates the exact verified reviewer first and then returns a private/no-store `410 REVIEW_ENDPOINT_RETIRED` without reading the body, redirecting, or touching report or storage state. Reporters see only their own reports and review summary.

`GET /api/v1/reviewer/issues/grid?fromMonth=YYYY-MM&toMonth=YYYY-MM` is a reviewer-only, aggregate-only map feed. Both inclusive month keys are evaluated in `Africa/Nairobi`; a query may span at most 12 calendar months. Waste layers are kept separate by the current `report_review_state` decision (`waste_verified`, `waste_pending`, `waste_rejected`), and field observations are separate by kind (`observation_pollution`, `observation_hazard`, `observation_species_sighting`, `observation_other`). Field observations are reporter-submitted and unreviewed; they are never represented as verified. Catch/sales records and AI predictions are excluded. The grid reads the current review projection, never the frozen legacy review archive or ML status.

Records are bucketed into 1 km Web Mercator cells and grouped by month and layer. A cell/layer/month is returned only if at least five distinct reporters contributed; suppression occurs before results are serialized and is applied independently to every layer. The response contains `cellId`, coarse cell `bounds`, `month`, `layer`, `reportCount`, and `distinctReporterCount`. It never includes report IDs, reporter IDs, descriptions, photos, or precise reporter coordinates. Counts are submission counts, not deduplicated incidents or resolved events. Empty/suppressed cells are omitted.

### Coastal forecast brief (additive, reporter-only)

`GET /api/v1/coastal-brief?area=mombasa|kilifi|kwale|lamu` returns up to six upcoming hourly ECMWF WAM wave and ECMWF IFS weather forecasts for a manually selected allowlisted coast area. The client sends only the area ID; fixed representative offshore query points are mapped by the server. GPS and reporter/report/catch data are never sent to Open-Meteo. The response includes model/provider attribution, source availability, checked time, and UTC forecast-valid timestamps; the UI displays time in `Africa/Nairobi` and clearly labels this as coarse model guidance, not a measurement, KMD forecast, navigation aid, or safety alert. A partial model failure leaves the other source visible; if both fail, the endpoint returns `503 COASTAL_BRIEF_UNAVAILABLE`. Missing values remain null. See [Coastal Brief API v1](coastal-brief-v1.md) for wire types, variables/units, fixed area points, cache, licensing, and limitations. This non-commercial demo approval is not production/commercial source approval.

`GET /api/v1/reviewer/coastal-brief` is a separate exact-reviewer-role endpoint for the reviewer map. It queries the same four fixed coarse areas server-side and returns per-area available/unavailable states, up to six hourly model values, checked/valid times, and attribution. It accepts no user coordinates or area input and never returns query/model grid coordinates or report data. The browser refreshes it every 30 minutes while the reviewer map is visible; provider caching remains 30 minutes. Forecasts are a separate context layer and do not affect the reviewer issue-grid counts, threshold, or layer status. This route is non-commercial-prototype-only and privately cached.

## Submission semantics

- Create and correction requests use `multipart/form-data` with one `photo` part and one `report` part containing JSON. The JSON object has `observedAt` (RFC 3339 timestamp with an explicit offset), `location` (`latitude`, `longitude`, and `confirmed: true`, with optional `source` and `accuracyMeters`), and optional `description`. Coordinates are WGS84 decimal degrees; latitude is in `[-90, 90]` and longitude in `[-180, 180]`. Supported sources are `manual_entry` and `browser_geolocation`; omitted source is treated as `manual_entry` for older clients. GPS accuracy is nullable and, when present, is a non-negative distance in meters.
- The photo must be a JPEG, PNG, or WebP, at most 10 MiB (10,485,760 bytes). The server checks the file signature and records the detected media type; this slice does not re-encode images. Description is optional and limited to 1,000 Unicode code points; blank text is normalized to `null`.
- Observation time is normalized to UTC and stored separately from server-assigned `submittedAt`. Location is accepted only when the reporter explicitly confirms the coordinates. The PWA may request a one-time browser geolocation only after a reporter action; it displays the estimated accuracy, allows coordinate edits, and still requires explicit confirmation. The app does not extract EXIF location. MapLibre/Stadia correction is opt-in; no provider request occurs before the user opens the map, and only the IP address and viewed map area are shared with Stadia. Source and GPS accuracy are private report metadata and are never sent to the ML service.
- The client sends a UUIDv4 in the `Idempotency-Key` header. Keys are unique per reporter and retained with the report. A same-key, same-content replay returns the original report with `200 OK` and `Idempotent-Replay: true`; reuse with different normalized metadata or photo bytes returns `409 Conflict`. For compatibility with reports accepted before location provenance was added, the canonical request hash adds source/accuracy only for browser-geolocation submissions; omitted/manual provenance retains the legacy hash shape.
- A newly accepted submission returns `201 Created` with `Location: /api/v1/reports/{reportId}` and a report representation containing its stable ID, observation/submission times, description, precise location including `source` and nullable `accuracyMeters`, private same-origin `photo.href`, `correctionOf` (null for an original), and `classification.status: "queued"`. Submission is represented as `submission.status: "submitted"`; classification status is an independent field. No review object is embedded in the report representation; human review is retrieved independently through the owner-only summary endpoint above, initially with top-level `state: "not_reviewed"`.
- The `classification` object inside report representations follows the single adopted definition in the "Classification result and retry semantics (MVUVI-04)" section below; submission returns the initial `classification.status: "queued"` state and never blocks on a result.
- A retry request for a failed job resets that job to `queued` with a fresh attempt budget, preserves all prior attempt rows, and returns `409 CLASSIFICATION_RETRY_UNAVAILABLE` when the job is not in `failed`.
- `GET /api/v1/reports` accepts `limit` (default 20, maximum 50) and opaque `cursor`; ordering is newest first by `submittedAt`, then report ID. It returns `{ "items": [...], "nextCursor": string | null }` and no total count.
- List, detail, correction, and photo queries are scoped to the authenticated reporter's user ID. A missing report and a report owned by someone else return the same `404` response. The photo URL is a same-origin authenticated route, never a public object URL or storage key; it returns `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.
- Validation errors use `{ "error": { "code": string, "message": string, "fieldErrors"?: Record<string, string[]> } }`. Use `401` for no session, `403` for a non-reporter role, `413` for an oversized photo, `415` for an unsupported image type, `422` for other invalid fields, `404` for missing/non-owned reports, and `409` for idempotency conflicts.
- The backend writes the private photo first, then creates the report and its queued classification-job record in one PostgreSQL transaction. It responds only after both the file write and transaction succeed. If the database transaction fails, it attempts to remove the unreferenced photo. The development implementation may use a private filesystem adapter outside `public/`; production must supply a durable private object-storage adapter before hosted acceptance.
- A correction uses the same multipart payload and a fresh idempotency key. It creates a new report with `correctionOf` pointing to the original; it never edits or deletes the original report, photo, or classification history. The correction must be submitted by the owner of the original.
- Input validation failures identify the invalid field and leave any local draft intact.
- A transient ML failure never rolls back or deletes a successfully submitted report.

## Classification result and retry semantics (MVUVI-04)

- Report submission remains independent of classification: create returns the existing `submission.status: "submitted"` and `classification.status: "queued"` representation after the report, private photo, and durable classification job are accepted. It never waits for inference.
- The adopted `classification` object is `{ status, attempts, suggestion, lastError, retryAvailable }` — this one statement is the wire shape; other sections reference it rather than restate it. `status` remains one of `queued`, `processing`, `result_ready`, `needs_review`, or `failed`, and classification output is always an AI suggestion, not a human verification state. `classification.attempts` records the number of persisted attempts. `classification.suggestion` is null until a result exists; when present it contains `outcome` (`completed`, `needs_review`, or `no_match`), `labels` (per-detection `label`, numeric `score`, explicit `scoreSemantics`, and `detectionCount`), `model` (`id`, `name`, `version`), `contractVersion`, `processedAt`, and `durationMs`. `lastError` is `{ code, message, retryable }` for a failed attempt and may expose a stable safe `lastError.code`; raw provider errors, credentials, and image bytes are never returned. `classification.retryAvailable` is computed by the backend, is true only while the classification status is `failed`, and controls whether the reporter is offered a retry.
- Labels and scores are opaque ML-owned values and are per-detection model confidence, as defined in `docs/contracts/ml-classification-v1.md`; the API never presents them as calibrated probabilities or as human verification. A `needs_review` classification is an AI outcome, not a human decision. The UI must not call a score confidence, convert it to a percentage, rank it, or apply thresholds without agreed score semantics.
- Recovery: a worker that dies after claiming leaves the job `processing`; once the processing claim lease expires, the next worker automatically requeues it with all attempt history preserved. The interrupted attempt row stays open and is marked `CLAIM_LEASE_EXPIRED`, and the resumed attempt keeps monotonic attempt numbering. Retry semantics are unchanged: the singular `POST /api/v1/reports/{reportId}/classification/retry` remains the only manual door back to `queued`, with `202 Accepted` after durable requeue and `409 CLASSIFICATION_RETRY_UNAVAILABLE` otherwise.
- `POST /api/v1/reports/{reportId}/classification/retry` is reporter-owner-only and operates on the existing job lineage. It returns the report representation after durable retry acceptance (`202 Accepted`). A retry while work is already queued or processing returns the current representation without creating/resetting another job. A terminal state that does not allow retry returns a stable conflict response. Retry requests never modify the submitted report or photo and never erase attempt history.
- Deterministic mock results and error codes exercise this shape. Mock taxonomy, model identifiers, and score semantics are fixture-only and do not assert compatibility with the separate ML service.

## State model

Submission is immutable after acceptance. Classification lifecycle is independent:

`queued → processing → result_ready | needs_review | failed`

A retryable failure returns the job to `queued` with a future `nextAttemptAt` while preserving its attempt history. A permanent failure, or exhaustion of the attempt budget, sets `failed` and exposes the last error and manual retry availability.

The API exposes classification attempts/results as AI suggestions. Human review state (`not_reviewed`, `verified`, `rejected`) and any reviewer-entered classification are independent and append-only.

## Privacy and ownership

- Reporter history is scoped to the authenticated reporter.
- Exact coordinates and photo access are limited to the reporter and authorized reviewers.
- Unauthorized requests do not reveal whether another user's report exists.
- Photos are stored privately; any browser access mechanism must be time-limited and authorization-checked.

## Deferred contract decisions

- Production object-storage provider and adapter configuration remain open; local development storage does not satisfy hosted acceptance.
- ML request/response transport, labels, score calibration, uncertainty policy, retryability mapping, and authentication remain coordinated with the separate ML team in `docs/contracts/ml-classification-v1.md`. The beta transport, result shape, and error vocabulary are implemented provisionally. The MVUVI-04 application representation is additive and does not finalize that external contract.
- Reviewer response fields and authorization policy are defined above and are append-only.

These implementation decisions do not weaken the approved product behavior or privacy rules. The backend owner coordinates client-visible API changes with the frontend owner through this contract.
