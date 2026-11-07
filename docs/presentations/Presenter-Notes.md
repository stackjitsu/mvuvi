# Mvuvi — concise, substantive pitch

**Use `Mvuvi-Pitch-Final.pptx`.** This replaces the slogan-heavy draft. Eight editable slides preserve the requested headings, with concrete pain points, a report-to-review example, model types, beneficiaries, execution, and a proposed payer/revenue model.

**Edit slide 2 with actual team names.** Detailed caveats and sources are in embedded PowerPoint notes. Rebuilding with `python scripts/build_hackathon_deck.py` overwrites manual edits. Quickly check the deck on the presentation machine.

## Talk track (about 4 minutes)

1. **Introduction / the pain:** “A coastal waste photo is only the beginning. To review it responsibly, we need the observation, its context, and a clear decision trail. We are designing for weak connectivity, language access, and privacy—not just an image upload.” These are target design pains, not findings from a completed field pilot.
2. **Group Members:** Actual names, actual contributions.
3. **Introduction / our solution:** “Someone photographs waste, adds a description and optionally confirms a location. With no signal, they save a draft. After submission, AI can suggest a waste label, but an authorized person makes a separate decision with a reason and history.” Human review does not mean dispatch or cleanup.
4. **Technical Complexity:** “YOLO11s handles waste detection. BioCLIP embeddings plus logistic regression handle a separate 36-class single-fish demo. Offline drafts, background jobs and role-based access connect the workflow. The main remaining model challenge is representative local data and evaluation.” Neither model is locally field-validated; fish classification is not mixed-catch detection.
5. **Potential Impact:** “We want fewer abandoned reports, more usable evidence and easier review. We would prove that through successful submissions, reviewer time/agreement and usefulness—not by claiming pollution reduction from a prototype.” Benefits are hypotheses, not outcomes.
6. **Creativity:** “The innovation is the trust loop: turn a photo into reviewable evidence without confusing an AI suggestion with a human decision, or exposing precise locations.” Do not claim first/only; related systems exist.
7. **Execution:** “We have built reporter/reviewer workflows, bilingual screens and offline drafts. The public demo is interactive but synthetic. Software checks passed; our next proof is community co-design and independent local evaluation.” Live USSD, sensors, agency dispatch and satellite imagery are not connected.
8. **Business Potential / Revenue Model:** “A proposed model is organizational subscriptions for reporting/review tools, plus setup, training and support. Potential buyers to interview are county waste teams and conservation NGOs. No buyer, pricing or ROI is validated. We have built the workflow; help us test whether communities and reviewers find it useful. Thank you—questions?”

## Boundaries for Q&A

- No measured adoption, financial ROI, revenue, pollution reduction, safety benefit or partner endorsement.
- Published product checks: 374 unit tests passed, one skipped; 29 contract tests passed. These are not field acceptance.
- Public `/demo` is synthetic/local-only/resettable; it creates no real report, reward, sensor reading or partner action.
- No catch quantity or stock status inferred from images; single-fish classification does not detect fish schools.
- Waste figures are validation-only, with provenance/split audit gaps. Fish prior evaluation figures do not evaluate the current all-data head on an untouched test.
- Open-Meteo forecast context is approved only for a non-commercial prototype. Not measurement, KMD output, navigation advice or a safety alert. KMD remains the official safety reference.
- Organizational subscriptions are a hypothesis, not an operating commercial offer. Provider terms and operational governance require review before commercial use. Do not sell precise locations/personal records.

## Research and model references

- Kenyan litter: <https://doi.org/10.1016/j.marpolbul.2020.111497>
- Kenyan participatory fisheries: <https://doi.org/10.1080/10871209.2018.1488304>
- Citizen-science litter review: <https://doi.org/10.1016/j.marpolbul.2022.114011>
- Peskas, an adjacent fisheries analytics system: <https://doi.org/10.1016/j.softx.2024.102028>
- BioCLIP: <https://github.com/Imageomics/bioclip>
- YOLO11: <https://docs.ultralytics.com/models/yolo11/>
- Provider terms: <https://open-meteo.com/en/terms>
- Official safety reference: <https://meteo.go.ke/>

Full audit: `Hackathon-Evidence-and-Defense-Guide.md`. More Q&A: `Hackathon-Presenter-Cheat-Sheet.md`. Literature grounds the problem; it does not establish product impact.
