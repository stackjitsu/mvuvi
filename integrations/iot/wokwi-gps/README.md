# Mvuvi portable tracker and SOS - Wokwi simulation

Updated 8 November 2026. This isolated prototype can represent a dhow, canoe or person carrying one tracker. It has a configurable identity, local position display, automatic position messages and a long-press SOS. It tracks the device carrying it, not a person independently of the device.

**Everything here is simulated:** GPS fixes, clock, communication link, server and human acknowledgement. No GNSS receiver, Wi-Fi/cellular/satellite connection, live receiving map or rescue-service contact is connected. No application code or real tracking data is involved.

## Open in Wokwi

1. Create an ESP32 project at <https://wokwi.com/projects/new/esp32>.
2. Copy `wokwi-gps.ino` into `sketch.ino`.
3. Add `firmware.h`, `tracker.h`, `diagram.json` and `libraries.txt`. Install **LiquidCrystal I2C** in the Library Manager if needed.
4. Press Play. The LCD shows `SIM DHOW-001`, simulated EAT time, position/status and GPS/link freshness. Status and coordinate pages alternate every two seconds.
5. GPS fixes arrive locally every two simulated seconds. A position message is queued automatically every **15 seconds**; the simulated receiver returns a server receipt about one second after transmission.

`mvuvi-wokwi-gps.zip` contains the five editor files, with the sketch renamed, plus this README and the separate receiver viewer. Only the five editor files belong in Wokwi. Extract and copy the files; ZIP import is not assumed. There is no published project URL. `wokwi.toml` uses the local compiled firmware for the VS Code Wokwi extension.

## Demonstrate the receiving map

Open `receiver.html` in a browser, choose **Load example**, then **Play**. The example contains actual output from the automated firmware simulation. The map marker changes automatically as received updates play; SOS highlights the status panel in red, cancellation clears it, and missing/stale positions are explicit. A position-age timer continues between updates.

To replay your Wokwi run, copy its Serial Monitor output into the viewer or load a saved `.txt`/`.jsonl` log. The viewer reads only `simulated_receiver_update` envelopes, deduplicates IDs, rejects conflicting payloads and accepts only synthetic logs. Replay speeds are 1x, 5x and 15x. Geographic map tiles come from OpenStreetMap and need internet. This is log replay, **not a live serial/network connection from Wokwi**; the map never contacts a rescue service.

## Identity and time

In `firmware.h`, change `TRACKED_LABEL`, `TRACKED_KIND` and `TRACKED_ID` together. The default is `DHOW-001`, kind `vessel`; a person-carried demo can use kind `person` and a fictional person ID. Keep the LCD label at most 12 characters and use plain labels without JSON quotation marks.

The clock starts at **8 November 2026, 12:00 EAT (09:00 UTC)** and advances in simulation time. Both LCD and telemetry identify it as synthetic. It is not today's actual time or GPS-derived UTC. A persisted incident restores its last saved simulated clock; powered-off time is not measured. Battery percentage is `null`: no battery sensor or invented percentage is supplied.

## Controls

| Button / command                  | Behaviour                                                                                                                                           |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Green MOVE / STOP / `m`           | Toggle movement. Stationary fixes remain fresh.                                                                                                     |
| Yellow GPS LOSS / RECOVER / `g`   | Lose or restore the GPS source independently of the communication link. Recovery needs a new fix.                                                   |
| Orange LINK LOSS / RECOVER / `l`  | Disconnect or restore the simulated link. The LCD still shows local GPS coordinates. Pending SOS delivery resumes automatically.                    |
| **Red SOS - hold three seconds**  | Activate one incident immediately after a continuous three-second hold; short presses do nothing. Repeated holds do not replace an active incident. |
| Blue MAP LINK / `p`               | Print a manually opened OpenStreetMap link for the local position and its age. This is separate from automatic receiver updates.                    |
| `r`                               | Toggle automatic simulated server receipts. With receipts suppressed, the exact pending message retries every five seconds.                         |
| `a`                               | Simulate a server receipt for an event already delivered to the simulated receiver. Cannot acknowledge an undelivered event.                        |
| `k`                               | Simulate a person's acknowledgement of an active server-received SOS while the link works. Does not cancel SOS or claim rescue dispatch.            |
| `x`, then `x` within five seconds | Explicitly cancel SOS. Cancellation itself remains pending until its message is received.                                                           |
| `h`                               | Print command help.                                                                                                                                 |

Hold ordinary buttons for about half a second if Wokwi runs slowly. The SOS hold uses **simulated** seconds; it may take longer on a slow simulator. SOS cannot be triggered by a single accidental serial character.

## Automatic delivery and emergency flow

`position` messages are queued every 15 seconds. SOS activation preempts a routine pending position and immediately queues `sos`, even if no GPS fix is available. While SOS is active, new position-bearing SOS messages are queued every five seconds after the previous event is acknowledged. Acknowledgement never ends the incident; only explicit cancellation does.

The serial monitor emits outgoing JSON and a `simulated_receiver_update` envelope automatically. That envelope represents the future receiving-map boundary. The onboard receiver simulation deduplicates repeated event IDs. It is not a connected browser map.

LCD states distinguish **SOS SEND PENDING**, **SOS SERVER RECEIVED**, **SOS HUMAN ACK**, and **SOS CANCEL PENDING**. A server receipt is not a person seeing the alert, and neither state means help is coming. All acknowledgements are simulation controls.

A pending SOS/cancellation and incident state are stored together in ESP32 Preferences/NVS. A retry keeps exactly the same payload, event ID and capture time. Storage failure is visible as **STORAGE ERROR**; durability is not claimed when a write fails. Routine position backlog is a single volatile pending message, not a complete offline journey history. After receipt, the next scheduled message can use the latest fix.

A simulated device reset with preserved flash restores the pending alert and incident. Stopping/recreating a Wokwi session or erasing its flash may clear NVS; this is not a guarantee across new simulator sessions. GPS coordinates recovered inside an old queued event are never installed as a new live GPS fix.

## Position freshness and telemetry

- `WAIT` means no position yet; `FIX` means a current local synthetic fix; `NOFIX` immediately marks signal loss; `STALE` appears at ten seconds without a new fix.
- Coordinates in old messages retain `fixCapturedAt`, `fixClockMs` and age at capture. Receiver envelopes additionally calculate `positionAgeAtReceiptMs` and `positionFreshAtReceipt`; a delayed fix cannot become current just because it arrived now.
- GPS loss does not disable SOS: an alert includes last-known coordinates with their age, or explicit `lastPosition: null` if none exists.
- `tracker-demo-v2` events contain fictional device/tracked IDs, boot-scoped event ID, incident ID, type, synthetic UTC capture time, GPS status and SOS state. Each new packet is a new event; retries reuse its ID. Times and coordinates are never physical evidence.

A future map should update from authenticated receiver messages, maintain a position-age timer between messages, show connectivity gaps and keep incident state separately from marker position. The current map button only opens the selected synthetic coordinate; it does not track continuously.

## Circuit

ESP32 DevKit C V4; 20x4 I2C LCD; five buttons. GPIO21/22 connect to LCD SDA/SCL, 5V/GND supply the virtual LCD. Active-low buttons connect GPIO25 (movement), GPIO26 (GPS), GPIO27 (map), GPIO33 (link) and GPIO32 (SOS) to GND. UART0 is the Serial Monitor. No GPS receiver or modem wiring is claimed.

## Build and automated checks

With ESP32 core and the listed LCD library installed, from this directory:

```sh
arduino-cli compile --fqbn esp32:esp32:esp32 --output-dir build .
g++ -std=c++11 -Wall -Wextra -Werror -pedantic tracker_test.cpp -o tracker-test.exe
./tracker-test.exe
g++ -std=c++11 -Wall -Wextra -Werror -pedantic -I tests/fakes tests/firmware_test.cpp -o firmware-test.exe
./firmware-test.exe
python tests/check_log.py
node tests/receiver_test.mjs
```

The browser check uses the existing project Playwright installation and blocks external map tiles while verifying marker coordinates and replay. The installed legacy Windows compiler uses `-std=c++0x`. The firmware test runs the actual firmware functions with fake LCD/buttons/serial/Preferences/receiver timing; the fake storage verifies recovery logic, not physical NVS endurance or electrical behaviour. The JSON check inspects generated firmware output. See `validation.md` for results.

## Wokwi acceptance steps

1. Start; check the label, advancing EAT clock and alternating coordinate/status pages. Wait 15 seconds for the first automatic transmission and about one second for the receiver envelope.
2. Stop movement: coordinates stay fixed while fixes continue. GPS loss: retain coordinates and show NOFIX, then STALE. Restore GPS: await the next fix.
3. Tap SOS briefly: no activation. Hold three seconds: SOS SEND PENDING, immediate outgoing alert, then SOS SERVER RECEIVED. It must not display HUMAN ACK automatically.
4. Type `k`: show SOS HUMAN ACK; automatic five-second SOS updates continue. No rescue dispatch claim appears.
5. Cancel with `x` twice. Check cancellation receipt clears the incident.
6. Lose the link, activate SOS, wait, then restore the link. Verify retry preserves event identity, updates the receiver automatically, and marks delayed coordinates with their real simulated age.
7. Suppress receipts with `r`; observe five-second retries but only one receiver update per event ID. `a` acknowledges only a received event.
8. During pending SOS or cancellation, reset the ESP32 while retaining flash. Check incident and outbox recover. GPS still starts waiting for a new fix.
9. Activate SOS without GPS: send last-known coordinates or explicit null, never a fabricated location. Cancel while offline: retain cancellation until reconnect and receipt.

## Real implementation boundary

The hardware version needs a confirmed GNSS module, power/battery monitoring and an appropriate communication link. Local coordinates can remain available without mobile coverage, while remote visibility needs a working link. A real backend must authenticate devices, authorise who sees personal/vessel positions, persist/deduplicate events and support explicit operator acknowledgement and cancellation. Receiver acknowledgements must name the corresponding event and incident. The serial controls here are not production authentication.

No navigation, emergency-response, waterproofing, radio coverage or battery-runtime acceptance is claimed. This prototype cannot replace marine distress equipment or an agreed monitored response process.

References: [Wokwi ESP32](https://docs.wokwi.com/guides/esp32), [LCD2004](https://docs.wokwi.com/parts/wokwi-lcd2004), [local simulator configuration](https://docs.wokwi.com/vscode/project-config).
