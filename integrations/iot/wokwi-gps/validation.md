# Tracker and SOS validation - 8 November 2026

## Passed

- Final ESP32 build using Arduino ESP32 core 3.3.12: **342,637 bytes (26%)** flash; **25,080 bytes (7%)** global RAM. Firmware/ELF in ignored `build/` are ready for the local VS Code Wokwi extension.
- Native state test compiled with `-std=c++0x -Wall -Wextra -Werror -pedantic`: GPS waiting/loss/stale/recovery, 241,001 coordinate cases, finite/range rejection, millis rollover, three-second hold with one-shot/release behaviour, 15-second and five-second scheduling, separate receipt/human ACK and cancellation.
- Actual firmware functions executed with fake Arduino/LCD/buttons/serial/Preferences and controlled time: routine auto ping, continuous SOS hold, offline GPS vs link, pending alert across reset, frozen event ID/payload/timestamp across retries, receiver dedup, manual/automatic server receipt, human ACK gating, confirmed offline cancellation and recovery after cancellation. No-fix SOS, storage-write failure and receiver-side freshness of delayed positions also passed.
- Generated output parsed by `tests/check_log.py`: **11 JSON packets / five receiver updates**, distinct event IDs, valid coordinates/timestamps, synthetic provenance, null battery, null positions and stale delayed fixes.
- Headless browser receiver test: automatic replay and map coordinate updates, SOS highlighting, stale/null positions, cancellation, malformed/conflicting input rejection, no runtime JS errors and no horizontal overflow at 390px/1440px. External map requests were blocked; live tile service rendering was not tested.
- Circuit JSON component/pin references, final seven-file archive CRC/content and changed Markdown/JSON/HTML/JS formatting checked separately.

## Limits

The LCD library declares AVR architecture and emits a compatibility warning; the ESP32 compilation passes. Actual Wokwi playback, LCD electrical behaviour and buttons have not been visually accepted. Follow the README acceptance steps. Native test storage verifies the recovery logic, not real NVS endurance or Wokwi flash retention across separate sessions.

All GPS positions, clock, transport, receiver acknowledgements and operator acknowledgements are simulated. The standalone map is log replay. No GNSS receiver, cellular/satellite link, live Mvuvi map, rescue recipient, production authentication or battery measurement is connected. Application/DB checks do not apply to this isolated change. Firmware compiler launch required execution outside the restricted process because Windows otherwise rejected the installed toolchain with a DLL relocation error.
