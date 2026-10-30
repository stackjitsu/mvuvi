# Mvuvi hackathon presentation — presenter notes

The companion deck is `Mvuvi-Hackathon-Presentation.pptx`. It has 12 slides, is editable, and can be rebuilt with `python scripts/build_hackathon_deck.py` from the repository root. The screenshots and crop assets are in `assets/`.

## Suggested talk track

1. **Cover — Mvuvi**: Introduce the ambition: useful, coarse coastal context for fishers and a trusted path for community observations. This is a hackathon prototype, not an operational deployment. Open the public `/demo` route for the no-sign-in interaction.
2. **Why Mvuvi**: Frame the problem from the project concept note, not from a quantified baseline. Do not claim a measured level of pollution, safety risk, service gap, or impact.
3. **Two-way loop**: Explain that context flows to fishers while voluntary observations can support review. A model suggestion and a human decision are separate states. A simulated agency handoff is not real dispatch.
4. **Prototype today**: Walk through the reporter, protected reviewer, and public judge demo. Hosted/device acceptance and operational validation are not complete.
5. **Coastal briefing**: The screen capture uses a synthetic API fixture; all shown values/timestamps are illustrative. The prototype integration requests broad fixed-area values from Open-Meteo using ECMWF WAM for waves and ECMWF IFS for weather. It is model output, not measurement, KMD output, navigation advice, or a safety alert. Open-Meteo use is approved only for a non-commercial prototype; reassess terms, attribution, rate limits, freshness, and operational fitness before production/commercial use.
6. **Public demo**: USSD, water profiles, and the GIS explorer are local-only simulations. No real report, reward, sensor reading, or provider request is created by these activities. Synthetic readings are not safety guidance.
7. **Agency workload**: All three cases, counters, routing, acknowledgments, actions, and closure are invented and in-memory. No institution or partner is connected or represented as having acted.
8. **Reviewer GIS**: Screenshot data, including the example cell/count and forecast fixture values, is synthetic. Explain the monthly 1 km/layer aggregation and suppression below five distinct reporters. Exact locations/identities are not shown on the aggregate map. Forecast and report layers are separate. The map uses a Stadia/OpenStreetMap basemap; satellite imagery is not connected. The newly eligible-cell notice is reviewer-only, in-app, session-scoped, and not a confirmed incident or safety alert.
9. **Trust and models**: The waste model is an asynchronous beta suggestion with no field-performance claim; dataset provenance/credits still need confirmation. The fish demo is a 36-class whole-image suggestion, not fish-school detection or mixed-catch identification. Fish localization and local evaluation are future work. Do not infer catch volume from model output. Catch/sales records are voluntary personal logs, not a stock assessment.
10. **Readiness**: Distinguish implemented flows from simulations and blocked connections. No real USSD service, sensor feed, satellite imagery, live partner routing, or commercial forecast use is connected. Do not imply a pilot, operational partner, or impact metric.
11. **Validation gates**: Describe the work needed before a responsible pilot: user co-design, permissions and source selection, local annotation/evaluation, approved data access, and operational governance. Do not assign dates or suggest approvals are already secured.
12. **Ask**: Invite community co-design, data/source access decisions, and operational workflow collaboration. These are requests for future collaboration; no partner commitment is claimed.

## Source and attribution references

### Project materials

- Mvuvi Net **Concept Note** (provided project material): two-way coastal-information and community-observation concept; initial focus is Mombasa coastal communities. The deck does not imply deployment there.
- `docs/design/product-scope-matrix.md`: implemented MVP boundaries.
- `docs/gis-fisheries-data-readiness.md`: imagery, environmental-data, fisheries, and evaluation readiness.
- `docs/contracts/coastal-brief-v1.md`: fixed-area forecast contract, attribution, freshness, and limitations.
- `docs/contracts/species-classification-demo-v1.md` and `src/features/species/species-catalog.json`: whole-image species demo scope and catalog sourcing.
- `docs/testing/authenticated-walkthrough-readiness.md` and `docs/testing/reviewer-acceptance.md`: hosted/authenticated acceptance limitations.

### External forecast and safety references

- Open-Meteo Marine API: <https://open-meteo.com/en/docs/marine-weather-api>
- Open-Meteo Forecast API: <https://open-meteo.com/en/docs>
- Open-Meteo terms: <https://open-meteo.com/en/terms>
- ECMWF model documentation: <https://www.ecmwf.int/en/forecasts/documentation-and-support>
- Kenya Meteorological Department (official marine information): <https://meteo.go.ke/>

Open-Meteo/ECMWF model context is explicitly distinct from official KMD guidance. Verify the current provider terms and attribution before reuse beyond this non-commercial prototype.

### Species references

- iNaturalist: <https://www.inaturalist.org/>
- FishBase: <https://www.fishbase.se/>
- BioCLIP project: <https://github.com/Imageomics/bioclip>

Species-name references and demo images do not establish local fisheries validation. Confirm image-by-image licenses/attribution before redistribution or training use. The waste dataset's provenance and acknowledgments remain to be confirmed.

## Screenshot labels

Every screenshot in the slides is a captured browser test/API fixture, not a production account or real operational record. Forecast and reviewer-map numbers shown in the screenshots are synthetic. The public demo screenshot includes only fictional/local state. Original screenshot files are retained in `assets/`; the `*-slide-crop.jpg` files are presentation crops.

## Demo sharing

The interactive page is `/demo`. A temporary ngrok preview has been shared separately; it can expire when the local tunnel stops. Do not treat that tunnel as a deployment or durable project URL.
