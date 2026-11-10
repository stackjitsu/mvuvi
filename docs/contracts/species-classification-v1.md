# Fish species classification contract v1

**Status:** Beta contract for the BMU species suggestions. Not approved for hosted/production use. The standalone `/species-demo` page and its `POST /api/species/classify` endpoint were removed on 2026-11-10.

## Scope

The service accepts one JPEG, PNG, or WebP image containing one clearly visible fish and returns up to three candidate species from the saved 36-class classifier. It is synchronous and does not persist the photo. It is not validated for schools, mixed catches, substantially occluded fish, or species outside the model's classes.

The current model is a scikit-learn classifier trained on frozen `hf-hub:imageomics/bioclip` image embeddings. The service loads the local trusted joblib bundle and the BioCLIP encoder. The joblib file is executable serialization: configure it only to a project-owned artifact, never a user-uploaded file.

## Species names and facts

The checked-in `src/features/species/species-catalog.json` holds a sourced profile for each scientific label. It is not shown in the app yet; when it is, the lookup makes no network request and does not send the photo to a reference provider. The catalog covers all 36 classifier classes. English common names are from the iNaturalist Taxa API (`locale=en`). Kiswahili vernacular names and their country attribution are from FishBase ComNamesXML; family, environment/depth, distribution, and maximum recorded length are from FishBase species summaries. Each profile links to its source record. The snapshot was retrieved 2026-10-26.

Regional names are shown with FishBase's country label (Kenya or Tanzania), not presented as Mombasa-approved terms. Names can be shared across species or vary by landing site. Six classes have no Kiswahili entry in the queried source and are intentionally left without a guessed local name. Local fishers/KMFRI should validate the terminology before it is treated as accepted locally. FishBase facts remain in source English; maximum length is a recorded maximum, not a typical catch size. Review upstream data-use terms before any hosted or commercial use. No market-price data is included.

## Mvuvi application endpoint

The only caller is `POST /api/v1/ops/sites/{siteId}/batches/{batchId}/species-analysis`, which requires an attendant assigned to the station and accepts `multipart/form-data` with one `image` field. The image must be a non-empty JPEG, PNG, or WebP no larger than 10 MiB. The route calls `classifySpeciesPhoto` in `src/server/ml-adapter/species.ts`, which forwards the image to the configured server-side ML service and checks the response. The browser never receives the ML service bearer token and the photo is not persisted. Only the suggestions, the model identity and a hash of the image are stored, so a repeated request with the same key is answered without a second model call.

## ML-service endpoint

`POST /v1/species/classify` requires the same bearer authentication as the local ML service. Form fields:

- `image` (required)
- `contractVersion=1` (optional; defaults to 1)
- `topK=3` (optional; integer 1–3)

Success shape:

```json
{
  "contractVersion": "1",
  "outcome": "completed",
  "suggestions": [{ "label": "Siganus sutor", "score": 0.71, "rank": 1 }],
  "scoreSemantics": "uncalibrated_classifier_score",
  "model": {
    "id": "mvuvi-fish-species-demo",
    "version": "<bundle-sha256>",
    "encoder": "hf-hub:imageomics/bioclip",
    "classes": ["..."],
    "device": "cpu"
  },
  "processedAt": "2026-10-26T12:34:56Z",
  "durationMs": 250,
  "note": "Suggestions apply to a single clearly visible fish; not validated for mixed catches or schools."
}
```

The score is a classifier ranking score, **not a calibrated probability or confidence**. The UI presents the top three as suggestions and asks the user to confirm them. It does not force an out-of-class image into a verified species decision.

## Model artifact and runtime

Place the trusted `fish_species_models_and_metadata.joblib` at:

`ml-service/models/fish-species-demo/fish_species_models_and_metadata.joblib`

This model directory is ignored by Git. The service uses the bundle's `all_data_demo_classifier` and ordered `classes`; it downloads/loads the matching BioCLIP encoder through OpenCLIP unless the weights are already cached. The evaluated classifier remains in the bundle for reproducibility and must not be substituted for the all-data demo classifier in the UI.

## Limitations

- One image-level classifier cannot locate each fish in a school or mixed catch; that requires a separately trained detector/segmenter and per-fish annotations.
- A success on a few clear images is a smoke check, not evidence of general accuracy. Record fresh, held-out local images and per-species metrics before making performance claims.
- Suggestions stay separate from the landing's saved species and from checker verification: a person always decides the species.
