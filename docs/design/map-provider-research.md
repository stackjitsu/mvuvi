# Map-provider research: reporter location correction

Research date: 2026-10-27 (local environment date).
Research-stage status: first-party documentation review and initial Stadia public-preview spot checks complete; comparative coastal Kenya visual/performance acceptance **not completed**. This research itself selected no provider, created no account, obtained no key, started no paid subscription and uploaded no report data.

Subsequent decision: the user selected Stadia evaluation, registered an account and authorized the bounded MapLibre integration, now implemented and locally reviewed under MVUVI-MAP-01. See [map-integration.md](map-integration.md) for current implementation and evidence. The recommendations and pre-implementation gates below preserve the research-stage reasoning; they do not supersede the later authorization. Production eligibility, privacy, coverage and physical-device gates remain open.

## Question and boundary

Choose a basemap for an authenticated reporter to locate and correct one observation online. This is not a hotspot, navigation, nautical-chart or offshore safety feature. MapLibre GL JS is a renderer, not a basemap provider.

Research used official pricing, legal and product documentation. Published terms/prices can change; confirm the chosen plan before purchase. This is an engineering comparison, not legal advice.

## Shortlist

| Candidate      | Renderer fit                                                                            | Published entry pricing at access time                                                                                                     | Principal constraint                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MapTiler Cloud | Official MapLibre integration example [1]                                               | Free: testing/PoC/personal/non-commercial; Flex: **USD 30/month**, extra traffic billed monthly [2]                                        | Separate session-based billing from third-party renderer tile/API requests; logo/attribution requirements and offline rights need plan-specific review |
| Stadia Maps    | Official vector documentation supports MapLibre style URLs [5]                          | Free: **200,000 credits/month**, no commercial use; Starter: **USD 20/month**, 1,000,000 credits, additional credits at USD 0.03/1,000 [6] | Credits are not report counts or map loads; determine endpoint costs and paid-plan eligibility                                                         |
| Mapbox         | Its own GL JS ecosystem; do not assume MapLibre interchangeability or licensing [9][10] | GL JS map loads: first **50,000/month free**; next 50,000 at **USD 5/1,000 loads** [9]                                                     | These prices specifically describe Mapbox GL JS loads, not arbitrary MapLibre tile use; application-category licensing also needs review               |

Mapbox's general terms state separate commercial-license requirements for certain application categories including business intelligence/analytics, and separate development/production licensing for certain vehicle-related applications [10]. Because the broader Mvuvi concept includes analytics and use by fishermen, eligibility must be clarified rather than assuming that the public self-serve allowance covers every module. This is a flag for provider confirmation, not a conclusion that Mvuvi falls within those categories.

## Kenya coverage: what is and is not verified

- MapTiler advertises global street/satellite/outdoor maps [3]. This supports including it in a Kenya shortlist; it does not establish beach, landing-site or settlement completeness.
- Stadia explicitly advertises global vector coverage and worldwide raster extent, while stating that raster detail is highest in North America, Europe and major urban centers [7]. Its coverage claim is not a guarantee of equal detail along the Kenyan coast.
- Mapbox Streets documentation describes worldwide data improvement and OpenStreetMap-derived sources [11]. No Kenya-specific accuracy or coastal-feature guarantee was established by this review.

**Conclusion:** there is documentary support for global basemap availability, but no measured evidence yet that any candidate has the best coastal Kenya coverage. Do not report Kenya coverage as accepted until a side-by-side map review is performed.

### Required geographic acceptance sample

Use public landmarks only, not real reporter locations:

1. Mombasa Island and the Likoni crossing: shoreline, roads and place labels.
2. Tudor Creek and Mtwapa Creek: water boundaries, access paths and settlements.
3. Kilifi Creek and coastal landing-site surroundings: useful detail beyond a major city.
4. Gazi/Kinondo and a less urban coastal area: label/path completeness and shoreline interpretation.

For each, compare the same viewport at neighborhood and street zoom. Record style, date, readable labels, missing access routes, shoreline anomalies and whether a reporter can place a pin without guessing. Kenyan local knowledge is needed to judge correctness. These are orientation maps, not navigational charts.

Measure cold/warm load behavior on a low-end Android device and constrained connection, plus Safari/WebGL compatibility and tile-failure fallback. A globally available map is not equivalent to fast local service.

## Terms, attribution and offline use

### MapTiler

The terms require MapTiler attribution, including the MapTiler logo for a Free account, plus OpenStreetMap/source attribution where applicable. Attribution must remain visible/readable; mobile attribution may be accessible via the permitted one-tap contextual popup [4].

The general terms prohibit redistribution without agreement and restrict derivative use, including ML training from their map content [4]. Mvuvi's photo-classification pipeline must remain separate from basemap content. This review did **not** establish permission for PWA area downloads or long-lived offline tile caching. Obtain product/plan-specific confirmation; do not treat the general terms as an offline grant.

### Stadia Maps

Terms prohibit obscuring required attribution [8]. They permit ordinary device-local performance caching according to HTTP cache headers (or seven days if no header is supplied), prohibit server-side caching except stated exceptions, and describe an offline mobile-application exception capped at **100 MB per device** [8].

Do **not** assume that the mobile-application exception automatically authorizes a browser PWA service-worker download feature. Ask Stadia to confirm PWA applicability before implementing it. Its cacheable static-map product has separate rules; it is not a blanket interactive-tile license.

The Free tier is limited to non-commercial/evaluation purposes; published paid plans allow commercial use [6][8]. A community/environmental purpose alone does not determine plan eligibility.

### Mapbox

The GL JS pricing page explains that a load is counted when a map object initializes and includes interactive tile requests within the defined load [9]. This is not a generic renderer-independent price promise. Review current product-specific terms, attribution, token restrictions, permitted client software and offline provisions before considering integration [10]. No PWA offline permission is asserted here.

### OpenStreetMap public raster service

OpenStreetMap data being open does not make the public raster servers an unlimited production hosting service. The official policy requires attribution, identifying requests and cache compliance, and prohibits bulk downloading/offline use of `tile.openstreetmap.org` [12]. Do not select those public servers as an assumed free offline backend. Self-hosting/licensed commercial hosting is a different option with its own cost and operational burden.

## Privacy

Stadia's product page states that it does not collect telemetry or track end-user map interactions [7]. Its privacy policy nevertheless lists technical information including IP address, access times and referring URLs [13]. No-telemetry claims should not be paraphrased as zero data processing.

Mapbox's terms/legal materials describe processing of connectivity/device and API-request information [10]. Provider requests must therefore be treated as third-party disclosures, not as private local-only rendering.

Before selecting **any** provider:

- Review its privacy policy, subprocessors, retention and applicable data-processing terms.
- Load the basemap only on explicit user action, with an honest disclosure.
- Never upload report photos, descriptions, account IDs or report IDs to the basemap service.
- Recognize that IP addresses and requested tile areas still disclose information to the provider.
- Use a restricted browser key where supported; it is public configuration, not a server secret.
- Keep report persistence, exact-coordinate authorization and ML calls inside their existing boundaries.

MapTiler-specific privacy and retention review remains outstanding; this research does not claim a complete privacy comparison.

## Provisional recommendation, not a provider decision

**First evaluate MapLibre + Stadia and MapLibre + MapTiler side by side.** Both have first-party MapLibre support. Stadia's published entry paid plan is lower, but different billing units and coastal detail prevent declaring it the cheaper or better production choice without measurements.

Keep Mapbox as a fallback if its cartographic quality materially improves the pilot experience and product/licensing questions are resolved. Do not choose it just because its GL JS free-load allowance is larger than a tile provider's request allowance; those units are not comparable.

For a first implementation, exclude search/geocoding, satellite, routing and offline area downloads. Browser GPS + online pin correction + manual fallback is enough to address the report-location gap.

## Public-preview spot checks (2026-10-27)

Used the providers' own websites, not demo credentials extracted into Mvuvi. No account signup or billing activation occurred.

- Stadia explorer: https://stadiamaps.com/explore-the-map/#map=13/-4.0435/39.6682
- MapTiler interactive preview: https://cloud.maptiler.com/maps/streets-v4/#12/-4.0435/39.6682

Stadia's Alidade Smooth rendered Mombasa (zoom 13), Likoni (15), Mtwapa Creek (14), Kilifi Creek (14) and the Gazi area (14). Roads, building footprints and water boundaries were visible in the inspected screenshots. Kilifi and Mtwapa included recognizable road/place labels. The Gazi sample showed fewer local labels; local landing-site completeness was not established. No tile HTTP errors were observed during the four subsequent Likoni/Mtwapa/Kilifi/Gazi page loads. This does not establish availability beyond those samples.

The subdued Alidade Smooth labels appear low contrast for outdoor field use. Compare a stronger style such as OSM Bright before adopting this default. Water geometry rendered, but no ground-truth shoreline or navigation accuracy was checked.

The initial headless canvas was blank until software WebGL rendering was explicitly enabled. Screenshots were then inspected to verify actual cartography, not merely the existence of a canvas. A 390px emulated Gazi screenshot was also captured; this is not physical-phone or Safari acceptance. Fixed waits were used for capture, not a load-time benchmark.

MapTiler Cloud redirected the Streets preview to its sign-in widget. The public Streets marketing page showed promotional content rather than an interactive Kenya map. Consequently **no MapTiler Kenya rendering result or winner is claimed**. A genuine side-by-side needs user-supplied evaluation access.

Temporary screenshots are in `/tmp/mvuvi-map-preview/`; they are not durable acceptance evidence or imported product assets. All sample centers were public approximate locations, not private report coordinates. The provider website itself loaded marketing/analytics resources; that is not evidence of what a minimal Mvuvi map integration would request.

## Gates before implementation

1. Authorize a side-by-side preview with provider evaluation accounts/keys if required. No payment without explicit approval.
2. Validate the Kenya sample and mobile performance above.
3. Confirm plan eligibility, attribution, quota limits, key restrictions and privacy terms.
4. Agree that moving a GPS pin clears the GPS accuracy claim and records the agreed provenance (`manual_entry` or an approved additive `map_selection` contract).
5. Preserve manual entry, explicit confirmation, local-draft recovery and tile-failure fallback. Do not modify service-worker tile caching in this slice.

## Primary sources

1. MapTiler MapLibre integration: https://docs.maptiler.com/maplibre/
2. MapTiler Cloud pricing: https://www.maptiler.com/cloud/pricing/
3. MapTiler maps/coverage overview: https://www.maptiler.com/maps/
4. MapTiler terms (including attribution): https://www.maptiler.com/terms/
5. Stadia vector maps documentation: https://docs.stadiamaps.com/vector/
6. Stadia pricing: https://stadiamaps.com/pricing/
7. Stadia maps/coverage and telemetry statements: https://stadiamaps.com/maps/
8. Stadia terms, especially restrictions/caching and commercial reuse: https://stadiamaps.com/terms-of-service/
9. Mapbox pricing, Map Loads for Web: https://www.mapbox.com/pricing
10. Mapbox terms: https://www.mapbox.com/legal/tos
11. Mapbox Streets v8 documentation: https://docs.mapbox.com/data/tilesets/reference/mapbox-streets-v8/
12. OSM raster tile usage policy: https://operations.osmfoundation.org/policies/tiles/
13. Stadia privacy policy: https://stadiamaps.com/privacy/

Access limitations: one Stadia quickstart returned HTTP 403; its accessible official vector documentation provided MapLibre confirmation instead. An attempted MapTiler offline guide URL returned 404, so no offline entitlement was inferred from it. This was a documentation review, not a coverage rendering benchmark or legal sign-off.
