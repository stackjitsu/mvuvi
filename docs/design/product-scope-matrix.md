# Mvuvi product scope and UI structure

Status: scope clarification based on source documents; not a new feature approval.

## Sources and precedence

1. `Concept Note Final.pdf` (project parent directory): broader product intent and prototype objectives.
2. `.scratch/waste-photo-reporting/spec.md`: the ready-for-agent Slice 1 delivery specification, explicitly narrowed from the concept note.
3. `docs/contracts/application-api.md`: implemented application boundary, including the additive GPS provenance contract.
4. `.scratch/waste-photo-reporting/issues/05-bilingual-hosted-pwa.md`: outstanding PWA, language, hosting and device acceptance.
5. The user's subsequent direction: automated-first AI results, private reports, one consistent app, restrained color and responsive navigation.

A concept-note objective is not automatically delivered by Slice 1. Conversely, being outside Slice 1 does not remove that objective from the broader prototype. An implementation or a passing fixture test does not establish hosted/device acceptance.

Stitch exports, `DESIGN.md`, dashboard wireframes and the Kelport reference are design inputs. They cannot establish backend capabilities, permissions, metrics or verification states.

## One application, not separate website and PWA products

Mvuvi is a responsive web application with installable/offline PWA capabilities.
The same reporter routes and workflows serve desktop browsers, mobile browsers and the installed app.

- Desktop: a quiet, collapsible left sidebar and a consistent content origin.
- Mobile/tablet: a compact header, hamburger on the left and a left-opening modal drawer.
- Installed mobile PWA: the same mobile screens, with safe-area and installation/offline acceptance checked separately.
- Offline workspace: a generic cached entry with account-bound local drafts, not a cached authenticated dashboard.

A public marketing website is not required by the Slice 1 spec. The public `/` report-entry page is a design proposal; it is not the fisherman intelligence dashboard described in the concept note. `/dashboard` is currently the signed-in reporter home.

## Scope matrix

| Capability                            | Concept note                                                              | Slice 1 / contract                                                       | Current implementation or evidence                                                    | Next boundary                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Accounts and recovery                 | Supports the broader user ecosystem; auth details are not specified       | Email/password, verification, reset and reporter-only public signup      | Implemented; local synthetic auth/SMTP smoke exercised                                | Hosted delivery, clean setup and email localization acceptance remain separate; email implementation has a separate owner |
| Private waste observation             | Environmental reporting is a core objective                               | One photo, confirmed location, observation time and optional description | Implemented                                                                           | Finish consistent UI and acceptance, not new report semantics                                                             |
| My reports and detail                 | Part of the wider fisherman experience                                    | Own report history, private photos, separate submission/AI states        | Implemented reporter `/dashboard` and report detail                                   | Do not label this the complete concept-note fisherman dashboard                                                           |
| Corrections                           | Traceability detail not specified                                         | New linked report; original immutable                                    | Implemented                                                                           | Keep original evidence and new-photo requirements                                                                         |
| Local drafts                          | Supports variable connectivity                                            | Account-bound local drafts, photo recovery and explicit submission       | Implemented; fixture and real-service-worker checks exist                             | Browser-process restart and actual-device acceptance still need dedicated evidence                                        |
| GPS and manual location               | Geospatial workflow                                                       | Device location, reporter confirmation and online map correction         | Opt-in GPS, manual WGS84 input and MapLibre/Stadia pin correction implemented locally | Hosted domain authentication, physical-device GPS/WebGL and coastal coverage acceptance remain open                       |
| Installable PWA                       | Digital platform; installation details are supplied by Slice 1            | Manifest, offline support and target-device checks                       | Manifest, icons and service worker already exist                                      | Do not build a second PWA UI; validate installation, HTTPS, camera and safe areas on real devices                         |
| English/Kiswahili                     | Community-centered access; detailed language requirements are in Slice 1  | Bilingual account/reporting flow                                         | Selectable UI and bilingual browser fixtures implemented                              | Full copy, email and physical-device validation remain separate                                                           |
| AI waste suggestion                   | Image classification                                                      | Durable asynchronous processing; suggestions, never implied verification | Implemented classification lifecycle and retry boundary                               | Real-service/model release acceptance is independent of fixture success                                                   |
| Species identification                | Selected species computer vision is a broader objective                   | Explicitly outside Slice 1                                               | Separate local species and same-photo analysis demos exist on the merged branch       | Keep demo behavior separate from durable waste reports; not production acceptance                                         |
| Weather, marine safety and alerts     | Explicit fisherman information/dashboard objective                        | Outside Slice 1                                                          | Not established as implemented by this UI work                                        | Define sources, freshness, uncertainty and failure states before displaying data                                          |
| Fisheries/economic records and trends | Voluntary sales, quantity, price, revenue and individual/aggregate trends | Outside Slice 1                                                          | Not implemented by this UI work                                                       | Define separate voluntary data and privacy contracts                                                                      |
| Geospatial patterns and hotspots      | Explicit AI/GIS objective and reporting workflow stage                    | Hotspot maps are outside Slice 1                                         | No implemented hotspot pipeline established                                           | Define time/space aggregation, minimum counts, uncertainty and authorized access; no public raw-coordinate map            |
| Rewards and points                    | Explicit prototype/dashboard objective tied to verified participation     | Outside Slice 1                                                          | Not implemented by this UI work                                                       | Resolve eligibility and verification policy; never reward fishing volume                                                  |
| Institutional response                | Explicit sandbox dashboard demonstration; future partner routing          | Outside Slice 1                                                          | Development `/ops` is pipeline tooling, not an institutional dashboard                | Specify sandbox roles, incident routing, states and data before building functional response screens                      |
| Human verification                    | Verified incidents/reports appear in rewards and response objectives      | Slice 1 excludes human decisions; a separate Slice 2 is referenced       | Not a required reporter classification workflow                                       | Reconcile concept wording with the user's automated-first direction; never rename AI suggestions as verified              |

## Reporter screen responsibilities

| Route                                       | One primary job                               | Must preserve                                                                             |
| ------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `/`                                         | Enter the reporting application               | No promise of anonymous submission or a full intelligence dashboard                       |
| `/sign-in`, `/register` and recovery routes | Establish/recover reporter access             | Existing verification, session and recovery behavior                                      |
| `/dashboard`                                | Find my reports and resume local work         | Ownership, honest empty/loading/error states, no invented totals                          |
| `/reports/new`                              | Capture and explicitly submit an observation  | Photo limits, timestamps, GPS/manual confirmation, local persistence, explicit submission |
| `/reports/[reportId]`                       | Understand my submitted evidence and AI state | Private photo/location, AI labels, eligible retries and immutable originals               |
| `/reports/[reportId]/correct`               | Submit a linked correction                    | Original remains unchanged; fresh photo and confirmation                                  |
| `/offline`                                  | Resume this account's device-local drafts     | No auth bypass, no cached private server pages, no background auto-submit                 |

## Staff structure: proposal, not implemented authorization

A unified staff workspace is the preferred future information architecture:

- Operations: classification pipeline health and exceptions.
- Analytics/hotspots: authorized aggregate signals, not private-coordinate public maps.
- Institutional response: sandbox demonstration first, after its data and permissions are specified.

`/staff/*` route names in wireframes do not prove these routes or role boundaries exist. The current token-gated development `/ops` must not be exposed as a production staff login by wrapping it in a new layout.

## Design decisions versus requirements

**Current design direction:** neutral canvas, paper surfaces, dark ink, limited sea-green actions, local SVG icons, sentence-case labels, aligned content and responsive sidebar/drawer navigation.

**Optional implementation choices:** exact hue, card radius, icon shape, sidebar width and the public entry page composition. These can change without changing the reporting contract.

**Not optional product constraints:** private ownership, AI-suggestion wording, separate submission/classification states, explicit location confirmation, recoverable account-bound drafts and explicit submission.

## Work sequence

1. Finish the reporter UI as one coherent responsive application; review English and Kiswahili at 390, 768 and 1440px.
2. Complete a scoped end-to-end reporter acceptance run, distinguishing local/mock evidence from hosted/live/device evidence.
3. MapLibre/Stadia online correction is implemented locally under MVUVI-MAP-01; complete hosted/provider privacy, physical-device and coverage acceptance separately. Offline tile downloads remain excluded.
4. Define the broader fisherman dashboard modules and sandbox institutional workflow from the concept note, rather than inventing them in the UI.
5. Resolve verification/reward policy before implementing rewards or verified-incident routing under an automated-first model.
6. Validate the existing PWA layer on target devices; do not treat installation as another website redesign.

This document records scope and gaps. It does not authorize deployments, external services, production data access, new providers or backend changes.
