# Two-model photo demo v1

**Status:** Authenticated local demo only; not a report-submission or production contract.

## Purpose and boundary

`POST /api/image-analysis/classify` accepts one JPEG, PNG, or WebP image up to 10 MiB and sends the same in-memory image bytes to the existing waste and fish inference endpoints concurrently. The browser talks only to the Mvuvi route; the server-side ML bearer token is never returned to the browser.

This is an explicit demo, not the waste-report flow. It does not create a report or classification job, persist the image or either result, assign a location, or change human review/verification state. The waste and fish outcomes are separate and may fail independently. A synthetic request/report UUID is supplied to the waste contract only to satisfy its required fields; it does not refer to a saved report.

## Upstream calls

- Waste: existing `POST /v1/classify` via `HttpMlClassificationClient`, with the v1 contract, request ID, synthetic report ID, and image bytes.
- Fish: existing `POST /v1/species/classify` with contract version 1 and `topK=3`.

This demo forces the live, authenticated HTTP adapter for both requests even if the report worker is configured with `ML_MODE=mock`; it must not mix a mock waste output with a live fish output. If the configured service or token is unavailable, that model is shown as failed rather than substituted with mock data.

The route starts both requests concurrently and returns `200` with per-model results after both settle. Model failure is represented within that model's result and does not discard the other model's output. Input and authentication errors use an HTTP error response; inference/configuration failures are represented independently in the model results. Responses use `Cache-Control: private, no-store`.

Success envelope:

```json
{
  "requestId": "<uuid>",
  "persistence": "none",
  "waste": {
    "status": "completed",
    "result": { "outcome": "completed", "labels": [], "model": {} }
  },
  "fish": {
    "status": "failed",
    "error": {
      "code": "CLASSIFICATION_FAILED",
      "message": "The fish-species model could not process this photo."
    }
  }
}
```

The completed waste result follows `docs/contracts/ml-classification-v1.md`; the completed fish result follows `docs/contracts/species-classification-demo-v1.md`. These result objects are not verification decisions or fisher-confirmed catch records.

## Interpretation limits

The waste detector remains the single-class `waste` suggestion. The fish classifier ranks the whole image and is not a detector. It cannot locate individual fish or produce per-fish school/mixed-catch identities. Its existing single-fish demo is not validated on schools, mixed catches, or detector crops; do not interpret its top-ranked label as a confirmed species. A future report-linked workflow requires explicit fish-present consent/intent, localization, separately attributed results, partial-failure semantics, human confirmation, and a reviewed data contract; this demo does not satisfy those requirements.
