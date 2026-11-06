# MVUVI-NEXT-BASELINE-01 — application baseline evidence

Status: read-only baseline audit. No product source, schema, migration, test, package or ledger file was changed. No database was contacted, migrated, seeded or mutated. No secret value is recorded here.

- Task: `MVUVI-NEXT-BASELINE-01` (claimed by the orchestrator; application-owner audit)
- Repository: `/home/me/Documents/project/mvuvi`
- Branch / HEAD: `main` / `7c8903c810bc4955f3f3c6626c436582fbf6c049` (`fix: remove decorative elevation from remaining product surfaces`, 2026-11-06 13:31:16 +0300)
- Audit time: 2026-11-06, approximately 13:35–13:41 EAT
- Evidence logs: this directory (`format.log`, `lint.log`, `static.log`, `unit.log`, `contract.log`, `fuzz-smoke.log`, `fuzz-full.log`)

## 1. Scope and environment

This audit reproduces the current application checks and statically inspects the current landing, measurement, review, referral, storage, auth and reporting capabilities. It does **not** implement or fix anything. A production build was not run: `npm run build` is outside the seven-check manifest and there is no approved disposable database target in this environment; see §3.

| Item                              | Observed value                                                                                                                                                                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OS / kernel                       | Linux 7.2.10-arch1-1 x86_64                                                                                                                                                                                                                    |
| Node / npm                        | v26.1.0 / 11.13.0                                                                                                                                                                                                                              |
| Next.js                           | 16.4.3 (`package.json` dependency)                                                                                                                                                                                                             |
| Prisma                            | 7.10.x (`package.json`); schema provider `postgresql`                                                                                                                                                                                          |
| Git working tree at start         | ` M .harness/tasks.json` only (orchestrator's claim; diff is only `status: pending → claimed` and the `nextAction` text)                                                                                                                       |
| Git working tree at end           | ` M .harness/tasks.json` plus the new untracked evidence directory only; no product files changed                                                                                                                                              |
| Migrations                        | 16 migration directories; latest `20261106013000_unique_site_participant_reference`; `migration_lock.toml` provider `postgresql`                                                                                                               |
| Configured DB target (non-secret) | `postgresql://<redacted>@ep-noisy-boat-b59x4hdn-pooler.c-7.us-east-2.aws.neon.tech/neondb` (default port 5432) — a live Neon pooler; **not contacted**. `DATABASE_URL_UNPOOLED` is also present in `.env`; its value was not used or recorded. |
| Auth origin (non-secret)          | `http://localhost:3000` (loopback)                                                                                                                                                                                                             |
| Private media adapter             | Filesystem adapter (`src/server/application/reports/photo-storage.ts`); no hosted/object-storage adapter configured                                                                                                                            |
| Dev server                        | An existing `next-server` listener on `*:3000` was observed and left untouched. Nothing listens on `127.0.0.1:55432`.                                                                                                                          |

No `.env` secret or credential was printed, copied or stored. The DB target above shows only protocol, host, default port and database name; user/password/query are redacted.

## 2. Check results

Commands were run exactly as defined in `package.json` (`format` at line 27, `lint` 28, `static` 29, `unit` 30, `contract` 31, `fuzz-smoke` 32, `fuzz-full` 33). Durations are wall-clock milliseconds measured around each command.

| #   | Check      | Command              | Exit         | Result / counts                                                                                                                                                    | Duration  |
| --- | ---------- | -------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| 1   | format     | `npm run format`     | **1 (fail)** | `prisma format` succeeded and produced **no schema diff**; Prettier failed on **1 file**: `src/app/api/v1/ops/sites/[siteId]/surveys/[surveyId]/referral/route.ts` | 13,940 ms |
| 2   | lint       | `npm run lint`       | 0 (pass)     | ESLint exited 0 with no reported problems                                                                                                                          | 22,747 ms |
| 3   | static     | `npm run static`     | 0 (pass)     | `tsc --noEmit` produced no diagnostics; `prisma validate` reported the schema valid                                                                                | 11,201 ms |
| 4   | unit       | `npm run unit`       | 0 (pass)     | **46 passed / 1 skipped test files (47)**; **378 passed / 1 skipped tests (379)**                                                                                  | 14,567 ms |
| 5   | contract   | `npm run contract`   | 0 (pass)     | **7/7 test files passed**; **29/29 tests passed**                                                                                                                  | 4,905 ms  |
| 6   | fuzz-smoke | `npm run fuzz-smoke` | 0 (pass)     | **4/4 test files passed**; **6/6 tests passed**                                                                                                                    | 1,956 ms  |
| 7   | fuzz-full  | `npm run fuzz-full`  | 0 (pass)     | **3/3 test files passed**; **4/4 tests passed**; no timeout                                                                                                        | 9,813 ms  |

Summary: **6 of 7 configured checks pass; `format` fails on one Prettier file.**

### Format detail

- Before the command, `git status --porcelain prisma/schema.prisma` was empty (clean).
- `prisma format` printed `Formatted prisma/schema.prisma`, but `git status` and `git diff` after the command showed **no change** to `prisma/schema.prisma`. No revert was needed, and none was performed.
- Prettier's exact warning:
  `[warn] src/app/api/v1/ops/sites/[siteId]/surveys/[surveyId]/referral/route.ts`
  `[warn] Code style issues found in the above file. Run Prettier with --write to fix.`
- The failure was recorded and not fixed during the read-only audit.
- **Post-audit follow-up (6 November 2026):** the failure was fixed by running Prettier on the referral route. The change is formatting-only (line wrapping plus 20 trailing commas per `.prettierrc.json`; the TypeScript token stream is identical apart from trailing commas). Re-runs after the fix: `npm run format` exit 0, `npm run lint` exit 0, `npm run static` exit 0. The other six checks were already green and were unaffected. Blocker #2 below is resolved.

### Skipped unit test

The single skipped unit test is the PostgreSQL auth integration test:

- `tests/auth/reporter-authentication.integration.test.ts:12-15` skips unless `RUN_POSTGRES_AUTH_INTEGRATION=1`.
- `RUN_POSTGRES_AUTH_INTEGRATION` is not set in `.env`; the focused rerun reported `1 skipped`.
- The test would use `DATABASE_URL_UNPOOLED` (`:19-25`) only when explicitly enabled. **No database connection was made by this audit.**

## 3. DB / storage / network route and approvals

### Intended contract target

`docs/contracts/field-operations-v1.md:42-44` selects a dedicated Docker PostgreSQL test container `mvuvi-next-disposable` on loopback port `55432`, with the existing private filesystem adapter under its local-only loopback restriction. `docs/testing/field-operations-acceptance.md:20` names the expected database `127.0.0.1:55432/mvuvi_next_test` and requires `ALLOW_LOCAL_FIELD_OPS_DEMO=1` for seeding. `scripts/seed-field-ops-demo.ts:4-15` refuses any host/port/database other than `127.0.0.1:55432/mvuvi_next_test` and requires that flag.

### Actual environment

| Fact                                         | Result                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `docker`                                     | not installed                                                                                                                         |
| `podman`                                     | not installed                                                                                                                         |
| `pg_ctl` / `initdb` / `postgres`             | not installed                                                                                                                         |
| `psql` client                                | installed at `/usr/bin/psql`                                                                                                          |
| Listener on `127.0.0.1:55432`                | none; TCP connect refused                                                                                                             |
| Disposable `mvuvi-next-disposable` container | absent                                                                                                                                |
| Target approval                              | **none obtained**; `.harness/decisions/field-ops-v1.md` still lists the named test database and storage/HTTPS/LAN topology as pending |
| Live configured DB                           | Neon pooler `ep-noisy-boat-b59x4hdn-pooler.c-7.us-east-2.aws.neon.tech`, database `neondb`; deliberately not contacted                |

**No disposable DB target exists here, no target approval has been obtained, and no database was contacted or mutated.** No `prisma migrate`, `prisma db push`, `prisma db seed`, `prisma db execute`, seeding script or SQL statement was run. Migration evidence in this report is static inspection only: 16 migration directories, latest `20261106013000_unique_site_participant_reference` (`CREATE UNIQUE INDEX ... ON "landing_participant"("siteId","externalReference")`), provider `postgresql`.

### Storage route

- Runtime storage is the private filesystem adapter; the default root is the OS temporary directory unless `MVUVI_PRIVATE_PHOTO_DIR` is set (`src/server/application/reports/photo-storage.ts:172-176`).
- Storing under `public/` is rejected (`:177-186`).
- In production, local review filesystem storage requires an explicit private directory **and** a loopback `BETTER_AUTH_URL` (`:159-170`); otherwise it fails closed.
- No S3/blob/object-storage adapter or storage-provider environment key is configured. A source search found no hosted storage client in `src/server` or `src/app`; the only `Blob` uses are the ML adapter and image-analysis request body, not storage.

### Network route

- The dev server listens on `*:3000`, but the auth origin is `http://localhost:3000` and there is no TLS or tunnel configuration (`next.config.ts` is minimal).
- The loopback filesystem guard only accepts `http:` with host `localhost`, `127.0.0.1` or `[::1]` (`photo-storage.ts:195-206`). This exception is intentionally preserved, not weakened.

## 4. Phone / device readiness

**Not field-ready.** Recorded facts:

- `BETTER_AUTH_URL` is loopback (`http://localhost:3000`). A phone resolving `localhost` reaches itself, not the development machine; using the machine's LAN IP instead would not match the configured auth origin/cookies.
- No HTTPS/TLS endpoint and no tunnel are configured. The existing dev listener on `*:3000` does not make the auth/media route phone-reachable.
- Private media is stored on the local filesystem (default temp directory) and served through authenticated app routes. There is no hosted object storage or phone-reachable upload/download topology.
- Production local filesystem storage deliberately requires a loopback auth URL and an explicit private directory (`photo-storage.ts:159-170, 195-206`). That guard must remain until a supported deployed storage/network target is separately selected.
- The contract already states that the container/local adapter proves local schema/persistence only and is not hosted, phone-reachable, physical-device or field acceptance (`docs/contracts/field-operations-v1.md:44`; `docs/handoffs/next-phase/08-work-packages.md:68`).

Consequence: a phone cannot reach the local server or its private media. Phone/device acceptance is untested and blocked on a hosted HTTPS/storage topology. No Playwright/browser tests were run for this task.

## 5. Capability / gap inventory

### 5.1 Trip context

**Present**

- `Landing` stores occurred/recorded time, late flag, vessel type, vessel length, registration reference, crew size, gear type/count, fishing ground, ownership reference and duration (`prisma/schema.prisma:380-397`).
- Participant defaults for vessel/gear exist (`prisma/schema.prisma:365-370`) and are used to prefill the BMU form (`src/features/bmu/bmu-workspace.tsx:525-577`).
- The landing API validates site/participant scope (`src/app/api/v1/ops/sites/[siteId]/landings/route.ts:148-169`) and payload shape: 1–20 batches, non-negative finite weights, gross/tare/net consistency within 0.01, optional numeric bounds and optional text lengths (`:236-329`).
- The BMU UI labels length as metres and duration as hours (`src/features/bmu/bmu-workspace.tsx:529-538, 580-586`) and tells users to leave unknown values blank (`:509-513`).

**Gaps**

- **No explicit unit fields or unit enums.** Units are encoded only in column names (`vesselLengthM`, `durationHours`); the contract requires agreed field names _and units_ (`docs/contracts/field-operations-v1.md:54`; `docs/handoffs/next-phase/09-bmu-manual-alignment.md:31-36`).
- **No known/unknown/not-collected state.** Nullable columns conflate unknown, not collected, not applicable and omitted; there is no reason/status field. The UI's "leave blank" convention is not machine-readable completeness evidence.
- **No required/optional contract freeze.** Only `occurredAt`, participant and at least one batch are required; all vessel/crew/gear/grounds/duration fields are optional (`landings/route.ts:237-240, 272-313`).
- **`reportedLate` is client-supplied** (`landings/route.ts:271`) and is not derived or checked against `occurredAt` vs server `recordedAt`. Late-entry provenance is a boolean, not a source/history record.
- **No future/past occurrence-time policy** beyond `Date.parse` (`landings/route.ts:237, 337-339`).
- **Price/kg is not implemented in the app.** `LandingBatch` has `pricePerKgCents`, `currency`, `priceSource` and `priceObservedAt` (`prisma/schema.prisma:473-476`), but no non-generated route/UI writes them. The finance route accepts a total `saleAmountKes` only (`src/app/api/v1/landings/[landingId]/batches/[batchId]/finance/route.ts:86-100`). Optional price per kg with currency/source/time is required by `docs/handoffs/next-phase/09-bmu-manual-alignment.md:36` and `docs/contracts/field-operations-v1.md:54`.
- **Attribution is landing-level, not per responsibility.** There is no separate collector/weigher/checker field per batch; see §5.2.

### 5.2 Officer attribution

**Present**

- `Landing.recorderId` and `Landing.verifierId`; `LandingBatch.recordedById` (`prisma/schema.prisma:398-401, 471-472`).
- Capability strings `landing_attendant`, `landing_checker`, `environment_operator`, `environment_reviewer` are read from `SiteAssignment.capabilities` (`prisma/schema.prisma:336-346`) and mapped to workspace visibility (`src/server/auth/workspace-access.ts:19-25`).
- Route-level checks: landings GET/POST (`landings/route.ts:28-38, 148-158`), measurement ingress (`.../simulated-measurements/route.ts:16-26`), verification (`.../verify/route.ts:28-38`), survey list/upload (`.../surveys/route.ts:20-30, 75-82`), survey review (`.../review/route.ts:15-25`), referral prepare/export (`.../referral/route.ts:17-23, 69-75`).
- **Checker separation is enforced for landing verification**: the verifier must hold `landing_checker`, must not be the recorder, and the conditional update repeats `recorderId: { not: actor.userId }` (`.../verify/route.ts:32-38, 50-56, 65-78`). The list API's `canVerify` also hides self-verification (`landings/route.ts:94-97`).

**Gaps**

- **Attribution is not surfaced.** The BMU landing list response does not return `recorderId`, `verifierId` or `recordedById` (`landings/route.ts:39-68, 98-104`), and the landing card shows status but not who recorded/verified (`src/features/bmu/bmu-workspace.tsx:824-884`).
- **No separate weigher role.** A measurement submission overwrites `LandingBatch.recordedById` with the submitting attendant (`simulated-measurements/route.ts:105`); there is no distinct weigher/collector field, and no separation rule for who may submit a measurement.
- **Environmental review has no uploader/reviewer separation.** The review route checks only `environment_reviewer` (`review/route.ts:15-25`) and updates in place (`:45-53`); the same user who uploaded a survey can review it.
- **Capabilities are free-form strings** in a `String[]` (`prisma/schema.prisma:341`), not a database enum or validated vocabulary. The seed script defines the four demo strings (`scripts/seed-field-ops-demo.ts:17-46`).
- **No delegated-authority model** (delegation, validity, acting-on-behalf) despite the contract's "delegated authority as applicable" (`docs/handoffs/next-phase/09-bmu-manual-alignment.md:37`).

### 5.3 Nonfinancial weighing slip

**Absent.** A search across `src`, `prisma`, `tests` and `scripts` for `weighing slip` / `landing slip` returned **0 matches**. There is no slip model, route, generator, printable view or PDF/export. The BMU UI only renders a landing card (`src/features/bmu/bmu-workspace.tsx:824-1010`), and the landing APIs return JSON records/lists.

This is a required output: "Output a weighing slip that cannot imply payment" (`docs/handoffs/next-phase/01-application.md:21`), "nonfinancial output" (`docs/contracts/field-operations-v1.md:56`), terminology at `docs/handoffs/next-phase/09-bmu-manual-alignment.md:25`.

### 5.4 Period / quarterly reporting

**Present**

- A per-fisher, all-time finance summary is computed from every landing batch for the signed-in participant (`src/app/api/v1/landings/route.ts:13-88`): verified kg, recorded costs, received sales, net on complete catches, complete/incomplete counts.
- Per-batch finance can be saved by the owning fisher (`src/app/api/v1/landings/[landingId]/batches/[batchId]/finance/route.ts:42-64`).
- BMU landings are listed by site with batches (`.../sites/[siteId]/landings/route.ts:39-68`).

**Gaps**

- **No date/period filter and no quarterly summary/export.** Searches for `quarterly` and `period summary` returned 0 matches; the only `period`/`quarter` hits are weather, issue-grid privacy text and synthetic dashboard fixtures. The landings summary is all-time and per-fisher, not a BMU period report.
- **No per-fish-type period totals, completeness/price coverage, excluded-record disclosure or source-state filters.**
- **No prepared / internally reviewed / externally submitted states or attribution**; only a per-batch finance save and a referral JSON download exist. Required by `docs/handoffs/next-phase/09-bmu-manual-alignment.md:44-52` and `docs/contracts/field-operations-v1.md:56-58`.
- **No reporting capability** (secretary/reporting role) distinct from attendant/checker; only the four field capabilities above.
- **No estimated-value calculation from recorded price/kg**, because price/kg is unused (see §5.1). Missing price therefore cannot yet be disclosed as coverage.

### 5.5 Verification / correction history

**Present**

- `Landing.status` (`pending`/`verified`), `verifierId` and `revision` (`prisma/schema.prisma:400-403`).
- Optimistic revision check and conditional update prevent stale verification (`.../verify/route.ts:57-63, 65-78`).
- Measurement ingress is locked after verification (`.../simulated-measurements/route.ts:47-53`) and refuses a second weighting (`:80-90`).

**Gaps**

- **Verification overwrites state in place.** There is no verification event/history table, no correction/amendment route and no reason/audit record. `revision` is an optimistic-concurrency counter, not a history. The schema has no `LandingEvent`/`LandingVerification` model (model list: `prisma/schema.prisma:10-501`; migration tables: `prisma/migrations/20261105213719_bmu_landings/migration.sql`).
- The measurement error says "create a new correction instead" (`simulated-measurements/route.ts:86-89`), but **no correction route exists** in the ops route tree.
- Environmental review also overwrites `reviewStatus`/`reviewedById`/`reviewedAt`/`reviewSummary` and rejects re-review (`.../review/route.ts:45-59`); no review history/events.
- Contract requires corrections to "append/supersede with reasons" (`docs/contracts/field-operations-v1.md:11`) and correction history (`docs/handoffs/next-phase/09-bmu-manual-alignment.md:56`).

### 5.6 Measurement ingress

**Present**

- Session-authenticated actor plus per-site `landing_attendant` capability (`.../simulated-measurements/route.ts:14-26`).
- Batch must belong to the site and the landing must be `pending` (`:37-53`).
- `eventId` + SHA-256 of a canonical payload; same event/same payload returns `replay: true`; same event/different payload returns `MEASUREMENT_CONFLICT` (`:55-79`).
- Requires `unit: "kg"`, `stable: true`, `readingBasis: "gross_with_separate_tare"`, gross > tare, gross ≤ 1000; derives rounded net (`:133-161`).
- Source is forced to `simulated`; event ID is unique on `LandingBatch` (`:104`; `prisma/schema.prisma:469-470`).

**Gaps**

- **No raw event log.** Only the latest `eventId`/`eventPayloadHash` is stored on the batch; there is no event table, received-at timestamp, device ID, capture time, sequence, raw body or attempt history. The `simulated_measurement_events` migration only adds `eventPayloadHash` (`prisma/migrations/20261105223000_simulated_measurement_events/migration.sql:1-2`).
- **No connector/device authentication or station binding/expiry.** Device identity is not authenticated; a user session plus capability is the only trust. Extra fields such as `deviceId`, `capturedAt` and `sequence` are ignored by `parseReading` (`:133-161`).
- **No pending/unassigned event store** and no out-of-order handling.
- **Attribution is overwritten** (`recordedById`, `:105`) and there is no weigher/checker separation at measurement time.
- **No device-vs-simulator distinction** beyond the forced `simulated` source; the contract requires source/device scope from authenticated ingestion configuration (`docs/contracts/field-operations-v1.md:13-17`).

### 5.7 Referral external events

**Present**

- Survey upload with original bytes, SHA-256, capture/camera/observation fields and review state (`prisma/schema.prisma:415-443`; `.../surveys/route.ts:84-104`).
- Human review by `environment_reviewer`, with `reviewed`/`dismissed` and a summary (`.../review/route.ts:11-68`).
- Referral preparation by `environment_reviewer` for a `reviewed` survey only; one referral per survey; recipient category restricted to `site_partner`, `local_authority`, `environmental_agency` (`.../referral/route.ts:11, 17-52`).
- Export returns a JSON package with `status: "prepared_only_not_sent"` and no dispatch side effect (`.../referral/route.ts:83-114`).

**Gaps**

- **No attributed external-event types.** Searches for `sent_manual`, `acknowledged_external`, `action_reported` and `resolution_evidence_recorded` returned **0 matches**. There is no event model/table or route for them.
- **No recipient contact or verified contact reference.** `EnvironmentalReferral` stores only `recipientCategory`, `summary`, `preparedById`, `status` and `createdAt` (`prisma/schema.prisma:445-458`); the route explicitly says "not an unverified contact" (`.../referral/route.ts:25-26`).
- **No external timestamps, actor/channel/evidence/reference or revision/idempotency for external events.**
- **No rejected/unreviewed routing policy** beyond the hard `reviewStatus: "reviewed"` requirement (`.../referral/route.ts:32-36`); urgent/suspected-pollution routing is not modelled.
- Required minimum event types are specified at `docs/contracts/field-operations-v1.md:21-25`.

### 5.8 Architecture / testability

- Landing, verification, measurement and referral handlers contain inline Prisma queries and business logic: `landings/route.ts:2, 23-68, 148-223`; `verify/route.ts:28-78`; `simulated-measurements/route.ts:16-107`; `referral/route.ts:17-52, 69-106`. There is no application service/repository seam for these flows comparable to the existing reports/reviews modules.
- **No unit or contract test imports these ops route handlers.** `tests/unit` has no landing/referral/measurement route test; `tests/contracts` imports other routes only (e.g. coastal brief, species, image analysis, reviewer map). The browser spec mocks the ops endpoints instead of exercising them (`tests/browser/reporter.spec.ts:331-570`).
- The only workspace capability test covers `preferredWorkspace` selection, not capability enforcement (`tests/unit/workspace-access-policy.test.ts:1-20`).
- The PostgreSQL auth integration test is skipped unless explicitly enabled (`tests/auth/reporter-authentication.integration.test.ts:12-15`); no route-level integration suite exists for landing/referral flows.
- Consequence: replay/conflict handling, checker separation, cross-site denial and referral state rules currently have no automated route-level regression coverage.

## 6. Preserved work / no-mutation statement

- Initial `git status --porcelain` was ` M .harness/tasks.json`; final status is the same tracked modification plus the new untracked evidence directory. `git diff` shows only the orchestrator's claim (`status: pending → claimed` and the `nextAction` text). This audit did not edit it.
- `prisma/schema.prisma` was clean before `npm run format` and unchanged after it; no revert was required. No other file was reverted.
- No product source, Prisma schema/migration, package file, test, doc, `.harness/tasks.json`, `.harness/plan.md`, `.harness/blockers.md` or `.harness/observations` was modified.
- No database connection, migration, `db push`, seed, `db execute` or SQL mutation was performed. No live Neon target was contacted.
- No `.env` secret or credential was printed, copied or recorded; only the non-secret protocol/host/database target and loopback auth origin are noted above.
- The existing Next.js dev server on port 3000 was not killed, restarted or replaced; no second server was started. No Playwright/browser test was run.
- Files created: this `README.md` and the seven check logs in this directory. Scratch logs were kept under `/tmp/opencode/mvuvi-baseline/`.
- Post-audit follow-up changed only the formatting of `src/app/api/v1/ops/sites/[siteId]/surveys/[surveyId]/referral/route.ts`; no semantic change.

## 7. Blockers and next actions for NEXT-CONTRACTS

| #   | Blocker / gap                                                                                                                                                                                                                      | Evidence                                                                                   | Next action                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **No disposable DB target or approval.** Docker/podman/PostgreSQL server binaries absent; `127.0.0.1:55432` closed; contract target `mvuvi-next-disposable` does not exist; decision log still lists the named test DB as pending. | §3; `docs/contracts/field-operations-v1.md:42-44`; `.harness/decisions/field-ops-v1.md`    | Obtain explicit approval and provision the named disposable target (or an approved equivalent). Only then run migration/seed/persistence tests. Do not use the configured Neon URL. |
| 2   | ~~**`format` fails** on the referral route.~~ **Resolved** in the post-audit follow-up.                                                                                                                                            | §2; `format.log`                                                                           | Fixed by Prettier; `npm run format` now exits 0.                                                                                                                                    |
| 3   | **Phone/hosted media topology absent.** Loopback auth URL, local filesystem storage, no HTTPS/tunnel/object storage.                                                                                                               | §4; `photo-storage.ts:149-170, 195-206`; `docs/handoffs/next-phase/08-work-packages.md:68` | Select and approve a hosted HTTPS + private object-storage target. Keep the loopback exception unchanged until then; do not claim phone/field readiness.                            |
| 4   | **Contract decisions still open:** field names/units, unknown/not-collected states, required/optional context, checker separation policy (including synthetic demo), report filters/coverage/states, referral event/contact rules. | `.harness/decisions/field-ops-v1.md`; `docs/contracts/field-operations-v1.md:54-58`        | Freeze these in `MVUVI-NEXT-CONTRACTS-01` with both owners before landing/referral implementation.                                                                                  |
| 5   | **No weighing slip, correction history, period/quarterly export, or external referral events.**                                                                                                                                    | §5.3–5.7                                                                                   | Implement additively in `NEXT-LANDINGS` / `NEXT-REFERRALS` after the contract freezes the schema/output/state rules.                                                                |
| 6   | **Price/kg fields exist but are unused**; no price coverage or estimated value.                                                                                                                                                    | §5.1; `prisma/schema.prisma:473-476`                                                       | Decide in contracts whether price/kg is in scope; either wire it through the landing/finance flow with currency/source/time or explicitly defer it.                                 |
| 7   | **Attribution stored but not reviewable**; no weigher/checker separation beyond landing verification; environmental self-review allowed.                                                                                           | §5.2; `landings/route.ts:39-68`; `review/route.ts:15-25`                                   | Agree disclosure fields and separation rules; surface recorder/verifier/weigher in authorised APIs/UI and test denied self-actions.                                                 |
| 8   | **Ops route handlers have no route-level tests**; only mocked browser coverage.                                                                                                                                                    | §5.8; `tests/browser/reporter.spec.ts:331-570`                                             | Add integration tests against the disposable target for replay/conflict, cross-site denial, checker separation, referral state and correction history.                              |

**Overall baseline conclusion:** the existing application is runnable. Six of seven configured checks passed at audit time; after the formatting-only follow-up, all seven pass. The field-operations feature set is not contract-complete, not phone-reachable, not backed by a disposable database target, and not field-ready. This evidence is a starting point for `NEXT-CONTRACTS`, not acceptance of any landing, referral, reporting or device workflow.
