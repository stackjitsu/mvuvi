# Mvuvi Agent Rules

This project is an application-specific adoption of the reusable `../vibecoding-harness/` starter. The local goal, architecture, contracts, tasks, and validation configuration here are authoritative for Mvuvi; keep reusable starter improvements separate.

## Work loop

1. Read this file, `.harness/goal.md`, the relevant glossary terms, feature specification, and applicable ADRs.
2. Select the owning context and permitted paths from `docs/architecture/context-map.md`.
3. Claim a bounded task before editing. Include acceptance criteria, contract references, invariants, checks, dependencies, and expected evidence.
4. The orchestrator plans, delegates, reviews, and updates state. Context owners implement and validate within their assigned paths.
5. Coordinate every cross-context or ML-contract change with affected owners before implementation.
6. Preserve the distinctions between an accepted report, an AI classification suggestion, and a human verification decision.
7. Run applicable configured checks and record evidence. Missing adapters, coverage, or failing checks are blockers with an owner and next action.
8. Update `.harness/tasks.json`, `.harness/plan.md`, blockers, and observations before closing work.

## Mvuvi boundaries

- Reporter signup grants reporter access only; reviewer access is provisioned by an administrator.
- Reporters can see their own reports. Reviewer access is role-gated. Submitted reports and precise locations are not public in the first two slices.
- The backend owns application persistence and communication with the external ML service. The ML team owns its datasets, training, model evaluation, model versions, and inference service.
- Cross-team ML changes use `docs/contracts/ml-classification-v1.md`; do not infer the external service's labels, score semantics, input transfer method, or processing mode.
- Slice 1 covers reporter submission and AI suggestions. Human classification and verification are Slice 2.
- Keep offline drafts account-bound. Confirmed sign-out removes unsent local drafts; cancellation preserves them.

## Validation contract

The common validation vocabulary is `format`, `lint`, `static`, `unit`, `contract`, `fuzz-smoke`, and `fuzz-full`. The manifest remains `template` until every check has an executable project command and the context ownership is ready. Run checks according to `docs/testing/testing-contract.md`; do not treat an unconfigured adapter as a pass.
