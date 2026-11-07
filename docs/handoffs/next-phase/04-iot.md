> Current pilot alignment (7 November): read `docs/handoffs/next-phase/13-coastal-site-pilot.md`, `docs/next-phase/Mvuvi-Net-Concept-Note-2026-11-07.md` and `docs/next-phase/Mvuvi-Net-Judges-Facts-and-Defence-2026-11-07.md`. Fisheries stays core; one waste-point handoff is bounded. Species/weight IoT is reported available by the project owner: link actual evidence rather than rebuild or assume physical acceptance. Waste Wokwi is deferred and is not a current release dependency. Earlier requirements apply only where compatible.

> Latest scope — 7 November: `docs/handoffs/next-phase/12-mvuvi-operated-service.md` governs. Mvuvi operates capture, models, devices and assistance. Retire incentives/public self-reporting; fisher views are informational with assisted corrections. Align /demo, add sourced coastal context, and use approved shadcn/ui, Three.js and Motion as specified. Earlier instructions apply only where compatible.

# IoT owner — hardware connection first, simulation fallback

Read 11-interactive-integrations.md. Own integrations/iot/** and docs/iot/**; app writer owns ingestion/schema/station UI/shared tests. Confirm scale model, actual interface, raw reading, units and gross/net/tare/stability basis from available equipment. No generic assumption that USB means serial or Bluetooth has a universal profile.

Implement only the confirmed smallest transport and reference/calibration checks. Deliver real events through authorised station/batch context, with reconnect/idempotency and saved acknowledgment. Device IDs/source strings are not authentication; no secrets in public Wokwi. Do not subtract tare twice or let an event verify a landing.

Reuse Wokwi/captured-event replay for parser and software tests if equipment is unavailable. Browser sample generation is not connector delivery. Replay is not physical acceptance. Document actual mode and retain missing-device task as not tested while independent ML/UI/image work continues. No speculative purchases, firmware rewrite, MQTT mandate or Rust migration.
