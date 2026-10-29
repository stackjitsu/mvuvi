# Rewards pilot worker

## Bounded claim

Status: claimed — delegated rewards worker, phase one only.

Ownership: application-backend subtask in new `src/server/application/rewards/**`, `tests/unit/rewards/**`, `tests/fuzz-smoke/rewards/**`; planning in `docs/design/rewards-pilot.md`. No context ownership transfer. User delegation permits direct worker implementation. Shared task/plan/blocker files are intentionally left to orchestrator due to concurrent owners.

Acceptance: document approved pilot categories versus unapproved policy; provide isolated pure domain transitions and focused tests for integer/nonnegative balances, separate lifetime points/credits, human-only eligibility, award replay, redemption availability, reversals and exactly-once failed-redemption refunds. No routes, persistence, providers or UI integration.

References: AGENTS.md; goal; GLOSSARY.md; context map and architecture rules; product basis and scope matrix; ADRs 0001–0003; reviewer specification; testing contract; existing task state. Older goal/spec exclusions remain authoritative for Slices 1–2; this separate phase-one pilot is newly authorized, not retroactive scope completion.

Invariants: AI is never verification; never reward catch volume; no real catalogue/funding promise; no shared/reviewer/schema/navigation/locale edits; preserve dirty tree; no commits/deployment/external payouts. Dependencies: backend/reviewer coordination before integration; approved policy, funding, stock, fulfilment and authorization before real rewards.

Checks planned: focused Prettier, ESLint, TypeScript, unit and bounded property tests; record any unrelated full-tree failures separately. Expected evidence: exact paths, commands/results, limitations and next owner actions below.

## Phase-one handoff (2026-10-27)

Owned files: `docs/design/rewards-pilot.md`, `src/server/application/rewards/domain.ts`, `tests/unit/rewards/domain.test.ts`, `tests/fuzz-smoke/rewards/domain.test.ts`, this observation. The existing design and prototype were preserved; continued work added tests for policy-version/amount conflicts, badge loss on reversal, zero-dimension awards, overflow atomicity, separate variant stock and original prices, failed-redemption refunds, and property checks for unrecoverable spent-credit reversals. `refundFailed` documents its trusted confirmed-failure and intact-stock precondition. No production adapter, route, schema, UI, real stock or provider was created.

Checks run from repository root:

- `npx prettier --check docs/design/rewards-pilot.md .harness/observations/rewards-pilot-worker.md src/server/application/rewards/domain.ts tests/unit/rewards/domain.test.ts tests/fuzz-smoke/rewards/domain.test.ts` — pass.
- `npx eslint src/server/application/rewards/domain.ts tests/unit/rewards/domain.test.ts tests/fuzz-smoke/rewards/domain.test.ts` — pass.
- `npx vitest run tests/unit/rewards tests/fuzz-smoke/rewards` — pass, 2 files / 20 tests; bounded fast-check seeds 61203 and 61204, 200 runs each.
- `npx tsc --ignoreConfig --noEmit --skipLibCheck --strict --target es2022 --module esnext --moduleResolution bundler --esModuleInterop src/server/application/rewards/domain.ts tests/unit/rewards/domain.test.ts tests/fuzz-smoke/rewards/domain.test.ts` — pass, scoped compile. TypeScript 6 requires `--ignoreConfig` with explicit source paths; initial attempt without it returned TS5112. `npx tsc --noEmit --incremental false` timed out after 120 seconds during concurrent repository changes; no whole-project static pass is claimed.

Integration blockers and owners: backend/reviewer owners must agree current human-decision eligibility, identity, correction-group fencing and transaction semantics before wiring events; backend must provide durable append-only ledger, account-scoped idempotency, inventory/budget reservations and concurrency tests; product/funding owners must approve rates, thresholds, stock, prices, reversal and fulfilment rules; security must approve authorization, callback reconciliation and privacy. No DB/provider or production acceptance was exercised. Orchestrator owns shared goal/task/plan updates; no shared harness state was edited by this worker.
