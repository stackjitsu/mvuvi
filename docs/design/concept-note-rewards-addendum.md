# Mvuvi Net — concept-note rewards methodology addendum

Status: user approved the implementation direction. Earning rates, credit prices, funding, stock, partners and live fulfilment remain unconfirmed. This Markdown addendum supplements `Concept Note Final.pdf`; it does not modify the PDF or claim that the feature is complete.

## Proposed replacement: Rewards and Sustainability

Mvuvi Net will implement a verification-based incentive mechanism comprising lifetime participation points, achievement badges, and separate redeemable reward credits. Eligible activities will initially include verified environmental reports, with cleanup participation and species observations introduced as appropriate verification procedures become available. AI outputs will assist review but will not independently authorize rewards.

Each eligible contribution will receive a uniquely recorded award to prevent duplicate allocation. Participation points will recognize valid contributions and will not decrease when credits are redeemed. Corrections to invalid awards will remain traceable. Badge criteria and earning rates will be configured through an approved, versioned participation policy.

Subject to confirmed funding and stock, users will redeem credits through a catalogue offering benefits such as airtime, vouchers, T-shirts, wristbands, safety equipment and training. Physical rewards will use stock-controlled variants and designated collection arrangements. An auditable transaction ledger, access controls, earning limits and refund procedures will support accountability and abuse prevention.

The sandbox prototype will demonstrate these workflows using clearly labelled demonstration rewards before live fulfilment is introduced. Demo balances and rewards will remain separate from live records. Rewards will not be linked to increased fishing volumes, catch size or sales volume.

## Specific implementation method

### 1. Establish eligibility and governance

Begin with waste reports supported by an authorized human verification decision. The backend must load the report owner and current decision from trusted application records. Submission acceptance or an AI prediction is insufficient. Review relevance, evidence and duplicate reports before awarding. Add cleanup attendance only when an authorized organizer can verify participation in a registered event, and species observations only when an appropriate review workflow exists.

Approve versioned earning rules, limits, badge criteria, appeals and reversal procedures before live awards. Reviewer permission does not automatically grant reward administration or fulfilment permission. Never require participants to approach hazards or collect dangerous waste to earn rewards.

### 2. Record points and credits separately

Maintain non-spendable participation points and separate spendable credits. Use an append-only ledger for grants, spending, refunds and corrections, with activity, policy, actor and timestamp references. Use a unique eligibility reference to prevent multiple awards for the same contribution. Group duplicate reports under a canonical eligible contribution rather than relying only on distinct report IDs.

Redemption does not reduce participation points. Invalid-award correction is a separate audited action. If an invalid award has already been spent, queue an authorized resolution and prevent further unsupported redemption rather than silently deleting history or creating a negative spendable balance.

### 3. Configure the catalogue and inventory

Catalogue records define item name, category, credit cost, availability, fulfilment terms and funding or stock source. T-shirt sizes and colours, and wristband variants, have separate stock counts. No prices, suppliers or stock quantities are assumed by this addendum. Real availability requires confirmed supply and budget; otherwise the item is explicitly a demonstration offering.

### 4. Process redemption transactionally

In one database transaction, authenticate ownership, check account restrictions and available credits, reserve the selected variant's stock and relevant budget, record the debit and create the redemption. Unique request keys and database concurrency controls prevent duplicate spending and overselling.

Physical fulfilment follows requested → ready for collection → collected, with defined cancellation/failure paths. Approved staff confirm collection through a single-use code. An eligible cancellation or confirmed failure refunds the original debit exactly once and releases usable reserved stock. Do not refund an ambiguous digital payout until its outcome has been reconciled.

### 5. Provide participant and management interfaces

The participant screen shows participation points, spendable credits, badges, transaction history, catalogue and redemption status. Pending review is not displayed as an earned reward. Explain eligibility outcomes and label all demonstration benefits clearly.

Role-gated management screens support policy configuration, inventory, catalogue availability, fulfilment, disputes and audited corrections. Participants can access only their own balances and redemptions. Fulfilment staff receive only necessary collection information, not private report photographs or precise observation locations.

### 6. Validate and evaluate

Test duplicate awards, unverified-report rejection, invalid numeric values, insufficient credits, last-item concurrency, repeated refunds, authorization, reversed decisions and crash/retry recovery. Pure domain tests alone do not establish production transaction safety.

Evaluate verified contribution rate, duplicate/rejection rate, redemption completion, fulfilment time, participant feedback and cost per verified contribution. Do not treat upload volume alone as success.

## Delivery sequence and acceptance gates

| Phase | Deliverable | Acceptance gate |
| --- | --- | --- |
| 1 — domain foundation | Isolated award/redemption rules, proposed policy and tests | Separate points/credits; human verification required; replay-safe transitions; no real payout |
| 2 — persistence and verification integration | Durable ledger, inventory, eligibility integration and authenticated APIs | Transaction/concurrency tests, owner isolation and audited reversals |
| 3 — sandbox experience | Rewards screen, demo catalogue, merchandise variants and simulated collection | Clear demo labelling, isolated demo records and end-to-end tests |
| 4 — funded pilot | Approved stock, earning rates, prices, collection sites and fulfilment roles | Named budget owner, confirmed supply, security review and reconciliation procedure |
| 5 — expanded activities | Verified cleanup and species contribution workflows | Appropriate evidence, verifier roles and abuse controls for each activity |

Phase one is underway separately; subsequent phases are planned, not completed. Existing reporting/reviewer work must be coordinated before shared schema or verification integration changes.

## Outstanding decisions

- Funding owner, committed budget and maximum reward liability.
- Merchandise quantities, sizes/colours, procurement and collection locations.
- Credit earning rates, catalogue prices, caps and badge thresholds.
- Appeals, correction, expiry, no-show and damaged-stock policies.
- Digital fulfilment providers and partner agreements, if used.
- Privacy retention and authorized reward-management roles.

Technical phase-one details and limitations: `docs/design/rewards-pilot.md`. Worker validation evidence: `.harness/observations/rewards-pilot-worker.md`.
