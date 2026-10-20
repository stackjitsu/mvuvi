# Mvuvi ML classification service (beta)

This service is the external ML boundary described by
[`docs/contracts/ml-classification-v1.md`](../docs/contracts/ml-classification-v1.md).
It wraps the current beta YOLO11s checkpoints and exposes them over HTTP so the
Mvuvi backend adapter and worker can exercise the real inference path.

The checkpoints are **not** committed to this repository. Point
`ML_MODELS_DIR` at the directory that contains them.

## Current models

Both checkpoints are single-class (`waste`) YOLO11s detectors trained at
`imgsz=640`. They are beta artifacts and are expected to be replaced.

| Registry id         | Weights                                                   | Validation mAP50 | Notes                             |
| ------------------- | --------------------------------------------------------- | ---------------- | --------------------------------- |
| `mvuvi-v3-waste-ft` | `mvuvi_v3_waste_finetune_original_data-2/weights/best.pt` | 0.7057           | Default; finetune of the base run |
| `mvuvi-v3-t4-full`  | `weights/best.pt`                                         | 0.7027           | 120-epoch base run                |

Scores returned to Mvuvi are **per-detection objectness/class confidence** from
YOLO, aggregated as the maximum detection confidence per label. They are not
calibrated probabilities and must be presented as AI suggestions only.

## Run

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

$env:ML_MODELS_DIR = "C:\path\to\checkpoints"
$env:ML_SERVICE_TOKEN = "<shared-secret>"
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

OpenAPI/Swagger UI is available at `http://127.0.0.1:8000/docs`.

## Smoke test

With the service running and `ML_SERVICE_TOKEN` set in the shell:

```powershell
python scripts/smoke.py path\to\photo.jpg
python scripts/smoke.py path\to\photo.jpg --model mvuvi-v3-t4-full
```

Exit status `0` means the service returned a contract `200` response. The
script prints the full JSON body, including `outcome`, labels, and model
version.

## Endpoints

| Method and path            | Purpose                                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `POST /v1/classify`        | Classify one report image. `multipart/form-data` with `image`, `requestId`, `reportId`, optional `modelId`. |
| `GET /v1/models`           | List registered models and load state.                                                                      |
| `GET /v1/models/{modelId}` | Load (if needed) and return model metadata.                                                                 |
| `GET /healthz`             | Liveness plus loaded-model state.                                                                           |

`POST /v1/classify` requires `Authorization: Bearer <ML_SERVICE_TOKEN>` unless
`ML_REQUIRE_AUTH=false`.

### Response

```json
{
  "contractVersion": "1",
  "requestId": "job-uuid",
  "reportId": "report-uuid",
  "outcome": "completed",
  "labels": [
    {
      "label": "waste",
      "score": 0.83,
      "scoreSemantics": "max_detection_confidence",
      "detectionCount": 3
    }
  ],
  "detections": [
    {
      "label": "waste",
      "score": 0.83,
      "box": { "x1": 0.12, "y1": 0.31, "x2": 0.44, "y2": 0.78 }
    }
  ],
  "model": {
    "id": "mvuvi-v3-waste-ft",
    "name": "Mvuvi v3 waste finetune (beta)",
    "version": "2026-10-19+a1b2c3d4e5f6",
    "trainedAt": "2026-10-19T20:41:36.174794+00:00",
    "task": "detect",
    "classes": ["waste"],
    "imageSize": 640,
    "checksumSha256": "…",
    "metrics": { "mAP50": 0.7057, "precision": 0.7785, "recall": 0.6302 }
  },
  "processedAt": "2026-10-20T12:00:00.000Z",
  "durationMs": 84
}
```

### Outcome policy

| Condition                                          | `outcome`      |
| -------------------------------------------------- | -------------- |
| No detection at or above `ML_CONFIDENCE_THRESHOLD` | `no_match`     |
| Best detection below `ML_REVIEW_THRESHOLD`         | `needs_review` |
| Best detection at or above `ML_REVIEW_THRESHOLD`   | `completed`    |

`no_match` is a valid completed answer, not an error.

### Errors

Errors use `{ "error": { "code", "message", "retryable" } }`.

| Code                           | HTTP | Retryable |
| ------------------------------ | ---- | --------- |
| `AUTHENTICATION_REQUIRED`      | 401  | no        |
| `CONTRACT_VERSION_UNSUPPORTED` | 400  | no        |
| `INVALID_REQUEST`              | 422  | no        |
| `INVALID_IMAGE`                | 422  | no        |
| `UNSUPPORTED_MEDIA_TYPE`       | 415  | no        |
| `IMAGE_TOO_LARGE`              | 413  | no        |
| `MODEL_NOT_FOUND`              | 404  | no        |
| `MODEL_LOAD_FAILED`            | 503  | no        |
| `SERVICE_OVERLOADED`           | 503  | yes       |
| `INTERNAL_ERROR`               | 500  | yes       |

## Configuration

| Variable                  | Default                      | Meaning                                             |
| ------------------------- | ---------------------------- | --------------------------------------------------- |
| `ML_MODELS_DIR`           | `./models`                   | Root that registry `path` values are relative to    |
| `ML_MODELS_CONFIG`        | `./models.json`              | Registry file                                       |
| `ML_SERVICE_TOKEN`        | unset                        | Required bearer token when auth is enabled          |
| `ML_REQUIRE_AUTH`         | `true`                       | Set `false` only for isolated local testing         |
| `ML_DEVICE`               | auto (`cuda:0` if available) | Ultralytics device string                           |
| `ML_CONFIDENCE_THRESHOLD` | `0.25`                       | Minimum detection confidence                        |
| `ML_REVIEW_THRESHOLD`     | `0.55`                       | Below this, outcome is `needs_review`               |
| `ML_IOU_THRESHOLD`        | `0.7`                        | NMS IoU                                             |
| `ML_MAX_DETECTIONS`       | `50`                         | Detections retained per image                       |
| `ML_MAX_IMAGE_BYTES`      | `10485760`                   | Upload limit (matches the app's 10 MiB photo limit) |
| `ML_MAX_IMAGE_PIXELS`     | `40000000`                   | Decompression-bomb guard                            |
| `ML_PRELOAD_DEFAULT`      | `true`                       | Load the default model at startup                   |

## Notes for the Mvuvi team

- The service is synchronous with a bounded client timeout; the Mvuvi worker
  owns durability and retries.
- The service never stores the uploaded image.
- `requestId` is the classification-job id; `reportId` is correlation only.
- The contract is implemented provisionally for the beta bridge. The separate
  ML team still owns the published taxonomy, calibration, and release process.
