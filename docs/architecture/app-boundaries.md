# App boundaries and how the apps talk

Mvuvi is three apps on one codebase, one database and one sign-in.

| App              | For                                               | Page      | Code it owns                                                                                                                                                      |
| ---------------- | ------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Landing site** | BMU attendants, checkers, assistance coordinators | `/bmu`    | `features/{bmu,trips,protected-areas}`, `server/application/{trips,protected-areas,ops}`, `app/(ops)`, `app/api/v1/{bmu,ops,tracker}`                             |
| **Fisher view**  | Fishers                                           | `/fisher` | `features/fisher`, `app/api/v1/{landings,fisher,assistance}`                                                                                                      |
| **HQ**           | Mvuvi reviewers and data engineers                | `/hq`     | `features/hq`, `server/application/hq`, `app/(hq)`, `app/api/v1/hq`                                                                                               |
| _Shared_         | Everyone                                          | sign-in   | `components`, `lib`, `contracts`, `features/{auth,locale,weather,landing,species}`, `server/{auth,ml-adapter}`, `server/application/{shared,coastal-brief}`, `db` |

## The rule

- An app may use shared code.
- An app never imports another app's code.
- Shared code never imports an app.

`tests/unit/app-boundaries.test.ts` resolves every import (alias or relative) and fails the build on a violation. When two apps need the same thing, move it to shared. The weather panel (`features/weather`) is the example: the landing site, the fisher view and HQ all use it.

## Roles

| Role                       | Where it lives                                  | App          | Can do                                                                 |
| -------------------------- | ----------------------------------------------- | ------------ | ---------------------------------------------------------------------- |
| **Attendant**              | site capability `landing_attendant`             | Landing site | Records landings and fishers, corrects returned ones, dispatches trips |
| **Checker**                | site capability `landing_checker`               | Landing site | Verifies a landing or returns it with a reason (a different person)    |
| **Assistance coordinator** | site capability `assistance_coordinator`        | Landing site | Sees the site's fisher help requests                                   |
| **Fisher**                 | any signed-in account                           | Fisher view  | Sees their own landings, sale details and sea conditions               |
| **Reviewer**               | `user.role = reviewer`, set by an admin command | HQ           | Views the aggregate issue map and weather                              |
| **Data engineer**          | not built                                       | HQ           | Would check data quality, build exports and the read-only API          |

## How the apps talk

Apps do not import each other and do not call each other. They share the database and the versioned HTTP contracts in `docs/contracts/`.

**Channels that exist today** (all inside one BMU or between a fisher and their BMU):

| Flow                          | Carried by                                                   |
| ----------------------------- | ------------------------------------------------------------ |
| Attendant to checker and back | Landing status and `LandingReviewEvent` (return reason)      |
| Fisher to BMU                 | `AssistanceRequest`, shown in the coordinator's queue        |
| BMU to fisher                 | A landing linked to the fisher's account                     |
| Boat tracker to BMU           | Tracker events, trips, SOS incidents, zone alerts            |
| Weather to all three apps     | `GET /api/v1/coastal-brief` and its HQ twin                  |
| HQ reading                    | `GET /api/v1/hq/issues/grid`, `GET /api/v1/hq/coastal-brief` |

**There is no channel between a landing site and HQ yet.** HQ cannot see landings, trips or SOS, and a BMU cannot send HQ anything.

**Proposed, not built** (typed rows with a status and an actor, not free chat):

1. **Up: reports.** HQ reads verified landings, trips and the SOS log through read-only `GET /api/v1/hq/…` endpoints. A BMU can also submit a **period report** (site, period, status `draft` / `submitted` / `accepted` / `returned`, submitter, reviewer, return reason, a frozen copy of the totals). HQ accepts it or returns it with a reason, like a checker does for a landing.
2. **Down: queries.** HQ raises a **query** on a landing (message, status `open` / `answered` / `closed`, reply). The BMU sees it in Records and answers, or fixes the record through the existing correction flow. HQ never edits a BMU record: the BMU owns its data.
3. **Privacy.** HQ sees verified landings only, with no fisher names or money. Map cells need at least 3 boats; the observation grid needs at least 5 reporters.

Rows in the shared database are the whole mechanism, so adding a channel never couples the apps' code.
