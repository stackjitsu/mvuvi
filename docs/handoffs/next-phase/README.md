# Agent handoff index

Read .harness/START-HERE.md first. Roles are bounded agent assignments, not additional staff or automatically launched workers.

- 00-orchestrator.md: coordination and dispatch.
- 01-application.md: one owner for frontend/backend.
- 02-ml.md: existing service and live compatibility.
- 03-gis.md: evidence and coordinates.
- 04-iot.md: simulation and physical boundary.
- 05-review-and-field.md: independent review, release and field evidence.
  Claim task in .harness/tasks.json before editing. Existing dirty presentation files are unrelated and must be preserved. No agent edits package-lock, schema or shared API files without the application owner's coordination.

Shared ledger: request a claim from the orchestrator and wait for its recorded status before edits. Only the orchestrator edits tasks.json/plan/blockers; workers return evidence under their own task ID. Theme and competition strategy: 06-hackathon-fit.md.

Connection design draft and evening equipment checklist: 07-connection-draft.md. This is a completed design task, not completed IoT/GIS implementation.

Current implementation matrix: **08-work-packages.md**. Read it before dispatch: revised user responsibilities, exact joins, affected places, dependencies, acceptance and worker return format. No implementation worker is launched by this index.

Manual alignment is mandatory reading for new dispatch: **09-bmu-manual-alignment.md**. It maps source pages to landing fields, responsible officers, weighing-slip terminology, reporting and finance exclusions. Historical completed evidence is not rewritten by these requirements.
