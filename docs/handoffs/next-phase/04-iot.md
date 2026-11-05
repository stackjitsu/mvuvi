# IoT simulation owner handoff

Accountable human: project owner. Task MVUVI-NEXT-IOT-01. Own integrations/iot/**, docs/iot/** and device fixtures; app endpoint/schema/tests stay application-owned.
Start local synthetic measurement replay against a disposable app environment. Wokwi ESP32/HX711 is optional for exploring custom electronics, not proof an eventual commercial scale supports the protocol.
By Friday establish device manufacturer/model/interface, available cable, raw-output sample, units/tare/stability and power, or explicitly record no confirmed hardware. No real hardware means simulation accepted / physical integration not tested.
Freeze measurement fixtures with app owner. Test duplicates, ID conflicts, unstable/out-of-order readings, wrong units, negative/tare errors, disconnect/retry and unauthorized device. One station attaches events to selected batches, not a permanently assigned fisher.
Simulated provenance is server-established and never promoted to device provenance by request body. No embedded app/admin credentials or sensitive data in a public project/gateway. Physical code/firmware only with known equipment; no speculative MQTT/ESP32 purchase.
Tuesday bench test compares actual output and weights with agreed reference procedure; simulation proves transport/software only, not calibration/legal trade suitability or marine durability.

## Reuse the completed station

Read 08-work-packages.md, connection A. MVUVI-NEXT-WOKWI-01 already compiled and exercised tare/capture/replay; reuse integrations/iot/wokwi rather than rebuilding it. It outputs serial JSON only. NEXT-IOT supplies a bounded replay/transport adapter after contract acceptance; network delivery needs the app ingress from NEXT-LANDINGS and is accepted end-to-end under NEXT-INTEGRATE.

Replace synthetic batch references with authorised station context through the accepted adapter; do not let a device select arbitrary fishers. Keep original event identity/payload on retry. Document queue ownership and distinguish local capture from server save and human verification. Physical adapter remains dependent on the confirmed scale interface.

## Manual boundary

Read 09-bmu-manual-alignment.md. Device events contribute weight, not payment or licence evidence. Keep collector/weigher attribution in app context; the sensor cannot select arbitrary participants or invent effort/gear/species/price data. Reported-later manual entries must not appear as device captures. The final app output is a weighing slip, not a financial receipt.
