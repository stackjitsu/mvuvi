# ML Classification Contract v1 — Beta Handoff

**Status:** Implemented provisionally for the beta bridge (2026-10-20). Joint review and sign-off with the separate ML team is still required before this is a published contract.
**Mvuvi owner:** ML integration owner.
**External collaborator:** Separate ML team.

## Purpose and ownership

Classify a submitted marine/coastal waste report image and return an AI suggestion. The Mvuvi backend owns durable job state, report persistence, user-facing processing status, retries, authorization, and result storage. The separate ML team owns its service, labels/taxonomy, model versions, evaluation, and inference behavior.

Report submission stays asynchronous: Mvuvi stores the report and durably queues a job before acknowledging submission. The worker calls the ML service afterwards through this bounded synchronous HTTP boundary; Mvuvi owns durability and retry scheduling.

## Beta implementation

The current beta model is a single-class YOLO11s detector (`waste`) trained at `imgsz=640`. Two checkpoints are registered:

| Registry id | Validation mAP50 | Role |
|---|---|---|
| `mvuvi-v3-waste-ft` | 0.7057 | Default beta model |
| `mvuvi-v3-t4-full` | 0.7027 | Previous beta run, selectable per request |

The service implementation and its run instructions live in `ml-service/`. Checkpoints are intentionally not committed to this repository.

## Request

`POST /v1/classify` with `multipart/form-data` and one image:

| Part | Required | Meaning |
|---|---|---|
| `image` | yes | Exactly one JPEG, PNG, or WebP image, at most 10 MiB (10,485,760 bytes) |
| `requestId` | yes | Stable classification job identifier; 1–200 characters |
| `reportId` | yes | Mvuvi report identifier for correlation only, never an authorization token; 1–200 characters |
| `contractVersion` | yes | `"1"` |
| `modelId` | no | Registered model selection; server default when omitted |

Authentication uses `Authorization: Bearer <ML_SERVICE_TOKEN>`. Credentials stay server-side and are never exposed to the browser.

The client sends both the `contractVersion` form part and the `X-Mvuvi-Contract-Version: 1` header. The service rejects a different version with `CONTRACT_VERSION_UNSUPPORTED`.

Mvuvi is responsible for sending the stored original image bytes. The ML service owns all preprocessing (EXIF orientation, RGB conversion, resizing) and does not persist the upload.

## Result

A successful response uses `200 OK` and this shape:

```json
{
  "contractVersion": "1",
  "requestId": "…",
  "reportId": "…",
  "outcome": "completed",
  "labels": [
    {
      "label": "waste",
      "score": 0.835,
      "scoreSemantics": "max_detection_confidence",
      "detectionCount": 2
    }
  ],
  "detections": [
    {
      "label": "waste",
      "score": 0.835,
      "box": { "x1": 0.12, "y1": 0.31, "x2": 0.44, "y2": 0.78 }
    }
  ],
  "model": {
    "id": "mvuvi-v3-waste-ft",
    "name": "Mvuvi v3 waste finetune (beta)",
    "version": "2026-10-19+18dd7cfb85bb",
    "trainedAt": "2026-10-19T20:41:36.174794+00:00",
    "task": "detect",
    "classes": ["waste"],
    "imageSize": 640,
    "checksumSha256": "…",
    "metrics": {
      "mAP50": 0.70569,
      "mAP50to95": 0.39478,
      "precision": 0.77846,
      "recall": 0.63023
    }
  },
  "processedAt": "2026-10-20T10:50:25.815504Z",
  "durationMs": 37
}
```

- `outcome` is `completed`, `needs_review`, or `no_match`.
- `labels` contains zero or more predicted labels. Each label carries `score`, the explicit `scoreSemantics`, and the number of contributing `detectionCount`.
- `detections` holds normalized boxes (`0..1` against the decoded, EXIF-oriented image) and per-detection scores. Mvuvi stores them for later reviewer use but does not present boxes to reporters in Slice 1.
- `model.id`, `model.version`, `model.checksumSha256`, and `processedAt` are retained with the result. `model.version` is derived from the checkpoint timestamp plus a checksum prefix so a replaced file cannot silently reuse a version.
- `durationMs` is measured inside the service.

### Labels and score semantics

The beta taxonomy is the single label `waste`. The score semantics are **`max_detection_confidence`**: a label score is the highest YOLO detection confidence for that label. It is not a calibrated probability, and it is not a percentage of the image covered by waste.

Outcome policy with the beta defaults:

| Condition | `outcome` | Mvuvi status |
|---|---|---|
| No detection at or above `ML_CONFIDENCE_THRESHOLD` (0.25) | `no_match` | `result_ready` |
| Best detection below `ML_REVIEW_THRESHOLD` (0.55) | `needs_review` | `needs_review` |
| Best detection at or above `ML_REVIEW_THRESHOLD` | `completed` | `result_ready` |

`no_match` is a valid completed answer, not an error. `needs_review` is a classification outcome; it does not mean a human reviewed the report.

## Errors

Errors use a machine-readable body:

```json
{
  "error": {
    "code": "INVALID_IMAGE",
    "message": "The uploaded image could not be decoded.",
    "retryable": false
  }
}
```

| Code | HTTP | `retryable` | Meaning |
|---|---|---|---|
| `AUTHENTICATION_REQUIRED` | 401 | false | Missing or invalid bearer token |
| `CONTRACT_VERSION_UNSUPPORTED` | 400 | false | Unsupported contract version |
| `INVALID_REQUEST` | 422 | false | Missing or malformed metadata |
| `INVALID_IMAGE` | 422 | false | Bytes are not a decodable image |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | false | Not JPEG/PNG/WebP, or declared type mismatch |
| `IMAGE_TOO_LARGE` | 413 | false | Above the byte or pixel limit |
| `MODEL_NOT_FOUND` | 404 | false | Unknown `modelId` |
| `MODEL_LOAD_FAILED` | 503 | false | Weights missing or unloadable |
| `SERVICE_OVERLOADED` | 503 | true | Temporarily unable to serve |
| `INTERNAL_ERROR` | 500 | true | Unexpected inference failure |

Client-side failures use the same shape in the adapter, with no HTTP response:

| Code | `retryable` | Meaning |
|---|---|---|
| `REQUEST_TIMEOUT` | true | No response within `ML_REQUEST_TIMEOUT_MS` |
| `SERVICE_UNAVAILABLE` | true | Connection/DNS/transport failure |
| `INVALID_RESPONSE` | true/false | Response violates this contract; mismatched identifiers are permanent |
| `CONFIGURATION_INVALID` | false | Adapter configuration is unusable |
| `PHOTO_UNAVAILABLE` | false | The stored private photo is missing or corrupt |

A service failure never deletes or invalidates the report. The worker records every attempt, retries transient failures with exponential backoff, and leaves the job failed with a retry action once the attempt budget is exhausted.

## Behavior and safety invariants

1. Report submission succeeds independently of ML availability.
2. A classification failure preserves the report, photo, and attempt history, and exposes a retry or failed status.
3. A retry refers to the existing report and classification job lineage; it never creates another report.
4. A result is displayed as an AI suggestion, never as a verified environmental finding.
5. `needs_review` is a classification outcome; it does not itself mean a human has reviewed the report.
6. Contract version, model id/version, attempt timestamps, and outcomes are retained with the result.

## Fixtures

`tests/fixtures/ml-classification/` contains the shared shapes used by Mvuvi contract tests:

- `completed.json`
- `needs-review.json`
- `no-match.json`
- `invalid-image.json`
- `transient-error.json`
- `permanent-error.json`

Application acceptance may also run the adapter in `ML_MODE=mock` with `ML_MOCK_OUTCOME` set to `completed`, `needs_review`, `no_match`, `invalid_input`, `timeout`, `transient`, or `permanent`.

## Acceptance gates

- **Application gate:** Mvuvi report submission, job recovery, state presentation, and retry behavior pass against deterministic fixtures.
- **Beta live gate:** the local `ml-service/` returns real results for both registered checkpoints, and the adapter/worker persist success, uncertainty, invalid input, timeout, transient failure, and permanent failure.
- **Published contract gate (open):** the separate ML team signs off the taxonomy, score calibration/meaning, thresholds, authentication, request limits, and release/versioning policy.

Passing the application gate does not imply live ML integration is complete. The current models are beta artifacts with mAP50 around 0.70 and are expected to change.

## Open items for the ML team

- Confirm the label taxonomy and whether detection counts or coverage should influence the outcome.
- Calibrate or replace `max_detection_confidence` with an agreed confidence meaning.
- Confirm uncertainty thresholds and whether a classless `no_match` result is acceptable.
- Confirm image limits, retention behavior, service authentication, and rate limits.
- Confirm the model version/release policy and who publishes model metadata.
