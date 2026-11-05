# Connection design handoff

Draft authorised by user 5 November; hardware to be confirmed in the evening.
Read docs/iot/connection-draft-v1.md and docs/gis/drone-connection-draft-v1.md plus their synthetic fixtures. Shared Site links the workflows but does not merge their records or create existing app functionality.

The design is ready for hardware review and the pending NEXT-CONTRACTS task; it is not an accepted executable API. Do not begin app implementation by copying example endpoint/DTO names without agreement.
First: local measurement replay, existing aerial image import, existing manual forms. Reuse the completed standalone Wokwi station; its backend connection remains pending. Add actual adapters once equipment is identified. Do not require a custom scale or a direct drone SDK.
User owns device/GIS meaning; application owner owns storage/auth/ingress/UI. All state and claim updates go through orchestrator. Preserve data and privacy invariants.
