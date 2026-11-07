# Mvuvi: hackathon evidence and defense guide

This guide is for answering questions accurately under time pressure. It separates the real product, synthetic demo content, model experiments, published evidence, and outcomes that have not been measured. It is not a claim of efficacy or deployment readiness.

## 1. The case in one minute

### Problem

Coastal communities and coastal stewards need practical ways to turn local observations into evidence they can trust and review. Research has documented marine litter on the Kenyan coast and studied temporal patterns at Mkomani Beach. Kenyan fisheries research has also used participatory methods to fill spatial and management-information gaps. Those studies establish relevant local context and useful methods; they do **not** prove that today's reporting is universally absent, nor that Mvuvi improves outcomes.

### Proposed response

Mvuvi is a prototype connecting a field-reporting workflow with human review and distinct coastal-context views. It is designed around optional user-confirmed location, bilingual screens, offline drafts, and separation of community observations from model suggestions, forecasts, and human decisions. The current public judge experience uses synthetic, resettable simulations.

### Honest status

The flows can be demonstrated and the software checks pass. There has been no authenticated hosted acceptance or community pilot, and there are no measured user, environmental, fisheries, safety, or agency-response outcomes. The next proof point is locally co-designed validation—not a stronger claim about AI.

## 2. What is actually implemented

### Reporter workflow

- Photo-required waste report workflow, with model output treated as a suggestion rather than a verified fact.
- Optional, user-triggered location capture; the reporter can edit and confirm it. Precise locations are not exposed in public views.
- Offline drafts and English/Kiswahili UI.
- Voluntary catch/effort records are separate from inferred model output. The system does not infer catch quantities from images.
- Fish-species demo accepts a whole image and ranks candidate classes. It is not a school detector, mixed-catch counter, or stock estimator.

### Review and context

- Human review is distinct from model output.
- Reviewer map/aggregates are thresholded: 1 km × month × layer and at least five distinct reporters. The purpose is privacy-conscious aggregation; it does not prove a pollution incident.
- Forecast and satellite imagery, community reports, and voluntary fisheries observations are separate evidence layers. Forecasts do not create hotspots.
- A prototype coastal brief uses Open-Meteo for fixed coarse areas with attribution and timestamps. It is non-commercial-prototype-only, not KMD output, a measurement, a safety forecast, or a navigation aid. KMD remains the official safety reference.

### Public judge demo

`/demo` is no-sign-in and synthetic/local-only. USSD screens, fictional fisheries readings, agency cases/actions, and the schematic GIS layer are simulations; they do not create real reports, rewards, partner actions, or external-service requests. This is not connected to a telecom provider, live sensor, agency system, or Earth Engine/Sentinel imagery. The photo-required report flow has not been replaced by a real USSD flow.

## 3. Results: four different kinds of evidence

| Evidence type      | What we can say                                                                                                                                                     | What it does **not** establish                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Working prototype  | The reporter, reviewer, coastal-context, and synthetic public-demo flows can be shown in the prepared environment.                                                  | Adoption, usability with fishers, service availability, or partner commitment.                                                |
| Engineering checks | `npm run format`, `npm run lint`, `npm run static`, `npm run unit` (374 passed, 1 skipped), and `npm run contract` (29 passed) passed for the published change set. | Field acceptance, security certification, effectiveness, or hosted production readiness.                                      |
| Waste detector     | The registered beta has a recorded training-run validation snapshot (details below).                                                                                | Untouched test performance, local coastal accuracy, deployed performance, or a percentage of “correct answers.”               |
| Fish classifier    | A small image embedding + classification proof of concept has a prior evaluation note (details below).                                                              | Locally validated species recognition, mixed-catch identification, or the current demo head's held-out performance.           |
| Outcomes           | Not measured.                                                                                                                                                       | Pollution reduction, safer trips, improved livelihoods, better stock status, faster agency response, or fishers' endorsement. |

The public demo's success is evidence that the demo flow works—not that the simulated service exists. Likewise, a green test suite is software quality evidence, not evidence of social impact.

## 4. Model facts: exact scope and limits

### A. Registered waste detector (`mvuvi-v3-waste-ft`)

**What the artifacts say**

- The registry labels this the single registered beta model: “Mvuvi v3 waste finetune (beta).” It is a fine-tune of the existing `mvuvi_v3_t4_full` checkpoint, with class remapping to one class: `waste`. It is not a material/subtype classifier.
- The available run configuration records a pretrained checkpoint, 640-pixel input size, batch size 8, AdamW, seed 42, a maximum of 40 epochs, and patience 10. The recorded validation history contains epochs 0 through 19 (20 rows). The available artifacts do not establish why the run stopped at epoch 19.
- Best recorded validation row by mAP@0.5:0.95 is epoch 9: precision **0.77846**, recall **0.63023**, mAP@0.5 **0.70569**, mAP@0.5:0.95 **0.39478**. The final recorded row (epoch 19) is precision **0.74191**, recall **0.64024**, mAP@0.5 **0.69871**, mAP@0.5:0.95 **0.39435**.
- These are validation metrics from the training run—not an independent, untouched test set. Precision/recall depend on the threshold and validation composition. mAP is not ordinary classification “accuracy.”

**What we cannot yet audit**

The run's `args.yaml` points to a training-data YAML on a Google Drive path not present in the current checkout. The exact per-split image/annotation counts, full source/license manifest, and leakage audit for this run are therefore not verifiable from the available local artifacts. Do not invent them. Dataset provenance/credit confirmation is still a separate task. A different waste-data preparation report covers 1,325 prepared images and hash-duplicate checks, but do not attribute that count to this registered checkpoint without confirming that it is the exact dataset/split used.

**Coastal-domain caution**

A separate, earlier eight-photo check of a V3 baseline is documented as a failed baseline: precision **0.0225**, recall **0.0305**, mAP@0.5 **0.00237**, mAP@0.5:0.95 **0.000434**. It was not the registered fine-tuned checkpoint above, so do not merge the runs or present it as that checkpoint's metric. It does show why the training-run validation score must not be sold as local coastal performance. The coastal pilot contains 80 photos that are not yet annotated; those are not training or test evidence.

**Plain-language answer**

> We started from an existing detector and fine-tuned it to suggest one broad label, “waste.” Its recorded validation numbers are promising enough to justify a better, carefully separated evaluation, not to claim field readiness. We still need to confirm the data lineage and test on independently annotated coastal photos.

### B. Fish-species image demo

**What the artifacts say**

- Fixed BioCLIP image encoder (`hf-hub:imageomics/bioclip`) produces 512-dimensional embeddings; a logistic-regression head with C=10 ranks 36 classes.
- The reviewed iNaturalist manifest has 300 photos across 40 taxa, listed as 247 CC-BY and 53 CC0. The selected demo set uses 288 images across 36 classes (8 images/class); four sparse taxa are omitted.
- The bundle's evaluation note records prior top-1 **0.681** and top-3 **0.875** results from an evaluated classifier **before** the demo classifier was refit on the former test images. The current demo head is fit on all 288 selected images. Therefore those figures are not a held-out score for the current demo head. The exact evaluation protocol is not sufficiently documented in the current bundle to treat it as an independently reproducible benchmark.
- The manifest's image scenario is `single_fish_observation_unverified_domain`; the set is tiny and is not validated on Kenyan landing-site photos. It is not balanced enough to support broad claims about species coverage.

**Scope boundary**

This is whole-image, single-fish classification. A mixed catch or school must first be localized into individual fish crops, and the crop classifier then needs locally representative training and independent evaluation. Do not claim per-fish school detection, catch counts/weights, or fish-stock estimates.

**Plain-language answer**

> The fish demo tests whether generic visual embeddings can rank a few candidate species from a single-fish photo. It is a small proof of concept using licensed iNaturalist images, not a Kenyan fisheries model. The top-1/top-3 numbers belong to an earlier evaluation head, not the current all-data demo head.

### C. Keep unrelated runs separate

There are other waste experiments and dataset-preparation artefacts under `plastic_v2`, and a separate very small coastal pilot. They are not automatically the registered `mvuvi-v3-waste-ft` model. In a presentation, name the model/run and the evaluation split every time; do not select whichever metric looks best across unrelated runs.

## 5. Literature: what it supports, and what it does not

### Kenyan coastal litter

1. **Okuku, E. O., et al. (2020).** “Marine macro-litter composition and distribution along the Kenyan Coast: The first-ever documented study.” _Marine Pollution Bulletin_. [https://doi.org/10.1016/j.marpolbul.2020.111497](https://doi.org/10.1016/j.marpolbul.2020.111497)  
   The study surveyed six beaches in Kilifi, Mombasa, and Kwale Counties; its abstract reports plastics and foam among the most abundant categories and about 88% of collected litter as local products. If using that figure, always say it is this study's finding across its six sampled beaches and period—not today's Mombasa baseline, a coast-wide current estimate, or a Mvuvi result.

2. **Okuku, E. O., et al. (2021).** “Temporal trends of marine litter in a tropical recreational beach: A case study of Mkomani beach, Kenya.” _Marine Pollution Bulletin_. [https://doi.org/10.1016/j.marpolbul.2021.112273](https://doi.org/10.1016/j.marpolbul.2021.112273)  
   The study reports six standing-stock surveys at Mkomani Beach in Mombasa, a Clean-Coast Index greater than 20, and monsoon-related differences in litter composition. This gives a concrete, locally situated example of why time and context matter; it is not a current coast-wide baseline or a Mvuvi measurement.

3. **Okuku, E., et al. (2021).** “The impacts of COVID-19 pandemic on marine litter pollution along the Kenyan Coast: A synthesis after 100 days following the first reported case in Kenya.” _Marine Pollution Bulletin_. [https://doi.org/10.1016/j.marpolbul.2020.111840](https://doi.org/10.1016/j.marpolbul.2020.111840)  
   A synthesis about a specific pandemic period; it is not a present-day baseline for the app.

### Kenyan fisheries and participatory evidence

4. **Wanyonyi, I. N., Macharia, D., Heenan, A., & Mangi, S. C. (2018).** “Using participatory methods to assess data poor migrant fisheries in Kenya.” _Human Dimensions of Wildlife_. [https://doi.org/10.1080/10871209.2018.1488304](https://doi.org/10.1080/10871209.2018.1488304)  
   The abstract reports participatory mapping with 14 migrant fishing vessels operating from four Kenyan landing sites, combining GPS-based fishing-intensity maps, focus-group preference maps, and logbook data. This is strong precedent for combining fisher knowledge and recorded data; it is not evidence for Mvuvi or for a current data void everywhere.

5. **Omukoto, J. O., Owiti, H., Mwakha, V. A., Munga, C. N., & Wamukota, A. W. (2018).** “Participatory assessment of priority fishery profiles in an overfished urban inshore seascape in Kenya.” _Western Indian Ocean Journal of Marine Science_. [https://doi.org/10.4314/wiojms.v17i2.7](https://doi.org/10.4314/wiojms.v17i2.7) · [Open article](https://www.ajol.info/index.php/wiojms/article/view/176616)  
   The study uses participatory scoring, focus groups, and interviews to describe differences in fishery profiles and management issues across Kenyan sites. This grounds the need for place- and fishery-specific co-design; it does not establish that an app alone resolves those issues.

### Methods and adjacent systems

6. **Kawabe, L. A., Ghilardi-Lopes, N. P., Turra, A., & Wyles, K. J. (2022).** “Citizen science in marine litter research: A review.” _Marine Pollution Bulletin_. [https://doi.org/10.1016/j.marpolbul.2022.114011](https://doi.org/10.1016/j.marpolbul.2022.114011)  
   The review analyzed 48 citizen-science initiatives across 85 publication records and found that initiatives in developing regions were underrepresented; it also notes gaps in reporting citizen-scientist information and a lack of harmonized litter categories/sizes. This supports careful local co-design and a documented annotation protocol. It is not proof that Mvuvi's synthetic workflow has been accepted by a community.

7. **Longobardi, L., Sozinho, V., Altarturi, H., Cagua, E. F., & Tilley, A.** “Peskas: Automated analytics for small-scale, data-deficient fisheries.” _SoftwareX_. [https://doi.org/10.1016/j.softx.2024.102028](https://doi.org/10.1016/j.softx.2024.102028)  
   Peskas is a relevant precedent for low-cost fisheries-data ingestion and dashboard analytics, developed for a different context. Mention it to show awareness and avoid a global-uniqueness claim. Mvuvi has not been compared head-to-head with it.

8. **Saleh, A., Sheaves, M., & Rahimi Azghadi, M. (2022).** “Computer vision and deep learning for fish classification in underwater habitats: A survey.” _Fish and Fisheries_. [https://doi.org/10.1111/faf.12666](https://doi.org/10.1111/faf.12666)  
   A broad survey of fish image/video classification in underwater habitats. It is useful background for the field, not a benchmark for Mvuvi's single-fish image demo or local-domain evidence.

### Optional global context (clearly label as global)

9. **United Nations Environment Programme (2021).** _From Pollution to Solution: A global assessment of marine litter and plastic pollution._ [UNEP report page](https://www.unep.org/resources/pollution-solution-global-assessment-marine-litter-and-plastic-pollution)  
   UNEP reports an estimated 19–23 million tonnes of plastic waste leaking into aquatic ecosystems each year. This is global context—not a Kenyan/Mombasa estimate, not a Mvuvi measurement, and not a rationale for inventing a local burden number.

10. **FAO (2015).** _Voluntary Guidelines for Securing Sustainable Small-Scale Fisheries in the Context of Food Security and Poverty Eradication._ [FAO publication](https://www.fao.org/3/i4356en/I4356en.pdf)  
    A policy framework for rights-based, participatory small-scale fisheries governance. Use as a principles reference, not as evidence of local product outcomes.

### How to phrase the literature slide

> “The problem is grounded in Kenyan coastal and fisheries research, including studies of marine litter and participatory fisheries data. That literature supports a community-informed, locally evaluated approach; it does not validate our product. Our prototype is a way to test a workflow, and the pilot must establish whether people find it useful and trustworthy.”

## 6. Differentiation without overclaiming

Do **not** argue that an image model or a dashboard is unprecedented. Related work includes citizen-science litter programs, fisheries-monitoring systems, and analytics platforms such as Peskas. A defensible difference to demonstrate is the **combination** of:

1. a community report workflow and a separate human review workflow;
2. optional, user-confirmed precise location, with privacy-thresholded aggregates rather than public point locations;
3. distinct waste, voluntary fisheries, and environmental-context evidence layers;
4. bilingual/offline-oriented reporter UX; and
5. explicit limits around synthetic demo actions, model outputs, and forecasts.

That is a product-design hypothesis, not proof that no other product has these properties. User research and a real comparison against current community/agency tools are still needed.

## 7. Suggested evaluation plan (what comes next)

### Before a local waste-model claim

1. Confirm data source, licenses/permissions, label definitions, and provenance for every training image.
2. Review and annotate the 80-photo coastal pilot with a written guide and a second reviewer/adjudication for ambiguous examples.
3. Keep location/time/source groups together when splitting; prevent near-duplicate or same-event images leaking between train and test.
4. Freeze the model, class definition, thresholds, and split before opening the test set.
5. Report precision, recall, mAP at named IoU thresholds, uncertainty, false positives/negatives by setting, and image-level failure cases; compare with a simple human/baseline workflow.
6. Evaluate across device/camera, lighting, wet/dry surfaces, object size, and coastal setting. The test set must reflect actual intended use.

### Before a local fish model claim

1. Agree on the fish taxonomy with local fisheries experts and common/local names; document synonym and ambiguous-class handling.
2. Obtain locally representative, rights-cleared single-fish photos and record capture context.
3. Separate detection/localization from species classification for schools or mixed catches; evaluate crop localization first.
4. Use a leakage-safe split by source/observer/event, report per-class results and abstention/uncertainty, and keep a genuinely untouched test set.
5. Never translate a class label into catch count, weight, stock status, or management advice without a separate validated method and explicit approval.

### Before a product/impact claim

Co-design with fishers, BMUs, reviewers, and relevant agencies. Measure task completion, draft recovery in weak connectivity, consent/location choices, report completeness, reviewer agreement/time, accessibility, and trust. Only with an appropriate baseline, follow-up, and partner data can you assess response or environmental outcomes. Do not claim pollution reduction just because a reporting screen exists.

## 8. Hard questions and short answers

**“Why is this needed if research already exists?”**  
“Existing research is valuable and Mvuvi does not replace it. The prototype asks whether ongoing field observations can be made easier to submit, review, and interpret with privacy protections. We need community and agency input to determine whether that adds value to existing practice.”

**“Why not just use WhatsApp or the official reporting channel?”**  
“We are not claiming to replace existing channels. We need to learn what communities already use and compare the friction and trust costs. Mvuvi's hypothesis is structured reporting plus a review trail and privacy controls; a pilot should test whether that is actually better for a defined task.”

**“How do you know the reports are true?”**  
“A submitted report is an observation, not automatically a verified incident. The model can only suggest; human review is separate. Any aggregation has a privacy threshold, and the app should communicate uncertainty instead of presenting every submission as fact.”

**“How can you call the map a hotspot?”**  
“Carefully: report-derived aggregates are not confirmed incidents. Forecasts are a separate environmental-context layer and never create report hotspots. The public judge map is schematic and synthetic.”

**“Are you predicting fish stocks or catch?”**  
“No. Voluntary catch/effort observations are separately entered, and the image classifier does not estimate catch quantity or stock status.”

**“Why use AI at all?”**  
“Only as optional triage assistance where it might reduce friction. A single broad waste suggestion may help organize a review queue; it must not silently submit, verify, or make a safety decision. If a local test shows the suggestion is not useful, we should simplify or remove it.”

**“Why aren't the performance results stronger?”**  
“Because we have not completed a representative, independently held-out local evaluation. The current validation numbers are a development signal, not a product guarantee. The next investment is data provenance, expert annotation, leakage-safe local tests, and community validation.”

**“Can you alert fishers when it is unsafe?”**  
“No. The prototype forecast is not a safety service and must not be used for navigation. We point users to KMD, the official source. Operational alerts would require an approved provider, operational ownership, and separate validation and authorization.”

**“When will USSD/sensors/satellite data be live?”**  
“They are not live. USSD, sensors, agency connections, and Earth Engine/Sentinel imagery require separate access, source, policy, and operating approvals. We will not imply those integrations exist.”

**“What is the business model or adoption?”**  
“Not established. We need to learn who would operate and pay for a real service, how it fits existing governance, and who is accountable for response before proposing a commercial or operational model.”

**“What is your biggest weakness?”**  
“No representative field pilot or independently validated local model result yet. We also need to finish the waste-model provenance audit and test actual low-end devices with users. We chose to make those limits visible rather than overstate readiness.”

## 9. Local project evidence to point to

- Product scope and guardrails: `docs/design/product-scope-matrix.md`, `docs/gis-fisheries-data-readiness.md`.
- Fish model contract and single-image boundary: `docs/contracts/species-classification-demo-v1.md`.
- Coastal brief and source limitations: `docs/contracts/coastal-brief-v1.md`.
- Current model registry: `ml-service/models.json`.
- Waste fine-tune run metadata/results: `C:/Users/Administrator/Documents/MvuviNetWork/mvuvi_v3_waste_finetune_original_data-2/args.yaml` and `results.csv` (local research artifact; not necessarily present in a clean clone).
- Fish dataset scope and licensing manifest: `C:/Users/Administrator/Documents/MvuviNetWork/fish-species-demo-data/README.txt`, `manifest.ndjson`, and `class_counts.csv` (local research artifacts).
- Coastal pilot status: `C:/Users/Administrator/Documents/MvuviNetWork/plastic_v2/coastal_pilot/PILOT_STATUS_AND_NEXT_STEPS.md` (separate pilot, not the registered fine-tune).
- Existing deck and talk track: `Mvuvi-Hackathon-Presentation.pptx` and `Presenter-Notes.md` in this folder.

**Final rule:** cite literature for the problem and methods; cite exact artifacts for model and software facts; label all simulated content; and say “not yet measured” for outcomes.
