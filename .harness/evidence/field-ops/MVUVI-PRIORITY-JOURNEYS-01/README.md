# Mvuvi dashboards and priority journeys — 7 November 2026

**Delivery status:** high-priority interface/provenance clarifications and two continuous local synthetic journeys completed. This is a loopback-only prototype rehearsal, not a user, field, physical-phone, production or scientific acceptance. Changes remain unpushed.

## Dashboards

| Workspace                                                                        | Main job and available work                                                                                                                                                                                                                   | Boundaries shown in the interface                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Fisher — `/fisher`**                                                           | Read only linked BMU landings, checking status, private finances, generic assistance and coastal conditions. The checked weighing record is downloadable as nonfinancial JSON.                                                                | Finances are owner-scoped and informational; missing finance stays incomplete. Assistance asks Mvuvi for help, does not edit a record or send a message. Weather/waves are contextual; tides remain unavailable.                                                                                                          |
| **BMU attendant — `/bmu` → Capture landing**                                     | Assisted participant and trip entry; species batches; operator-entered weight or a clearly synthetic local sample; review and save for a different checker. Optional species model assistance and a human selection are persisted as context. | The saved species is the operator-entered landing value. Suggestions/selections never replace it or verify a landing. Manual entry means Mvuvi received no connected scale reading. Simulator output is not physical/device data. BMU membership/licence details are not officially verified. No fisher finance is shown. |
| **BMU checker — `/bmu` → Pending approvals**                                     | Separate assigned checker reviews pending landing, measurement source, optional species context and correction lineage; verifies or returns with a reason. Checked entries remain in records/history and the nonfinancial export.             | Checker must be different from recorder. A role does not confer BMU/KeFS authority. JSON/CSV exports are prototype nonfinancial records, not official receipts.                                                                                                                                                           |
| **Environmental operator — `/environment` → Import original image**              | Import an original coastal image, optionally enter known time/reference/positions, save server-confirmed evidence, retrieve the original and request optional model analysis.                                                                 | Camera and observed-waste positions are distinct. Missing time/GPS stays unknown. Model suggestion is not human verification. No live drone connection.                                                                                                                                                                   |
| **Environmental reviewer — `/environment` → Review evidence / Evidence records** | Inspect original and known context; record a human decision and note; prepare and download a referral package.                                                                                                                                | A prepared package is **not sent**. No cleanup, response or resolution is inferred. Survey effort/coverage is not implemented, so these images are not standardized monitoring counts or pollution trends.                                                                                                                |
| **Guided preview — `/demo`**                                                     | Fictional guided explanation of the service.                                                                                                                                                                                                  | Not evidence that records were saved or that an external integration is live.                                                                                                                                                                                                                                             |

A compact sourced weather/wave panel is also present in the relevant workspaces. The current source is Open-Meteo/ECMWF with attribution; provider production/commercial terms remain unresolved. No tide source is verified; no forecast guarantees safe conditions.

## What changed in this priority slice

- BMU landing capture and saved records now identify the species value as **recorded on the landing**. Model candidates and human selections have separate **context only** language.
- Manual, operator-entered values are distinguished from synthetic local simulator output in confirmation, review and saved records.
- The nonfinancial JSON weighing record now includes species provenance and measurement provenance. Simulator records include event ID and payload hash; manual values state that Mvuvi did not receive a connected scale reading. The site CSV summary labels each source in plain language.
- Current EN/SW strings cover the new field, suggestion and provenance clarifications.
- Populated desktop and phone-sized Chromium screen captures are under `screens/`. Phone-sized viewports are **not** physical-phone acceptance.

## Continuous journey evidence

### BMU landing → species context → separate check

Latest successful browser/API rehearsal used synthetic reference `LAND-F48C20A2` (record `f48c20a2-de81-475c-92f9-a3b0411c100b`): the attendant saved a synthetic 8.75 kg operator-entered value; the local species model produced suggestions; an attendant's candidate selection persisted separately; the record reloaded; a distinct checker verified it; and the checker retrieved the nonfinancial weighing record. The export states `station_staff_entered` and that no connected scale reading was received. The model image came from a local sample dataset and is not evidence for this synthetic landing. See `journey-evidence.json`, `01`–`07` screenshots and the latest role videos below.

### Original image → suggestion → human review → prepared/downloaded referral

Latest successful browser/API rehearsal used synthetic survey `PRIORITY-SYNTHETIC-A753E338` / `04d73dc1-65c6-4089-8b87-3b98194c36df`: the original synthetic illustration was saved (HTTP 201) and retrieved (HTTP 200) with matching SHA-256; capture time, camera position and observed-waste position remained unknown; the saved original received model `mvuvi-v3-waste-ft`, version `2026-10-19+18dd7cfb85bb`, suggestion `waste`; a separate reviewer saved a human note; then a `prepared_only_not_sent` referral was downloaded (HTTP 200). No external dispatch occurred. The illustration is visibly labelled synthetic/not field evidence. See `environment-journey-evidence.json`, `environment-prepared-not-sent.json`, `environment-01`–`05` screenshots and latest role videos.

### Video files

The final role-separated browser recordings in `video/` are:

- BMU attendant: `page@aa903dc0745a9584838968e32496cf6b.webm`
- BMU checker: `page@3520f317f725c612c55368df27728289.webm`
- Environmental operator: `page@a4d4c7ba0b015e3ed5a1289b4e6d0d0a.webm`
- Environmental reviewer: `page@903a088bafcffc3821369e38e9c4882b.webm`

## Still open

- Independent review of these screens and journeys by you and intended Mvuvi operators/checkers/fishers/reviewers. These captures make that review easier; they do not substitute for it.
- Actual physical-phone acceptance, physical scale/device identity and transport, hosted/private durable media, real drone import, approved tides, assisted finance procedures and external referral dispatch.
- The Mvuvi environmental record still lacks a locally validated survey method and effort/coverage fields. Until agreed and tested with a responsible scientific/field owner, call these **reviewed opportunistic observations**, not standardized surveys or trends.
- The current referral export still omits model result/version and reviewer identity/time; the desk benchmark records this as a provenance gap for a future policy decision.

## Checks and target

The final journeys ran in desktop Chrome against `http://127.0.0.1:3010`, loopback model service `127.0.0.1:18081`, synthetic accounts and only disposable database `mvuvi-next-disposable` at `127.0.0.1:55432/mvuvi_next_test`. No external service was contacted except the prototype weather provider already configured; referral preparation did not contact recipients. Earlier unrelated local survey history included an unavailable legacy image request (404); the fresh images in the two successful journeys each retrieved with a matching hash.
