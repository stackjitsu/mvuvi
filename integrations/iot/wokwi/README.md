# Mvuvi Net simulated landing weighing station

Live project: https://wokwi.com/projects/479850304629484545
Status: compiled and exercised in Wokwi, 5 November 2026. Standalone simulation; no network, backend, real participant or physical calibration.

## Try it

1. Open the project and press Play.
2. Click the HX711 load-cell board to open its load slider.
3. Set load to 2 kg (empty tray), wait until STABLE.
4. Hold blue TARE briefly, or type t and Enter in Serial Monitor.
5. Set load to 26 kg (tray plus fish), wait until STABLE.
6. Display should show net 24 kg. Hold green CAPTURE, or type c and Enter.
7. Serial Monitor prints a JSON event with gross 26.000, tare 2.000 and simulated provenance.
8. Type r and Enter: exact last event is replayed, including the same ID and uptime.
9. Hold yellow NEXT BATCH or type b and Enter: batch advances and tare/replay context is cleared. Capture now asks for tray tare again.

At reduced simulation speed a quick mouse click may be shorter than debounce time; hold the button for roughly half a second or use Serial Monitor commands.

## Included files

- sketch.ino: includes firmware.h.
- firmware.h: ESP32/HX711/LCD/button runtime.
- station.h: settling, tare, validation and batch state.
- diagram.json: ESP32, 50 kg virtual HX711, I2C LCD and three buttons.
- libraries.txt: HX711 and LiquidCrystal I2C.
- station_test.cpp: optional host-side state test, not part of the Wokwi upload/package.

## Wiring for this simulator only

| ESP32                                                                                                                                                 | Component                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| GPIO18                                                                                                                                                | HX711 DT                     |
| GPIO19                                                                                                                                                | HX711 SCK                    |
| GPIO21                                                                                                                                                | LCD SDA                      |
| GPIO22                                                                                                                                                | LCD SCL                      |
| GPIO25                                                                                                                                                | TARE button to GND           |
| GPIO26                                                                                                                                                | CAPTURE button to GND        |
| GPIO27                                                                                                                                                | NEXT BATCH button to GND     |
| 5V / GND                                                                                                                                              | Virtual HX711 and LCD supply |
| This virtual wiring is not an instruction for an unknown real scale or its voltage/interface. Validate real electrical levels before physical wiring. |

## Behaviour

Uses Wokwi's 50 kg raw-reading mapping (21000 / 50 = 420 units/kg). Gross comes from un-tared raw input; saved tray tare is subtracted exactly once for the preview. Eight readings within 0.02 kg are the simulator's settling rule, not a validated physical stability algorithm. Only capture creates an event; changing the slider does not submit anything.
Each reboot gets a new random demo boot ID; sequence increases per capture. Replays preserve payload; new batch/tare clears replay. Source labels are descriptive simulator metadata; future backend ingestion must independently determine trusted provenance.
No real clock: capturedAt is null and uptimeMs is supplied. Site/batch references are synthetic. The fixed demo site and numbered batches are local stand-ins for future authenticated station/batch selection.

## Reopen locally in Wokwi

Project URL is simplest. To rebuild: create an ESP32 project; replace its sketch.ino and diagram.json with these contents; use the file menu Upload file(s) to add firmware.h, station.h and libraries.txt. Existing file names cannot be uploaded over a template in one operation, so replace those two through the editor.
For VS Code, a compiled ESP32 firmware and a configured Wokwi extension are separate requirements; this package does not pretend to include a compiled local firmware or license.

## Validation

Wokwi cloud compilation and startup succeeded. Observed: tare at 2 kg, capture at 26 kg gross, same-event replay, next-batch clearing, capture rejection without renewed tare.
Native host C++ test source supplied, but installed MinGW could not launch due to a Windows DLL relocation error; it is not recorded as passed.
No real scale, HTTP/MQTT delivery, database durability, actor authorisation, disconnect queue or certification has been implemented.

## Next integration

Agree measurement contract with application owner. Replace serial sink with an authenticated adapter only after choosing test topology. Bind readings to a server-authorised station/site/batch. Do not trust a simulator's device ID or source string as authentication.

## References

https://docs.wokwi.com/parts/wokwi-hx711
https://docs.wokwi.com/parts/wokwi-lcd1602
https://docs.wokwi.com/diagram-format
