# Reviewer acceptance — interrupted-session recovery

## Scope and status

2026-10-28 recovery validates the saved **local working tree**, based on `e52d4b6`, including the completed reviewer layout/navigation follow-ups. It is not a validation of upstream `f587684`, an authorization to merge, or a release approval.

Local reviewer implementation exists, but **MVUVI-07/08 remain blocked on real PostgreSQL and persisted-session acceptance**. No database target, role change, migration, merge, commit, push or deployment was authorized or executed during recovery. Concurrent rewards files were left untouched.

## Fresh local evidence

All commands ran with a minimal environment using `env -i`, explicit `PATH` and `HOME`, `npm_config_userconfig=/dev/null`, `DOTENV_CONFIG_PATH=/dev/null`, `RUN_POSTGRES_AUTH_INTEGRATION=0`, `RUN_POSTGRES_REVIEW_INTEGRATION=0` and `NEXT_TELEMETRY_DISABLED=1`.

| Check                                                                     | Result                                                                                      | Evidence                                   |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `npm run lint`                                                            | Passed, exit 0                                                                              | `/tmp/mvuvi-resume-lint.log`               |
| `npm run static`                                                          | TypeScript and Prisma schema validation passed, exit 0; no migration or database connection | `/tmp/mvuvi-resume-static.log`             |
| `node node_modules/vitest/vitest.mjs run --maxWorkers=1`                  | **280 passed, 9 skipped**, 45 passing / 4 skipped files, exit 0                             | `/tmp/mvuvi-resume-vitest.log`             |
| Isolated reviewer Playwright configuration                                | **9/9 passed**, 1.7 minutes, exit 0                                                         | `/tmp/mvuvi-resume-reviewer-browser.log`   |
| Current-tree fresh production build and real-service-worker offline suite | Fresh install/build succeeded; **6/6 passed**, 2.9 minutes, exit 0                          | `/tmp/mvuvi-resume-production-offline.log` |

The complete Vitest run includes unit, contract and both fuzz suites at their configured timeouts; worker concurrency was bounded, not assertions weakened. Skipped database suites do not establish persistence correctness.

### Reviewer browser boundaries

Command:

```sh
node node_modules/@playwright/test/cli.js test \
  --config=playwright.reviewer.config.ts \
  --output=/tmp/mvuvi-resume-reviewer-results
```

The launcher installed presentation fixtures only in its isolated temporary app. Tests cover queue filtering/pagination/empty and 401/403/503 states; failed-ML evidence; classification/decision independence and later-classification warnings; explicit confirmation; stale-revision text preservation; independent reporter-panel failure; and keyboard/responsive English/Kiswahili presentation at 390, 768 and 1440 pixels. Real, unmodified unauthenticated `/review` and report-detail pages redirect to sign-in.

Screenshots are under `/tmp/mvuvi-resume-reviewer-results/reviewer-synthetic-respons-d86b6-on-and-keyboard-screenshots/`. Orchestrator visually inspected English mobile detail, Kiswahili desktop detail and Kiswahili tablet queue. Hierarchy, readable controls, focus indication and lack of horizontal overflow were preserved. The blank synthetic photo and sample text are fixture content, **not proof of real private-photo rendering or authenticated database access**. The Next development indicator is test-host chrome, not intended product UI.

## Upstream integration blocker

The tracked `origin/main` is two commits ahead of local HEAD:

- `f450a87 feat: add private field inputs and human review`
- `f587684 fix: trust explicit local auth origins`

Read-only comparison found competing reviewer implementations, not merely unrelated additions:

1. **Same table name, incompatible meaning.** Upstream `ReportReview` maps individual decisions to `report_review`; the local implementation uses `report_review` as the current projection and `review_event` for append-only events. Applying both migrations without a reconciled schema/data-migration plan is unsafe.
2. **Overlapping queue/API and frontend modules.** Both change the reviewer queue endpoint, reviewer shell, identity, login redirect, locale messages and Prisma schema. Upstream introduces `/reviewer`; the approved local workbench uses `/review`.
3. **Different report payload/deployment assumptions.** Upstream adds inline `review` to the core report representation. The approved local contract intentionally isolates owner review summaries and avoids mandatory review-schema dependence in existing reporter queries.
4. **Different provisioning safety.** Upstream's CLI updates a verified account immediately from `--email`; the local approved contract requires default dry-run, explicit apply, operator/reason and atomic grant/revoke audit. Do not substitute or run the upstream CLI during integration.
5. **Other upstream work must be preserved deliberately.** Private observations/catch inputs and explicit trusted-auth-origin support are separate changes; resolving reviewer conflicts must not casually discard them or widen credential/origin rules.

No automatic pull/merge/stash/reset or conflict resolution was attempted. A later bounded integration should reconcile reviewer contracts/schema first in an isolated worktree, preserve unrelated upstream features and local rewards work, and rerun the acceptance gates. Do not apply the local migration to a target already using the competing upstream `report_review` definition.

## Remaining acceptance gates

- Explicitly authorize a **named disposable PostgreSQL database** and permitted migration/test operations before any connection, including a provisioning dry-run.
- Use `REVIEW_TEST_DATABASE_URL`, the disposable-name/acknowledgment guard and explicit review integration opt-in; never fall back to an application database.
- Establish migration, concurrency, exact replay, transaction rollback and immutable-event trigger behavior with real PostgreSQL. Six reviewer integration cases remain skipped.
- Separately authorize a dedicated verified staff account and audited role grant/revoke. Memory sessions and presentation fixtures do not prove persisted reviewer sessions.
- Resolve upstream schema/API overlap before integration or release.
- Hosted, physical-device, Safari, provider-domain, durable email/storage and real ML acceptance remain separate from local fixture/offline checks.

## Current-tree production/offline details

```sh
node node_modules/@playwright/test/cli.js test \
  --config=playwright.offline.config.ts --reporter=list \
  --output=/tmp/mvuvi-resume-offline-results
```

The existing launcher makes a fresh env-free temporary copy, runs official-registry `npm ci --ignore-scripts`, then invokes `next build` directly and starts the production app behind the fail-closed loopback boundary. This does **not** exercise `npm run build`'s extra Prisma-generation step. The network preload is disabled during build for Turbopack compiler IPC and enabled for runtime. No source/test assertions were changed.

All six real-service-worker desktop/mobile cases passed: offline document/private-navigation handling, account-scoped draft text/photo recovery, and cache exclusion for private documents/APIs/photos. Synthetic remembered-account and API fixtures do not establish persisted authentication. Build and tests completed at 08:28:52 UTC on 2026-10-28. After completion, no test listeners remained on ports 3108, 3109 or 3110, and both test tmux sessions had exited. Screenshots and exit/log evidence remain under `/tmp/mvuvi-resume-*`; transient artifacts are not guaranteed to survive another machine restart.

Prettier checks across source, tests, scripts, root configuration, reviewer contracts and recovery documentation passed (`/tmp/mvuvi-resume-format.log`); `git diff --check` also passed.

Historical baseline production/offline evidence remains in `docs/testing/production-offline-validation.md`; the run above supersedes that baseline for this saved local tree only, not for a future upstream merge.
