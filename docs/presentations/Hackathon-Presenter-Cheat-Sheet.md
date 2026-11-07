# Mvuvi hackathon presenter cheat sheet

## The 30-second version

> Mvuvi is a prototype for turning coastal observations into structured, privacy-conscious information that people can review and act on. A fisher can draft a waste report, optionally attach a confirmed location, and keep it separate from an AI suggestion; a reviewer can work through submissions and see privacy-thresholded patterns. We also show fisheries and coastal-context concepts. The public demo is synthetic, and the prototype has not yet been validated in a field pilot. Our contribution today is a working, deliberately bounded workflow—not a claim that AI has solved coastal monitoring.

## A defensible problem statement

> Coastal communities and coastal stewards need practical ways to turn local observations into usable, trustworthy evidence. Peer-reviewed Kenyan research has documented marine litter on the Kenyan coast and temporal trends at Mkomani Beach; separate Kenyan fisheries studies have used participatory methods to address spatial and management-information gaps. Mvuvi tests whether one bilingual, low-connectivity-oriented workflow can make reporting, human review, and coarse contextual information easier to connect. Whether it improves reporting, response, or environmental outcomes remains to be tested with communities and partners.

**Optional local evidence (scope it precisely):** A 2020 survey of six beaches across Kilifi, Mombasa, and Kwale reported that about 88% of collected litter consisted of local products. A separate six-survey study at Mkomani Beach in Mombasa reported monsoon-related differences and a Clean-Coast Index above 20. These are study-period/site findings, not a current Mombasa-wide baseline or Mvuvi results. Full citations and caveats are in the evidence guide.

**Important nuance:** Do not say “there is no data” or “nobody is doing this.” Kenya has relevant research and existing fisheries-monitoring efforts. Say that published studies demonstrate the issue and useful methods; Mvuvi is a prototype exploring a practical, continuing workflow.

## What to show (3-minute demo)

1. **Open `/demo`.** Say: “This no-sign-in judge view is a synthetic, local-only simulation. It does not submit a real report or call a telecom, sensor, agency, or satellite service.”
2. **Show the reporting/USSD concept.** Explain that the real reporting flow remains photo-required; the USSD screen is only a simulation and does not create a real report or reward.
3. **Show the fisheries station and agency workload.** Point out the fictional readings/cases and reset control. Explicitly say these are not measurements, safety advice, or partner actions.
4. **Show the schematic GIS explorer.** Explain the distinct layers: community reports, voluntary catch/effort records, and environmental context are not interchangeable. Forecasts do not create report hotspots.
5. **Close on trust and next validation.** Exact locations are not public; human review is not replaced by a model. The next step is community co-design and an approved, annotated local pilot—not claiming impact from a demo.

Use the authenticated app at `http://localhost:3000` only if the prepared local session works. Do not improvise credentials or promise reviewer acceptance. The public tunnel is only for the synthetic `/demo` view; remind the audience of that boundary.

## The numbers worth remembering

- **Product/engineering:** the repository checks passed: formatting, lint, static checks, **374 unit tests passed / 1 skipped**, and **29 contract tests passed**. These are software checks, not evidence of user adoption or real-world impact.
- **Waste model (exploratory validation only):** best recorded validation epoch 9: precision **0.77846**, recall **0.63023**, mAP@0.5 **0.70569**, mAP@0.5:0.95 **0.39478**. This is not an untouched test-set score, not “accuracy,” and not local field performance. Dataset provenance/split details are not independently auditable from the current checkout.
- **Fish demo (exploratory, small-data result):** an earlier evaluation note records top-1 **0.681** and top-3 **0.875**. The current demo classifier was subsequently refit on all 288 selected images, including the former test images, so those figures are **not** a held-out evaluation of the current all-data demo head. It is not locally validated and does not detect individual fish in a school.
- **Field impact, fisher endorsements, agency response time, cleanup, catch trends, or safety improvements:** **not measured / no claims**.

If pressed on coastal transfer, be frank: a **separate earlier eight-photo coastal check of a V3 baseline** was documented as failed (precision 0.0225, recall 0.0305, mAP@0.5 0.00237, mAP@0.5:0.95 0.000434). It was not the registered fine-tuned checkpoint above, but it is a real warning that broad-image validation does not establish performance on coastal photos.

## How we trained the models (one breath each)

- **Waste:** We fine-tuned an existing Mvuvi V3 detector checkpoint rather than training from scratch, remapped the detection task to one class (`waste`), and trained with 640-pixel images, batch size 8, AdamW, seed 42, a 40-epoch maximum, and patience 10. The recorded run has epochs 0–19. The figures above are validation metrics. The exact training dataset manifest/split is not available in the current repository checkout, so do not claim a particular number of training images or a clean coastal test.
- **Fish:** A frozen BioCLIP image encoder produces 512-dimensional image embeddings; a logistic-regression head (C=10) ranks **36** species. The demo dataset manifest has 300 licensed iNaturalist photos across 40 taxa; 288 photos from 36 full classes (8 per class) were selected, while four sparse taxa were excluded. The stored demo head was fit on all 288. The small-image, single-fish proof of concept is not a Kenyan-market validation and cannot identify fish within mixed catches or schools.

## Likely questions

**“How good is the AI?”**  
“We have exploratory validation/evaluation numbers, not deployment-grade evidence. The waste figures are validation-only and the data lineage needs a stronger audit; the fish set is tiny and not locally validated. We will not market these as field accuracy. The immediate work is licensed/local data review, expert annotation, leakage-safe evaluation, and a separate coastal test.”

**“What makes Mvuvi different?”**  
“Our credible point of difference is the workflow and its boundaries: optional, user-confirmed location; model suggestions kept separate from reports and human decisions; privacy-thresholded reviewer aggregates; bilingual/offline-oriented reporting; and distinct environmental-context layers. There are related systems—for example, Peskas provides analytics workflows for data-deficient small-scale fisheries—so we do not claim global uniqueness. The fit and advantage for this specific Kenyan coastal workflow must be tested.”

**“Is this live USSD, sensor data, or a government system?”**  
“No. Those are simulated concepts. No telecom, sensor, agency, or government workflow is connected. Simulated actions stay local and resettable.”

**“Can fishers use it to navigate safely?”**  
“No. The forecast context is a prototype convenience, not a safety alert or navigation aid. We link to the Kenya Meteorological Department as the official safety reference.”

**“Where is the satellite imagery?”**  
“Not connected. We need approved Earth Engine project/source access and a use policy, or separate approval to evaluate a named alternative. We will not fabricate or substitute imagery.”

**“How will you prove impact?”**  
“First through a co-designed pilot: task completion and draft recovery under poor connectivity; consent and location choices; report quality; reviewer time and agreement; model false-positive/false-negative rates on a locked, representative coastal test; and fisher/agency trust and usefulness. Environmental impact requires an appropriate baseline, follow-up, and partner response data. We have not measured those outcomes yet.”

## Avoid saying

- “The model is 70% accurate,” “field-tested,” or “ready for deployment.”
- “AI identifies a school/mixed catch,” “AI measures catch,” or “the fish classifier is validated in Kenya.”
- “Real-time hotspots,” “safety alerts,” or “our forecast tells fishers where it is safe to go.”
- “Live USSD,” “live water quality,” “agency response,” “live satellite imagery,” or “government integration.”
- “We reduced pollution,” “improved livelihoods,” or any unmeasured impact/traction claim.
- “First/only/unique solution” without a real comparative landscape study.

## Close with a concrete ask

> We would value introductions to coastal fishing communities, BMUs, local researchers, and waste-management or county stakeholders for co-design; help confirming data rights and local annotation; and access to a small, ethics- and privacy-reviewed pilot. Our next proof point should be trusted local evidence and user acceptance—not a bigger model.

For the fuller evidence audit, sources, and Q&A, see [`Hackathon-Evidence-and-Defense-Guide.md`](Hackathon-Evidence-and-Defense-Guide.md) and the existing [`Presenter-Notes.md`](Presenter-Notes.md).
