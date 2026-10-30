# Partner data exchange — discussion draft

**Status:** Product and technical discussion draft only. This is not a signed agreement, legal advice, approved data-sharing arrangement, or commitment by Mvuvi or any partner. No partner, forecast provider, API, response SLA, data licence, or transfer has been approved. **Reviewed:** 2026-10-29.

## Purpose

Explore a two-way coastal information and assistance workflow: Mvuvi may provide agreed, privacy-screened community evidence; a partner may return attributed marine context and/or an acknowledgement or response status. The exact partner and reciprocal services must be agreed before implementation or external sharing.

## Proposed exchange

| Mvuvi may provide, only if authorized                                                                                                                   | Partner may return, only if agreed                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Aggregate counts of waste reports or field observations by an agreed coarse area and time window, with reporting volume and review state kept explicit. | Official marine forecast or sea-condition context with source, attribution, issue time, validity window, coverage, units, uncertainty/caveats, and update cadence. |
| A specific human-reviewed case summary only where an approved operational purpose, access policy, and legal basis/consent allow it.                     | An acknowledgement, request for follow-up, referral, or response status with the responsible organization, timestamp, and status definition.                       |
| Voluntary fisher-entered catch/effort summaries only after the required effort, consent, aggregation, and use rules are approved.                       | A documented contact/escalation route and any agreed assistance or response process.                                                                               |

These are proposals, not currently enabled transfers. Catch/sales records are not inferred from images, and environmental context does not establish pollution, fish abundance, or overfishing.

## Privacy and evidence boundaries

- Exact report/fishing coordinates, reporter identities, raw photos, and descriptions are private by default and are not part of a routine partner feed.
- Any exceptional case-level disclosure needs a separately approved purpose, access rule, minimum necessary fields, retention period, and consent/legal basis. Never silently broaden the scope.
- Aggregates need approved coarse geography, time windows, minimum distinct-reporter threshold, and small-cell suppression. Current reviewer issue-grid defaults (1 km cells, calendar month, at least five distinct reporters per cell/month/layer) are an internal reviewer surface, not automatic partner-sharing authorization.
- Human review state is distinct from an AI suggestion. Only explicitly verified evidence may be labelled verified; reports and model suggestions do not prove partner action.
- A partner acknowledgement or “response recorded” status is not evidence that a cleanup, inspection, or safety intervention occurred unless the partner explicitly reports that outcome.

## Weather response contract requirements

Before any live weather feed is selected, the source owner must confirm machine-readable access, permitted use/redistribution, attribution, coverage, refresh/update expectations, and support contact. KMD's public forecast pages are the strongest official local candidate identified so far, but the reviewed pages did not establish an API, reuse terms, or service-level commitment; do not scrape page internals or present copied bulletin values as an integration.

A future server-side adapter should preserve, at minimum:

- provider/source ID and attribution URL;
- coarse forecast-area identifier and human-readable area label (not a fisher's exact location);
- issue/publication time, provider validity start/end, retrieval time, and stale/unavailable state;
- variable value, unit, and any provider uncertainty/quality marker (for example, wind speed/direction and wave height, only when actually supplied);
- provider advisories as attributed text, without converting them into a Mvuvi “safe to go” guarantee.

The client should distinguish current, stale, unavailable, and demo-only states. The user-visible safety caveat must say that the feed is informational and does not replace official advisories or local judgment. Never display synthetic fixture values as live conditions.

For immediate official reference, the reporter dashboard links out to KMD's public [Daily Marine Forecast](https://meteo.go.ke/our-products/daily-marine-forecast/) page. This is ordinary external navigation: Mvuvi does not scrape/embed the bulletin, exchange user data, or imply a KMD partnership or API integration.

## Simulated exchange fixture

The reporter dashboard and concept sandbox may display a deliberately synthetic example to demonstrate the future UI. It uses a fictional test zone, wind `12 kn`, wave height `0.8 m`, and an illustrative `06:00–12:00 EAT` window. This fixture is not a forecast, is not sourced from KMD, does not describe current or historical conditions, and must never be used for navigation or safety decisions. The UI marks it **SIMULATION ONLY — NOT A FORECAST**.

The separate reviewer response sandbox uses an invented case and local component state. It does not send, persist, or modify any report or contact an agency. Its selector simulates organization types; it does not create agency/government roles or grant access.

## Decisions required before integration

1. Name the prospective partner, accountable data owners, and intended public-service outcome.
2. Agree which fields Mvuvi receives/provides, the purpose and lawful basis/consent, permitted audience/use, retention, deletion/correction, and whether onward sharing is forbidden.
3. Agree area geometry, aggregation/time windows, threshold/suppression policy, and whether case-level disclosure is ever necessary.
4. Confirm the provider's API or approved delivery method, schema, attribution/licence, refresh cadence, stale behavior, security, and support/SLA.
5. Define response-state vocabulary, who may update it, audit requirements, expected acknowledgement/follow-up times, and how an outcome is evidenced.
6. Approve a named disposable test environment and separately authorized test accounts before account-based acceptance; synthetic UI fixtures are not a substitute for that test.

Until these decisions are recorded and approved, keep all external data exchange disabled and all sample content visibly synthetic.
