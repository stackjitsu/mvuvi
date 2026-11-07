# Current authority

Read .harness/START-HERE.md, docs/handoffs/next-phase/13-coastal-site-pilot.md, the current concept and defence pack. Then briefs 12, 11 and 10 apply where compatible. Keep one app writer, current claimed work and dirty files intact. No worker starts from this documentation. Waste Wokwi is explicitly later work; existing species/weight availability needs evidence linkage, not another implementation restart.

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

The common validation vocabulary is `format`, `lint`, `static`, `unit`, `contract`, `fuzz-smoke`, and `fuzz-full`. The manifest is `active` with a `configured` validation adapter; executable mappings do not imply the current checks or device acceptance have passed. Run checks according to `docs/testing/testing-contract.md`; do not treat an unconfigured adapter as a pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## BMU manual alignment

Read docs/handoffs/next-phase/09-bmu-manual-alignment.md before new work. Support BMU-led co-management: capture agreed trip/effort context and officer attribution; output a nonfinancial landing/weighing slip; retain late-entry provenance and reviewable period exports. Do not infer payments, stock status or legal compliance. Keep fisher sales, BMU funds and Mvuvi revenue separate. Training amounts are not local rates/baselines. Existing task evidence remains historical; current pending-task requirements include the manual alignment.
