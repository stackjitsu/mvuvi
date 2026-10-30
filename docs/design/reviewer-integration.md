# Reviewer reconciliation composition

This document records the reviewer reconciliation baseline; subsequent UI navigation changes are noted below.

Task: MVUVI-REVIEW-RECONCILE-01. Frontend composition adopts the approved local reviewer UI, not a redesign. The reviewer contract and append-only application module are coordinated with the backend owner; SQL/schema adoption is owned separately by the migration owner.

## Selected interface

- The canonical queue/evidence workflow uses `/review/queue` and `/review/[reportId]`, including independent AI attempts/history, reasoned human review form, explicit confirmation, revision conflicts, exact retry handling, and assessed-classification warning. `/review` is now a reviewer-protected overview, added in the later UI follow-up. The header uses the existing `MvuviMark`; upstream icon assets are unchanged.
- Queue and detail pages require verified exact reviewer identity before evidence rendering. `/reviewer` temporarily redirects to the overview at `/review`; `/reviewer/reports/[reportId]` awaits its Next page params and encodes the ID as one destination path segment. Neither redirect forwards legacy query parameters. Authorization remains at the canonical destination and APIs. The retired mutation endpoint is backend-owned and must return authenticated private 410, never redirect or invent a revision.
- Installed Next `page`, `route-groups`, and `redirect` references informed the page composition: route groups do not add URL segments, params are promises, and redirects throw outside catches.
- Auth form otherwise stays upstream, including `signInErrorMessage(result.error.code)` and original field/auth copy. After successful sign-in, session user must have `emailVerified === true` and exact `role === "reviewer"` to navigate to `/review`; all other successful identities navigate to `/dashboard`. UI routing never replaces server authorization.
- Reporter shell remains upstream unchanged. Shared navigation retains reports/new report/offline plus upstream observations/catches, and adds the local bilingual rewards-demo link using the existing shield icon.
- Reporter detail changes only by importing and mounting `OwnHumanReview`. It obtains the owner-only summary independently; panel errors do not replace submitted evidence, AI lifecycle, or core report requests. No history is added to reporter payloads.

## Issue-grid composition

The upstream `d96fb85` grid delta is composed alongside the reviewer workflow. `/review` is now the overview, `/review/queue` is the queue, and `/review/hotspots` is the primary reviewer issue-map route; `/reviewer/hotspots` is a redirect-only compatibility route. The static `hotspots` segment takes precedence over `/review/[reportId]`, so a report ID named `hotspots` cannot shadow it. The reviewer shell keeps responsive navigation for the overview, queue, aggregate map, and local response simulation. The locale switcher remains available; the reviewer ID remains visible only at desktop width. There is no competing `/reviewer` workbench.

The map consumes the reviewer-only aggregate issue-grid endpoint and the separate reviewer-only coastal-context endpoint. Waste layers use the current `report_review_state` projection; field-observation layers use their own kind and remain explicitly unreviewed. The browser receives only thresholded 1 km cells with coarse bounds/counts plus four fixed broad-area forecast briefs; the forecast never changes issue eligibility. The map now displays automatically as requested. Stadia receives the reviewer's IP and viewed map area; a visible disclosure states that no report payload is sent. A failed/offline tile load leaves the forecast summaries and aggregate cell list usable. Forecasts refresh every 30 minutes and issue aggregates every five minutes while visible. Sentinel/GEE imagery remains disconnected pending approved project/source access; an in-app page-session notice appears when a new current-month issue cell becomes eligible. No notification is sent outside the app.

## Locale resolution

Upstream field/auth keys and translations are retained. Canonical `reviewEnglish` and `reviewSwahili` are spread into their corresponding dictionaries. Exactly six overlapping labels are removed from the inline upstream dictionaries so canonical review copy owns them once:

| Key                       | Resolution                                    |
| ------------------------- | --------------------------------------------- |
| Review queue              | Canonical `Foleni ya uhakiki`                 |
| Human classification      | Canonical `Uainishaji wa binadamu`            |
| Human decision            | Canonical `Uamuzi wa binadamu`                |
| No reports in this queue. | Canonical `Hakuna taarifa katika foleni hii.` |
| Outcome                   | Shared meaning unchanged; canonical `Matokeo` |
| Reason                    | Shared meaning unchanged; canonical `Sababu`  |

All other upstream reviewer/field strings remain available for compatibility. Composition tests compare all canonical review translations and inspect inline dictionary ASTs for duplicate properties and reintroduced overlaps.

## Rewards preservation

All manifest-listed rewards-owned paths are copied byte-for-byte from the immutable local snapshot: feature source, protected reporter route, pure domain source, unit/fuzz tests, and both design documents. Harness observations are intentionally not copied or edited; their preservation belongs to the orchestrator. This remains an in-memory synthetic UI and isolated domain prototype, with no real earning, provider, wallet persistence, or fulfilment integration.

## Evidence and limits

`tests/unit/reviewer-composition.test.ts` covers safe redirects, verified exact-role successful sign-in routing, failed-auth no-session/no-navigation behavior, canonical locale composition, combined navigation, and isolated summary-panel mounting. Local presentation/rewards tests are retained. Reviewer browser launcher, synthetic fixture, spec, and config are copied unchanged: fixtures install only into the existing isolated temporary copy and never bypass product route authorization.

Persistent frontend validation logs and preservation fingerprints are recorded under the reconciliation workspace's `logs/`; `frontend-result.md` records the final check status. Browser gates are intentionally delegated to the orchestrator; no visual redesign, new browser acceptance, real database execution, migrations, service calls, or provisioning is claimed by this frontend task.

## Backend and migration decisions

### Archive, canonical state, and provenance

The upstream `report_review` table remains the frozen historical archive, represented by `LegacyReportReview`; its original enum, relations, indexes, keys, and request hashes are preserved. Neither committed upstream migration is rewritten. The canonical append-only module stores history in `review_event` and its current projection in `report_review_state` (`ReportReviewState`). Human classification, human decisions, submitted evidence, and AI processing remain distinct. Core reporter list/detail/create/correction/retry/photo/ML queries do not depend on review history or projection; reporters obtain their own current summary through the separate owner-only endpoint.

Internal event provenance distinguishes `canonical` from `legacy`. Canonical events require a native UUIDv4 idempotency key and request hash and have no legacy link. Imported events retain their historical IDs, reference the archive through unique `legacyReviewId = id`, and have null canonical keys/hashes; old command shapes are never assigned fabricated native replay semantics. A consistency trigger checks event JSON against scalar fields and imported actor, time, classification, reason, and outcome against the linked archive row. Event and provisioning-audit UPDATE/DELETE/TRUNCATE guards preserve append-only history. Historical imports do not manufacture provisioning audits.

### Atomic adoption and fail-closed mapping

The new additive migration explicitly begins a READ COMMITTED transaction, sets a bounded lock timeout, and locks the archive ACCESS EXCLUSIVE before any source read. It preflights every row, creates canonical tables, imports history, asserts complete event/projection/count/order correspondence, and freezes archive INSERT/UPDATE/DELETE/TRUNCATE before committing. No source row is normalized, discarded, skipped, or silently accepted through conflict suppression. Invalid data aborts the whole transition. An incompatible already-installed local projection requires a separately approved adoption, not an existence-check fallback.

Preflight validates lowercase UUIDs, keys/hashes, existing report and actor references, revision capacity, finite timestamps representable as UTC milliseconds in years 1–9999, and exact trimmed Unicode-codepoint bounds. Text comparison uses the explicit ECMAScript trim set rather than PostgreSQL POSIX whitespace; it validates original values without rewriting them. Historical actors need existing references, **not current reviewer role or verified status**: adoption neither requalifies nor promotes/verifies them.

Per-report revisions use `createdAt ASC, id COLLATE "C" ASC`. Equal-instant ASCII UUID ordering is a deterministic display convention, **not a claim about historical commit order**. Every imported decision supersedes the preceding imported decision. A supplied human classification is assessed by that same event/revision; null-only history assesses no classification. A historical null classification after any preceding label cannot faithfully express canonical carry-forward/assessment semantics, so the approved **null-after-label guard aborts adoption** pending a separate policy. It does not erase a prior label, invent an assessment, or omit the ambiguous row.

### Legacy reservation versus native replay

Append transactions first lock and recheck the current verified exact reviewer, then lock the report. Only afterward do they query the frozen archive by **actor plus key, without a report restriction**. A reserved historical key returns generic `409 IDEMPOTENCY_CONFLICT`, requiring a fresh key and disclosing no historical metadata. This actor-global reservation is the deliberate legacy compatibility exception: A/key K conflicts on both reports X and Y, while actor B may use K. Revocation takes precedence over reservation and replay.

Native replay queries only `source = canonical` events and retains report-plus-actor key scope. Native cross-report reuse and exact retries after later events remain supported; a fresh key continues the imported report revision. `tests/unit/reviewer-sql-adapter.test.ts` covers these behaviors with parameter-aware transport doubles. The F1 regression assertions require actor/key predicates, their exact parameter bindings, and absence of a report restriction; the mock evaluates predicates against seeded rows rather than returning a universal legacy-match flag.

### Validation and deployment gates

`tests/unit/reviewer-migration.test.ts` provides structural checks and an executable JavaScript reference specification, including committed migration hashes, ties, historical actors, null-only/ambiguous history, Unicode bounds/trim, invalid rows, and terminal projections. **These checks and mocked SQL-adapter tests do not execute PostgreSQL** and cannot establish SQL installation, real locking/isolation, backfill, rollback, constraints/triggers, or concurrency correctness. The disposable PostgreSQL integration suite remains opt-in and was not executed.

A separately authorized, named disposable database must be seeded with representative legacy rows before migration installation and real persistence acceptance. Deployment additionally requires a maintenance/write-stop window and **no rollback to the legacy writer after cutover**. Invalid or ambiguous archives and incompatible prior local installations require explicit follow-up adoption decisions. No real database, account provisioning, or product-service operation is authorized by this implementation.

At this documentation handoff, the parent reports full tests/static/lint and the nine reviewer browser cases passed; reporter and offline browser gates remain pending. Those application/browser results do not discharge PostgreSQL acceptance. Persistent migration evidence, exact validation results, and remaining blockers are recorded in `migration-result.md` and `logs/` in the reconciliation workspace.
