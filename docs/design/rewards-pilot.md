# Rewards pilot — phase-one domain proposal

Status: pilot direction authorized by user; detailed policy below is **proposed**, not approved. This is not Slice 1/2 completion or a promise of redeemable value. Existing goal/product-basis exclusions remain unchanged pending orchestrator reconciliation.

## Confirmed scope and explicit unknowns

The user approved lifetime participation points and badges **plus separate spendable credits**, with intended redemption categories airtime, vouchers, T-shirts and wristbands. No sponsor, budget, earning rate, price, stock, denomination, provider, delivery date or conversion rate is confirmed. Never imply points are cash, badges guarantee benefits, or rewards are currently available. Never reward fishing volume, catch size or species predictions.

Phase one is a standalone backend-domain simulation and tests. No API, wallet table, migration, UI, navigation, payout integration or real catalogue is introduced. `RewardsSimulation` owns only ephemeral per-instance state: it is explicitly NOT production persistence. Its methods are trusted domain operations, not callable authorization boundaries.

## Proposed units, eligibility and badges

- Points are non-spendable lifetime eligible participation totals. Redemption and refunds never change points. Correcting an invalid award subtracts its original points; therefore “lifetime” means net valid earned participation, not an irrevocable historical gross total. Keep gross earned/reversed history in the future ledger.
- Credits are a separate nonnegative integer unit, not a currency or a point conversion. Earning both uses an explicit versioned policy; no default rates are supplied. Zero in either award dimension is allowed. Redemption prices must be positive safe integers. Fractional, negative, NaN, infinite and overflow values are rejected.
- Proposed eligibility is a submitted report with a current, authorized **human verified** decision. Submission acceptance, AI confidence, needs-review state, fish demo output and human classification without verification do not qualify. The adapter must load the report owner and authoritative current decision; never trust client-supplied `source` or `verification`. The simulation's input is not proof of authority.
- Award at most once per report and participation reason. The simulation supports only one reason, verified participation. Exact replays do nothing; changed decision/policy/amount under the same report conflicts. Re-verification and a new policy version cannot create another award. A reversed award cannot be replayed back into existence.
- Linked corrections and duplicate observations need a canonical eligibility group and anti-abuse review before integration; distinct report IDs in the simulation do not detect real-world duplicates. No automatic awards for merely increasing submission count.
- Badge IDs and positive point thresholds are supplied as configuration, with no approved names/thresholds. Proposed badges derive from net valid lifetime points and can disappear after a reversal; redemptions cannot remove them. Versioned badge rules, revocation explanations, caps and any non-point criteria need product approval.

## Awards, reversals and audit

Production needs append-only award, reversal, debit and refund entries with account, report/decision references, policy version, actor, reason, server timestamp, operation ID and correlation ID. Never edit history to hide a correction. The prototype retains original amounts and reversal flags but is **not** that audit ledger.

Proposed full reversal removes the original points and credits once. If credits were spent and the balance cannot cover the full reversal, simulation rejects atomically with `REVERSAL_REQUIRES_RESOLUTION`. Production must freeze further redemption for unresolved invalid awards and queue an authorized resolution; do not silently forgive, create a negative spendable balance, or erase points while pretending recovery succeeded. Debt offsets, partial recovery, restoration after appeals and who bears fulfilled-reward losses are open decisions. This freeze/resolution workflow is not implemented. Repeated successful reversals are no-ops.

## Redemption, inventory and collection

- Each selectable variant is its own stock bucket and fixed credit price. T-shirts require approved size/color choices; wristbands require approved size/style choices. Airtime/vouchers require explicit provider/denomination/terms. None are seeded as real products. IDs in tests are synthetic.
- One redemption reserves one unit. Unknown/disabled variants, exhausted stock, insufficient balance and all real-mode variants are rejected. Different variants under a reused redemption ID conflict. Replaying a reserved, fulfilled or refunded request never debits again. Catalogue edits must not rewrite the original reserved price.
- A production transaction must atomically authorize account, verify current eligibility/freeze state, check and decrement available stock and credits, reserve the budget liability, insert debit/reservation and claim the account-scoped idempotency key. Use database uniqueness plus serializable/locked or conditional updates and retries; in-process checks cannot prevent multi-process overspend/overselling.
- Snapshot product, variant, price, policy and fulfilment terms with the reservation. Collection proposals: an approved collection site/window, single-use opaque collection code, authorized handover confirmation and no silent substitutions. Phone number/operator for airtime and recipient details are collected only when needed with consent. Collection sites, shipping, costs, expiry, no-shows and substitutions are unapproved. Prototype stores none of that personal data.
- Proposed state machine: reserved → fulfilled OR refunded. Fulfilled cannot later be marked failed; refunds require a confirmed failure/cancellation while still reserved. A refund returns the original debit and releases exactly one reserved unit once. Retry with the same redemption ID cannot reserve again after refund; a new request needs a new ID.
- Timeout is **not** confirmed failure: reconcile ambiguous provider outcomes before refunding or resending. Durable outbox/provider idempotency, signed callbacks, terminal-state compare-and-set and reconciliation are required before payouts. A completed payout must not also receive a credit refund. Damaged/missing physical stock must be quarantined separately instead of returned to available stock. The simulation assumes an unfulfilled reservation with intact stock and contains no provider calls.

## Privacy, roles and environment separation

Wallets, ledger entries and redemptions are owner-private; no public leaderboard or report/coordinate exposure. Public signup remains reporter-only. Reviewer authorization to verify reports must not implicitly confer reward pricing, credit adjustment or fulfilment power. Define least-privilege administrative/fulfilment roles and audited commands with the backend/security owners. Derive owner from session; enforce ownership on every lookup/mutation, CSRF protections, rate limits and replay boundaries. Fulfilment staff receive only necessary collection data, not report photos or precise locations. No private wallet API caching or account-independent offline wallet state.

Demo catalogue must be visibly “Simulation — no real reward or payout”; synthetic balances and stock are never mixed with live records or convertible later by default. Real catalogue is disabled in this module even if a caller marks a variant real. No production feature switch or payout credentials exist here.

## Budget and release decisions

Real launch is blocked pending named funding owner, documented committed funding and liability ceiling, confirmed procurement/stock, approved prices/rates/caps/expiry, provider terms, fees, reconciliation process, abuse policy and supported community collection plan. Reserve budget atomically alongside stock and credits; pause earning or redemption according to explicitly approved rules when funding is exhausted. Do not display unfunded promises while these decisions remain open.

Backend/reviewer owners must agree an eligibility event/read contract with decision ordering, stale-event fencing, ownership and correction groups. Backend must design durable ledger/inventory/budget schema and transactional tests. Product must approve eligibility/rates/badges/reversals/expiry and funding. Security must approve roles, audit/PII retention and provider callbacks. Frontend/locale owners then design bilingual demo/live disclosures and private wallet screens. These are dependencies, not implemented integrations.

## Phase-one evidence boundary

Dedicated unit/property tests cover numeric validity, award idempotency, separate balances, insufficient credit, human-only eligibility, variant availability, safe reversal and repeated refunds. They establish single-instance domain behavior, not database concurrency, authenticated API isolation, crash recovery, funding, real inventory or fulfilment acceptance. See `.harness/observations/rewards-pilot-worker.md` for exact checks and handoff.
