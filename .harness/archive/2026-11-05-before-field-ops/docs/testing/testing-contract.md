# Mvuvi Testing Contract

The Mvuvi adapter will map native commands to the common harness checks in `harness.json`. The adapter is currently unconfigured because no application package or test toolchain exists yet.

| Check | Expected evidence |
|---|---|
| `format` | Changed files satisfy the configured formatter. |
| `lint` | Changed files pass static style and misuse checks. |
| `static` | Type, schema, or compile-time checks pass. |
| `unit` | Focused external-behavior tests cover local rules and invariants. |
| `contract` | Application API and ML adapter fixtures are compatible with their published contracts. |
| `fuzz-smoke` | Bounded property/fuzz checks cover changed parsers, inputs, idempotency, or state transitions. |
| `fuzz-full` | Extended run is recorded before release or high-risk boundary changes. |

## Mvuvi acceptance seams

- Use the highest useful seam: authenticated browser-to-application behavior with the ML HTTP boundary replaced by deterministic fixtures for application acceptance.
- Test externally visible behavior rather than internal component structure.
- Keep live-service compatibility checks separate from mock-based application acceptance.
- Use browser/device checks for PWA installation, camera/location permissions, persistence while offline, reconnection, account isolation, and sign-out cleanup.
- Verify access rules as reporter and reviewer roles; test that other reporters cannot enumerate or fetch each other's reports or photos.
- Verify report submission remains durable through classification timeout, retry, and worker restart.

## Completion gates

Run format, lint, static, and unit checks for each implementation change. Run contract checks for published boundary changes and affected consumers. Run fuzz-smoke for affected fuzzable inputs or state transitions. Run fuzz-full before release or after high-risk boundary changes. Missing applicable commands, missing relevant coverage, and failing checks block completion with an owner and evidence.
