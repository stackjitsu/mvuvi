# Orchestrator handoff

Read current goal, spec, ADR 0004, context map, task queue and decision log.
First dispatch baseline, then contracts. ML audit and hardware inventory can run read-only in parallel; app feature coding waits for contracts. Application owner is one writer; ML, GIS and IoT agents stay in their allowed paths. Do not auto-start old pending tasks.
Record evidence and current blockers; never mark test skips accepted. Request only missing decisions that block dependent work; continue independent tasks. No production DB/provisioning/deploy/push, flights, purchases or external messages from this handoff.
Friday target landing vertical slice; Saturday referral; Sunday integration; Monday acceptance/freeze; Tuesday field outcomes. If behind, drop optional integrations first and disclose any simulated journey. Do not claim original scope met after cutting it.

## Revised dispatch contract

Read 08-work-packages.md. Dispatch baseline first, then freeze both connection contracts. Landing and referral app tasks are sequential under the same writer. Environmental monitoring is performed by Mvuvi Net operators/partners; it is not a fisher onboarding obligation. Record task claims centrally and require evidence handoffs; do not auto-launch agents. The tested Wokwi station remains standalone, not an app-connected endpoint.
