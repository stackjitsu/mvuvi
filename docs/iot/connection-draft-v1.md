# Shared weighing station connection draft

Status: draft, 5 November 2026. Equipment unconfirmed; project owner will confirm in the evening. No app endpoint, component purchase or live physical connection is implemented by this design. The standalone Wokwi firmware has since been tested; see integrations/iot/wokwi/README.md. Application baseline and field-operations contract acceptance still precede product implementation.

## Purpose

Reduce weight re-entry at a participating landing station. One shared station serves multiple participants. A weight is associated with a selected batch through an authorised station session, not by guessing the fisher from a device reading. Shared Site is a proposed scoped reference, not an existing database model.

## Connection

```mermaid
flowchart LR
  A[Manual entry or synthetic replay] --> C[Measurement adapter]
  B[Future compatible scale] --> C
  C --> D[Authenticated ingestion]
  D --> E[Pending reading for site and station]
  F[Attendant selects landing and batch] --> E
  E --> G[Attendant confirms reading]
  G --> H[Online verification and saved weighing slip]
```

Use direct HTTP/local connector first. Add MQTT only if a demonstrated device/connectivity requirement makes it useful. Retain manual fallback.

## Three interchangeable input adapters

1. Local synthetic replay: fixed examples to exercise software without electronics. The app must identify the authorised simulator channel as simulated.
2. Optional Wokwi ESP32/HX711 experiment: virtual load cell, tare control, capture button and optional display. Start serial output; connect HTTP only after server contract/topology is settled.
3. Physical adapter: only after exact model/protocol is supplied. Could be USB/serial/Bluetooth/Wi-Fi; do not assume it needs an ESP32 or HX711.

The example ESP32 circuit is a learning design, not a procurement specification or electrical wiring instruction for an unknown commercial scale.

## Operator steps

Select Site -> sign in with station authority -> select participant and open landing -> select batch -> zero/check empty platform -> record container tare once -> obtain stable candidate -> preview gross/tare/net -> capture -> confirm -> verify online -> retrieve weighing slip.
No selected batch: leave reading unassigned or reject according to agreed API; never attach it to the last fisher automatically.
Changing participant/batch invalidates the binding until explicitly confirmed. Expire/revoke abandoned station sessions.

## Measurement semantics

Define a single tare strategy. Proposed v1: report gross including container and separately recorded tare; server derives net = gross - tare. If a scale returns already-tared net, its adapter must declare a different reading basis; do not subtract tare twice. A net-only device must not invent gross/tare values.
Firmware display may compute a preview; backend remains authoritative. Store original units/raw frame reference and conversion provenance, decimal-safe normalised kg and instrument reference if known. Reject non-finite/negative gross or tare and tare greater than gross.

## Candidate server interface

Proposed, not existing: POST /api/v1/measurements, plus owner-approved reading retrieval/bind/confirm operations. Freeze names/errors with app owner under NEXT-CONTRACTS.
Transport proposal: eventId, stationSessionId, deviceId, sequence if supplied, capturedAt, readingBasis, unit, gross, tare, stable if supplied.
Server adds receivedAt, authenticated source/channel, site/station scope, netKg, review status and immutable evidence reference. Client source strings cannot upgrade simulation to real device.
Do not trust payload actor/site/device IDs alone. Session or scoped connector identity authorises ingest. Embedded/public simulator projects never contain actual app/admin tokens or sensitive participant IDs.

## Capture and recovery

Do not create a landing every time the sensor changes. Preview readings may update locally; a capture action creates one measurement event. Capture locks event identity/payload for retries. Same ID+same payload is idempotent; same ID+changed payload conflicts. A newer preview cannot overwrite a verified reading. Corrections append history.
Do not accept a device stability flag as physical certification. Stability method and limits are to be tuned/tested with actual equipment.
Connection loss retains a clearly pending candidate in an approved device-local queue; no server-verified label until confirmation. No new guaranteed offline mechanism is claimed here.

## Synthetic fixture

integrations/iot/fixtures/measurement-draft-v1.json. Decimal strings and IDs are proposed wire conventions, not compatibility with an existing route. 26 kg gross - 2 kg tare = 24 kg net. Server-derived net/source/receivedAt are example expectations, not fields to trust from a sender.

## Test cases

Valid capture; missing binding; participant switch; repeated event; changed-payload replay; bad units; tare > gross; already-tared input; unstable candidate; out-of-order preview; disconnect/resend; stale verification revision; denied device; simulator cannot claim physical provenance.
Tuesday: actual known-weight checks, unit/tare/reconnection, response time and battery; record pass/fail/not tested. Trade accuracy and coastal suitability need separate assessment.

## Ownership and evening questions

You: input/protocol/firmware design and event examples. Developer: identity, ingestion, persistence, binding, validation and UI.
Confirm scale model, output sample/manual, connection/cable, gross vs net mode, power and capacity; available Android/tablet and test network. Retain replay if these are unavailable.

## Sources checked

Wokwi supports simulated HX711 and adjustable load; its public network gateway cannot access local services and is monitored. Private local gateway is paid. Use only synthetic non-sensitive examples on a public project; no subscription assumed.
https://docs.wokwi.com/parts/wokwi-hx711
https://docs.wokwi.com/guides/esp32-wifi
