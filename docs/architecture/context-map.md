# Context Map

Contexts follow actual ownership and communication paths. The application is a single Next.js full-stack product with distinct frontend, backend, and ML-integration responsibilities. The separate ML stack is an external collaborator, not a Mvuvi-owned context.

## Ownership map

| Context                   | Owner                | Owned paths                                                                                                                                                                                                                           | Published contract                       | Collaborators / communication path                                                                                                                                                                                                                                                |
| ------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reporter and reviewer PWA | Frontend agent       | `src/app/(reporter)/**`, `src/app/(reviewer)/**`, `src/app/(ops)/**`, `src/components/**`, `src/features/**`, `public/**`                                                                                                             | `docs/contracts/application-api.md`      | Frontend owner builds auth forms and state using the agreed `/api/auth/*` operations; coordinates API requirements and UI-state changes with backend owner. The `(ops)` route group is a token-gated development view of the classification pipeline and carries no product role. |
| Application backend       | Backend agent        | `src/app/api/**`, `src/server/application/**`, `src/server/auth/**`, `src/db/**`, `src/workers/**`, `prisma/**`, `scripts/**`, `package.json`, `package-lock.json`, root TypeScript/Next/Tailwind/lint/test configuration, `tests/**` | `docs/contracts/application-api.md`      | Backend owner coordinates auth/session and reporting APIs with frontend, persistence with application consumers, classification job lifecycle with ML integration owner, and cross-context contract tests; owns shared app/toolchain configuration.                               |
| ML integration            | ML integration owner | `src/server/ml-adapter/**`, `docs/contracts/ml-classification-v1.md`                                                                                                                                                                  | `docs/contracts/ml-classification-v1.md` | Integration owner coordinates contract changes with backend owner and separate ML team.                                                                                                                                                                                           |

The ownership role names are task-owner roles, not named people. Assign a specific agent/person to each role when implementation tasks are dispatched. Keep owned paths non-overlapping; change the map before moving code across boundaries.

## Relationships

| Upstream                  | Downstream          | Contract/data exchanged                                                                        | Coordination owner                                                       |
| ------------------------- | ------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Reporter and reviewer PWA | Application backend | Authenticated application API, report input, processing state, AI suggestion, and review state | Backend agent for published API; frontend agent for client compatibility |
| Application backend       | ML integration      | Durable classification job input, result persistence, retry/error handling                     | Backend agent                                                            |
| ML integration            | Separate ML team    | Versioned HTTP image-classification request/response contract                                  | ML integration owner                                                     |
| Frontend agent            | Application backend | Auth form operations, verification/reset link destinations, and reporter session identity      | Backend agent                                                            |

## Boundary rules

- The frontend accesses application behavior through the published application API; it does not access the database, object storage, worker queue, or ML service directly.
- The backend owns report persistence, authorization, durable job creation, and user-visible processing state.
- The integration adapter owns only the Mvuvi-side ML boundary. The external team owns datasets, model training/evaluation, model serving, and model release behavior.
- A report being submitted, its classification status, and its human verification state are separate concepts.
- Each context has a single accountable owner. Shared contract changes name all affected owners and the coordination owner before implementation.
