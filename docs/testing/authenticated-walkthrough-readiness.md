# Authenticated walkthrough readiness (MVUVI-17)

Status: preparation complete on 2026-10-25; **genuine walkthrough blocked, not executed**.

## Evidence and source freshness

- Read-only `git fetch origin` succeeded on 2026-10-25 (inventory recorded at 11:08 UTC). `origin/main` remains exactly `a5ea5c2f1a579ef81b8331a2e18c164665fba384`, committed 2026-10-24 19:06:11 +03:00. Pre-checkpoint main `d7180d7` is ahead 5, behind 0. No merge or push.
- Mvuvi worktrees: main; security branch `security/next-16.4.3` at `ccc9744`; stale/prunable detached ML-review registration at `a2534f7` (not pruned). No email branch/worktree is registered. No worktree contents outside this checkout were inspected.
- Local/all-ref commit subjects and narrowly scoped README, harness, contracts, ADRs and issue05 contain historical auth/MailDev evidence and references to a separate email owner, **not an identifiable current email-owner handoff**. No new email implementation/handoff is evident in fetched main. Missing evidence does not prove an unpublished implementation does not exist. No owner was contacted and no coordination is claimed. Unrelated assistant sessions were not inspected or touched.
- Available: Node 26.1.0, npm 11.13.0, `psql`, `pg_isready`, project-local MailDev executable and existing Playwright dependencies. `postgres`, `initdb`, `pg_ctl`, Docker, Podman and global MailDev are not on PATH. Client availability is not a running database. No database was contacted.
- Passive listener inventory found no listeners on 3000, 1025, 1080, 5432, 3107, 3108 or 3109. This is a point-in-time check, not a reservation. No service was started; no project env/credentials were read.

## What existing checks do and do not prove

`tests/auth/reporter-authentication.test.ts` exercises the application auth route seam with Better Auth memory storage and captured email callbacks. The opt-in PostgreSQL auth integration covers persisted signup/verification/sessions/reset/revocation/sign-out but captures messages in memory: it is not SMTP delivery or browser acceptance. It mutates and cleans generated accounts and must not be opted into an unapproved database.

`tests/browser/reporter.spec.ts` uses API fixtures, including registration, rejected sign-in, recovery requests and report acceptance. Workers are blocked. It does not consume genuine verification/reset links, establish a real session, or verify the authenticated dashboard/sign-out. The separate offline suite enables the actual production worker but uses remembered synthetic IDs, denied private documents and labeled API/photo probes, not authenticated backend responses.

Reuse MVUVI-16's stable 8 original + 6 offline browser passes and isolated production build evidence (`.harness/tasks.json`, README, ephemeral `/tmp/mvuvi-16/result.md`); no fresh browser run is claimed by MVUVI-17. Node 26 local Chromium emulation is not hosted Node 22, Android hardware, iPhone Safari or installation acceptance. Old real PostgreSQL/SMTP smoke evidence is historical, not a current-environment walkthrough.

## Required permission and owner handoff before starting

Orchestrator/user owns the next decision; backend and email owners confirm readiness together.

1. Identify the separate email owner and supply their reviewed branch/commit or durable handoff. Confirm verification/reset delivery, trusted callback origin/link destinations, expiry/single-use behavior, failures, and English/Kiswahili email scope. Current issue05 still records English-only server emails. Do not infer that client language selection localizes email.
2. Explicitly authorize a named **disposable** PostgreSQL target and private photo directory/storage, synthetic accounts/reports, local loopback SMTP inbox, process startup, schema preparation if needed, and scoped cleanup. No current project/default database is implicitly disposable. This task authorizes none of those operations. If local server tools are unavailable, agree on a disposable runtime first; do not silently fall back to external Neon.
3. Have the authorized owner supply a fresh isolated environment without reading/copying the checkout's real `.env`. Confirm common app/worker database, loopback bind addresses and consistent auth origin. Use `ML_MODE=mock` only. Existing `npm run worker`/`ops:seed` scripts explicitly load `.env`; do not use them unchanged for an isolated acceptance run. Any approved migration/setup/worker invocation needs its own reviewed env-safe command.
4. Agree on unique synthetic identities/photo/coordinates, a fresh browser profile, evidence redaction and cleanup ownership. Verification/reset URLs, passwords, cookies and storage-state files must not enter durable evidence. Report deletion restrictions mean cleanup must be child-first and restricted to run-owned records/files, never a broad seed/reset operation.

## Walkthrough checklist after permission (not results)

Use real browser-to-application requests, no auth/report API fixtures; only ML is deterministic. Record English and Kiswahili separately and distinguish UI language from email language.

| Flow | Required observable evidence |
| --- | --- |
| Registration | Validate fields; create a uniquely named reporter only; unverified sign-in refused; generic duplicate-signup response. |
| Verification | Receive message in authorized local inbox; verify trusted link target, consume genuine token, then sign in. Local SMTP capture is not hosted delivery. |
| Reset | Known/unknown requests remain generic; consume genuine reset link; old password and prior session rejected; new password works; token reuse refused. |
| Sign-in/dashboard | Valid session reaches protected dashboard; signed-out browser redirects; HttpOnly session cookie, no browser-local credentials. Do not record cookie values. |
| Report | Save account-bound synthetic draft/photo, offline reload and browser-process restart; reconnect does not auto-submit; explicit submission persists report/photo/job and shows submitted separately from queued/mock AI suggestion. Check history/detail/private photo and denial from a second disposable reporter, with no public access. |
| Sign-out | With unsent draft, cancel preserves session/draft; confirmed sign-out removes only that account's unsent drafts, revokes session and protects dashboard. Verify cross-tab/account isolation. |
| Finish | Record exact revision, runtime/origin, synthetic-vs-genuine boundaries, pass/fail/blockers and scoped cleanup counts, without secrets. |

Hosted HTTPS/real email/private-storage providers, actual-device installation/camera, GPS/map scope, fresh setup reproduction and live ML remain separate MVUVI-05/06 gates. No authenticated acceptance is established by this document.

**Next question:** Who owns the email changes, and can you provide their reviewed handoff/ref plus explicitly authorize a named disposable database, private photo location and loopback inbox for synthetic account/report creation and cleanup?
