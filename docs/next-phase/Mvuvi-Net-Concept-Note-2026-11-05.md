> Historical concept: current wording and scope are in `Mvuvi-Net-Concept-Note-2026-11-07.md`. Do not use this earlier version to dispatch work or restore retired features.

# Mvuvi Net Concept Note

## Fisheries operations and coastal environmental monitoring

Prepared by the Mvuvi Net team | 5 November 2026

## Project overview

Mvuvi Net is a proposed coastal data and operations service that makes fisheries recordkeeping easier and helps environmental partners document coastal waste. It combines data collection, AI-assisted analysis and human verification to produce useful landing records, receipts, maps and referral reports. The initial focus is a small, testable prototype for the Mombasa coastal context, followed by validation with participating users and organisations.

Our goal is to support fishing livelihoods through simpler landing operations while providing better evidence about threats to the coastal environment on which those livelihoods depend. Fishers and Beach Management Unit staff use an assisted landing workflow. Mvuvi Net operators and environmental partners perform pollution monitoring. Both workflows connect through an assigned coastal site, with separate permissions and records.

## The problem and its context

Kenya's coastal fisheries face pressures that include overfishing and the capture of juvenile fish. A University of Nairobi Maritime Centre sector assessment prepared for UNEP's Nairobi Convention in February 2023 discusses these pressures in small-scale coastal reef fisheries [1]. This supports the need for better fisheries information; it does not establish a current overfishing rate for a proposed Mombasa pilot site.

Coastal pollution is a related environmental challenge. UNEP's Go Blue programme describes an integrated approach to coastal development, pollution and ecosystem management in Kenya [2]. The IMO and FAO OceanLitter Programme also identifies Kenya's action plan on marine plastic from sea-based sources [3]. These provide a basis for connecting fisheries livelihoods with coastal environmental monitoring.

Mvuvi Net addresses two operational questions: how can an attendant record a landing with less repeated work, and how can an environmental operator turn an image into evidence that another organisation can review and act on? The extent of local paperwork, delays, disputes and monitoring gaps must be established with users. We do not assume all BMUs operate in the same way.

## Goal and objectives

The overall goal is to make coastal fisheries operations more manageable and strengthen the evidence available for environmental action.

- Simplify landing, weighing, catch recording and receipt retrieval for fishers and BMU attendants.
- Use existing species identification models to assist entry, with human confirmation and correction.
- Enable Mvuvi Net operators and environmental partners to document suspected waste using phone or drone imagery.
- Preserve original evidence, location provenance and human review before referral preparation.
- Test whether the service saves time, improves record quality and offers enough value for an organisation to pay for its delivery.

## Users beneficiaries and responsibilities

Fishers are the principal beneficiaries of easier landing records and clearer receipts. An attendant operates a shared station, so a fisher does not need a personal smartphone or an environmental reporting duty to participate. BMU staff use authorised records to support their work; Mvuvi Net complements their role.

Mvuvi Net operators and prospective environmental partners collect imagery, review observations and prepare reports within assigned permissions. This avoids requiring fishers to handle phones or collect monitoring evidence while working on the water. Any reduction in exposure or device loss is an intended design benefit to evaluate, rather than a measured safety result.

Prospective paying customers include BMUs, organisations sponsoring fisheries digitisation and environmental programmes requiring reviewed monitoring reports. Partnerships, purchasing decisions and operating responsibilities must be agreed before a pilot. Platform registration, BMU membership and official licensing remain separate matters; an account is not government approval.

## How the two workflows connect

Fishing livelihoods depend on fish resources and the coastal environment. Mvuvi Net serves that shared context through two practical services: accountable landing records and reviewed environmental evidence. The common site makes it possible to organise both services around the same community without imposing both jobs on every user.

A role-filtered site overview can display recorded landing activity alongside reviewed environmental observations. It must not imply that a particular waste observation caused a catch decline. Catch records alone cannot diagnose overfishing: scientific assessment may also require fishing effort, gear, size, season, coverage and independent ecological evidence. Likewise, identifying waste does not establish fish mortality or successful cleanup.

## Fisheries workflow

An authorised attendant selects the site, fisher or participant, landing and batch. The attendant records the container tare and captures a stable gross weight, or enters an attributable manual reading. The app calculates net weight, shows the measurement source and asks for confirmation. A separate authorised verification produces a retrievable landing summary or receipt, with corrections retained in history.

A species model may suggest an identification from a suitable sample image. A person confirms or corrects it before it becomes part of the batch record. The prototype does not infer the contents of an entire mixed catch from one photograph, certify juvenile compliance or automatically count fish. Additional species require suitable labelled examples and evaluation.

The scale connector submits through the application, which checks permissions and batch binding. Repeating the same captured event must not create another measurement or overwrite a verified record. One station serves many fishers; it does not guess the fisher's identity from a reading.

## Environmental workflow

A Mvuvi Net operator or assigned partner captures or imports imagery and submits it with the site, observation details and known capture information. The system retains the original privately, with a checksum and survey reference. Drone camera coordinates remain separate from the estimated or confirmed position of the observed waste.

The waste model offers an optional detection suggestion. An authorised human reviews the image and context, corrects the suggestion where necessary and prepares an evidence package for referral. A failed prediction or no detection does not prevent human review. Suspected oil or chemical pollution requires human assessment and appropriate referral; the generic waste model does not diagnose it.

Preparing or downloading a report does not notify an authority. An actual external handoff, acknowledgement, reported action or resolution evidence is recorded separately when available. The first prototype covers identification, documentation and referral preparation. Waste collection logistics, recycling transactions and verified cleanup are outside that scope.

## New changes to the project

- **A clearer service:** data collection and analysis now support complete landing and environmental evidence workflows, with useful outputs for each user.
- **A lighter fisher experience:** attendants run the shared landing station; fishers are not required to collect pollution evidence or own smartphones.
- **Partner and operator monitoring:** environmental imagery and review are assigned to Mvuvi Net and participating organisations, with explicit access boundaries.
- **Focused hardware connections:** simulated weighing connects to a selected batch; drone photographs enter the private evidence workflow through file import.
- **Accountable AI:** species and waste models assist people; predictions remain distinct from human decisions and external outcomes.
- **One coastal context:** site records connect the services while protecting private catch and income information from unrelated environmental access.

## Technology and current readiness

The proposed architecture retains the existing Next.js and TypeScript application, PostgreSQL with Prisma, a Python model service and MapLibre mapping. The app controls persistence and access; model services return suggestions through agreed interfaces. ESP32 and HX711 components support the current Wokwi weighing simulation. The physical scale adapter will depend on the actual equipment protocol.

The repository already contains private reporting, human review, catch records and model integration foundations. The team has species and waste models; their presence does not establish local field accuracy. The Wokwi station has been compiled and exercised independently for tare, capture and replay. It currently produces serial events rather than saving measurements into Mvuvi Net.

The planned work adds site permissions, verified landings and receipts, authenticated measurement ingestion, partner survey provenance and referral preparation. Phone-accessible private storage, real device connectivity and waste-model suitability for aerial imagery still require implementation or testing. Original image import is the first drone integration; live flight control is unnecessary for the initial workflow.

## Proposed business model

We propose testing a setup fee for configuration and training, followed by a subscription or service agreement for software, support and reporting. A sponsoring organisation could fund access for a participating landing site. Environmental monitoring may be priced separately where it includes field operations and human review. Prices and willingness to pay remain untested.

Costs must include hosting, private media storage, model inference, connectivity, equipment, maintenance, staff time, training, travel and customer support. Contribution per customer is revenue less direct delivery cost; operating profit also deducts shared overhead and other applicable expenses. Shared equipment and capture-once records may reduce delivery effort, but savings require comparison with an observed baseline.

The team has no project financial records demonstrating revenue, profit or customer savings. Pilot funding would support validation, rather than establish recurring revenue. Selling raw personal data is not the proposed starting revenue model; access and sharing must follow agreed purposes and permissions.

## Hackathon delivery and team allocation

The software target is Monday 9 November 2026, with Tuesday 10 November reserved for actual equipment and connectivity tests. The demonstration should complete one landing using manual or simulated weighing, retrieve its receipt, and complete one partner observation using an imported image through human review and referral export.

One developer owns frontend, backend, database, permissions and application testing. The project owner leads AI and ML, GIS semantics, drone evidence and IoT adapters. Bounded agent tasks support these owners through agreed interfaces, a shared task ledger and independent review. Implementation starts with baseline checks and accepted contracts, then landing and environmental features, followed by integration and acceptance.

## Pilot evaluation and expected contribution

A proposed pilot begins with user interviews and observation at a willing site, followed by a limited trial under agreed responsibilities. It should measure landing completion time, required-field completeness, corrections, duplicate handling, receipt retrieval, evidence-review time, report completeness, model errors and delivery costs. Record sample sizes, periods and conditions; do not invent baseline values.

Pilot approval should depend on usable workflows, appropriate access, reliable saved records and willingness to continue or pay. The intended longer-term contribution is better operational information for fisheries management and environmental response, with livelihood benefits evaluated over time. The hackathon prototype cannot by itself demonstrate reduced overfishing, recovered fish stocks, increased fisher income or cleaner seas.

## Sources and project references

[1] University of Nairobi Maritime Centre. _Sector Report on Fisheries and Aquaculture_, prepared for UNEP Nairobi Convention, February 2023, especially the coastal fisheries discussion on PDF pages 7 and 8. https://www.nairobiconvention.org/clearinghouse/sites/default/files/FISHERIES%20AND%20AQUACULTURE%2013062023.pdf

[2] United Nations Environment Programme. _Go Blue Beach Clean Up_, description of integrated coastal and land-sea planning. https://www.unep.org/events/unep-event/go-blue-beach-clean

[3] IMO and FAO OceanLitter Programme. _Kenya_, including the National Action Plan on Marine Plastic from Sea-Based Sources 2023 to 2032. https://oceanlitter.imo.org/progress-chart/participating-countries/kenya

Project scope and readiness are based on the Mvuvi Net repository and team decisions as of 5 November 2026. Implementation detail: [team work packages](https://github.com/stackjitsu/mvuvi/blob/849127e5a7c2b93c316f966aca26eca6b5aa12cb/docs/handoffs/next-phase/08-work-packages.md). External sources establish the problem context, not Mvuvi Net outcomes or endorsement.
