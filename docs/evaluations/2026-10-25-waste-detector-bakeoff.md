# Waste-detector bake-off (2026-10-25)

## Question

Can the three available checkpoints be served together, run on every image, and
have the best detector win per image? Which checkpoint should the beta serve?

## Candidates

| Label | Checkpoint | Native classes | Role |
| --- | --- | --- | --- |
| `waste-ft` | `mvuvi_v3_waste_finetune_original_data-2/weights/best.pt` | 1 (`waste`) | Current beta model |
| `t4-full` | `weights/best.pt` | 1 (`waste`) | Earlier v3 full run |
| `plastic-v2` | `plastic_v2/best.pt` | 7 (Bottle Cap, Chips Bag, Juice Box, Plastic Debris, Plastic Bag, Plastic Bottle, Plastic Cup) | Older multi-class experiment |

All three are YOLO detectors at `imgsz=640`. The beta contract exposes a single
`waste` label, so every prediction was collapsed to `waste` and ground truth
was treated as class-agnostic. This is the only way to score a 1-class and a
7-class checkpoint against the same boxes.

## Method

- Data: `plastic_v2/waste_v2` validation split, 287 images, 2,806 labeled boxes.
- Inference: Ultralytics, `conf=0.001` (for the full precision-recall curve),
  `iou=0.7`, `imgsz=640`, `max_det=300`.
- Matching: greedy by confidence, IoU >= 0.5.
- AP: 101-point interpolated AP50.
- Precision/recall/F1: at the service confidence threshold, `0.25`.
- Outcomes: the service `completed` / `needs_review` / `no_match` policy
  (`0.25` / `0.55`).
- Latency: per-image `predict` wall time on the local GPU.
- Reproduction: `ml-service/scripts/bakeoff.py` (see the docstring for the
  command).

## Results

| Model | AP50 | Precision | Recall | F1 | Mean latency |
| --- | ---: | ---: | ---: | ---: | ---: |
| `waste-ft` | **0.7141** | **0.7029** | 0.6882 | **0.6955** | 97.5 ms |
| `t4-full` | 0.7063 | 0.6553 | **0.6999** | 0.6769 | 77.9 ms |
| `plastic-v2` | 0.4205 | 0.5340 | 0.3892 | 0.4502 | 72.6 ms |

Service outcomes (287 images):

| Model | `completed` | `needs_review` | `no_match` |
| --- | ---: | ---: | ---: |
| `waste-ft` | 278 | 5 | 4 |
| `t4-full` | 280 | 5 | 2 |
| `plastic-v2` | 243 | 37 | 7 |

## Per-image selection

The “best detector wins” idea was evaluated as an offline selection rule, not
assumed to help:

| Strategy | AP50 | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: |
| `waste-ft` alone | **0.7141** | **0.7029** | 0.6882 | **0.6955** |
| Highest top score per image | 0.6089 | 0.6344 | 0.5923 | 0.6126 |
| Most detections per image | 0.6703 | 0.5902 | 0.6946 | 0.6382 |
| Oracle: best F1 per image (not runtime-usable) | 0.7271 | 0.7261 | 0.7181 | 0.7221 |

The runtime-usable selection rules are **worse** than the champion alone. The
oracle upper bound is only +1.3 AP50 / +2.7 F1 over `waste-ft`, and it uses
ground truth to choose the winner. Selecting on the highest confidence is
therefore not a safe way to combine checkpoints: a confidently wrong model can
win the image.

Per-image F1 wins were split `t4-full` 125, `waste-ft` 121, `plastic-v2` 41.
The two waste models are close and trade precision for recall; the 7-class
model is not competitive.

## Visual review

A montage at the service threshold (white = ground truth, green = prediction)
is written to `comparison.jpg` by the bake-off script. On the densest images,
`waste-ft` and `t4-full` both cover most debris; `t4-full` finds a few more
small items but also adds more false boxes. `plastic-v2` misses substantially
more labeled debris and produces fewer, less reliable boxes. The visual review
matches the metrics.

## Decision

- **Champion/default:** `mvuvi-v3-waste-ft`.
- **Selectable fallback:** `mvuvi-v3-t4-full` (contract-compatible, single
  `waste` label, close second).
- **Staged for local comparison:** `plastic-v2-benchmark`. Its seven native
  classes are collapsed to `waste` at the service boundary, so the single-label
  contract still holds, but it is not a default candidate. It scored far lower
  on the common set.
- **No per-image selection in the beta.** The usable rules underperform the
  champion; a composite would add latency and a model-selection contract
  without evidence of gain.

## Limitations

- The validation split comes from the `plastic_v2` build. The waste fine-tune
  was trained on the “original data” and its exact overlap with this split is
  unknown, so these numbers are indicative, not a clean generalization
  benchmark.
- One dataset and one threshold; no confidence calibration or production
  acceptance is claimed.
- The 7-class model is scored only on “is there waste here”, not on its native
  classes. That is intentional for this contract, but it is not a fair test of
  its original task.
- Latency is local and includes image loading; hosted latency will differ.
