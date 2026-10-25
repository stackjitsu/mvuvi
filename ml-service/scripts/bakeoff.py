r"""Compare waste-detector checkpoints on one labeled YOLO validation split.

The beta contract has a single ``waste`` label, so ground truth is treated as
class-agnostic and every prediction is counted as ``waste`` regardless of the
checkpoint's native class names. This lets a 1-class checkpoint and a
multi-class checkpoint be scored against the same boxes.

Example (PowerShell):

    python scripts/bakeoff.py `
      --data C:\data\waste_v2 `
      --model waste-ft=C:\checkpoints\waste-ft\best.pt `
      --model t4-full=C:\checkpoints\t4-full\best.pt `
      --output C:\temp\bakeoff

The report is written to ``<output>/summary.json`` and, unless ``--no-visual``
is set, a service-threshold montage to ``<output>/comparison.jpg``.
"""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from ultralytics import YOLO

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}
IOU_MATCH = 0.5


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--data",
        type=Path,
        required=True,
        help="YOLO dataset root containing images/val and labels/val",
    )
    parser.add_argument(
        "--model",
        action="append",
        required=True,
        metavar="LABEL=PATH",
        help="Checkpoint to evaluate; repeat for each model",
    )
    parser.add_argument("--output", type=Path, default=Path("bakeoff"))
    parser.add_argument("--split", default="val", help="Split directory name (default: val)")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--conf-floor", type=float, default=0.001)
    parser.add_argument("--service-conf", type=float, default=0.25)
    parser.add_argument("--review-conf", type=float, default=0.55)
    parser.add_argument("--iou", type=float, default=0.7)
    parser.add_argument("--limit", type=int, default=0, help="Evaluate only the first N images")
    parser.add_argument("--device", default=None, help="Ultralytics device, e.g. 0 or cpu")
    parser.add_argument("--no-visual", action="store_true")
    return parser.parse_args()


def load_models(specs: list[str]) -> dict[str, Path]:
    models: dict[str, Path] = {}
    for spec in specs:
        if "=" not in spec:
            raise SystemExit(f"invalid --model value: {spec!r}; expected LABEL=PATH")
        label, raw_path = spec.split("=", 1)
        path = Path(raw_path).expanduser()
        if not path.is_file():
            raise SystemExit(f"checkpoint not found for {label!r}: {path}")
        models[label] = path
    return models


def load_gt(label_path: Path, image_path: Path) -> np.ndarray:
    with Image.open(image_path) as image:
        width, height = image.size
    if not label_path.is_file():
        return np.zeros((0, 4), dtype=np.float32)
    rows = []
    for line in label_path.read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) < 5:
            continue
        _, cx, cy, bw, bh = (float(value) for value in parts[:5])
        rows.append(
            [
                (cx - bw / 2) * width,
                (cy - bh / 2) * height,
                (cx + bw / 2) * width,
                (cy + bh / 2) * height,
            ]
        )
    return np.asarray(rows, dtype=np.float32).reshape(-1, 4)


def iou_matrix(boxes: np.ndarray, targets: np.ndarray) -> np.ndarray:
    if len(boxes) == 0 or len(targets) == 0:
        return np.zeros((len(boxes), len(targets)), dtype=np.float32)
    x1 = np.maximum(boxes[:, None, 0], targets[None, :, 0])
    y1 = np.maximum(boxes[:, None, 1], targets[None, :, 1])
    x2 = np.minimum(boxes[:, None, 2], targets[None, :, 2])
    y2 = np.minimum(boxes[:, None, 3], targets[None, :, 3])
    inter = np.clip(x2 - x1, 0, None) * np.clip(y2 - y1, 0, None)
    area_a = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    area_b = (targets[:, 2] - targets[:, 0]) * (targets[:, 3] - targets[:, 1])
    union = area_a[:, None] + area_b[None, :] - inter
    return np.where(union > 0, inter / union, 0.0)


def match(pred: np.ndarray, gt: np.ndarray) -> np.ndarray:
    """Return a boolean TP mask for predictions sorted by confidence."""
    overlaps = iou_matrix(pred[:, :4], gt) if len(pred) else np.zeros((0, len(gt)))
    matched: set[int] = set()
    tp = np.zeros(len(pred), dtype=bool)
    for pred_index in np.argsort(-pred[:, 4]) if len(pred) else []:
        candidates = overlaps[pred_index]
        best = int(np.argmax(candidates)) if len(candidates) else -1
        if best >= 0 and candidates[best] >= IOU_MATCH and best not in matched:
            matched.add(best)
            tp[pred_index] = True
    return tp


def average_precision(scores: np.ndarray, tp: np.ndarray, n_gt: int) -> float:
    if n_gt == 0 or len(scores) == 0:
        return 0.0
    order = np.argsort(-scores)
    tp = tp[order]
    tp_cum = np.cumsum(tp)
    fp_cum = np.cumsum(~tp)
    recall = tp_cum / max(n_gt, 1)
    precision = tp_cum / np.maximum(tp_cum + fp_cum, 1)
    grid = np.linspace(0, 1, 101)
    return float(
        np.mean(
            [
                float(precision[recall >= point].max()) if (recall >= point).any() else 0.0
                for point in grid
            ]
        )
    )


def score_predictions(
    preds: list[np.ndarray], gts: list[np.ndarray], service_conf: float
) -> dict:
    scores: list[float] = []
    tps: list[bool] = []
    n_gt = 0
    tp_total = fp_total = fn_total = 0
    for pred, gt in zip(preds, gts, strict=True):
        n_gt += len(gt)
        tp = match(pred, gt)
        scores.extend(pred[:, 4].tolist())
        tps.extend(tp.tolist())
        kept = pred[:, 4] >= service_conf
        kept_tp = int(tp[kept].sum())
        tp_total += kept_tp
        fp_total += int(kept.sum()) - kept_tp
        fn_total += len(gt) - kept_tp
    precision = tp_total / (tp_total + fp_total) if tp_total + fp_total else 0.0
    recall = tp_total / (tp_total + fn_total) if tp_total + fn_total else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {
        "ap50": average_precision(np.asarray(scores), np.asarray(tps), n_gt),
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "tp": tp_total,
        "fp": fp_total,
        "fn": fn_total,
        "groundTruth": n_gt,
    }


def outcomes(preds: list[np.ndarray], service_conf: float, review_conf: float) -> dict:
    counts = {"completed": 0, "needs_review": 0, "no_match": 0}
    for pred in preds:
        kept = pred[pred[:, 4] >= service_conf]
        top = float(kept[:, 4].max()) if len(kept) else 0.0
        if top == 0.0:
            counts["no_match"] += 1
        elif top < review_conf:
            counts["needs_review"] += 1
        else:
            counts["completed"] += 1
    return counts


def image_f1(pred: np.ndarray, gt: np.ndarray, service_conf: float) -> float:
    kept = pred[pred[:, 4] >= service_conf]
    tp = int(match(kept, gt).sum()) if len(kept) else 0
    fp = len(kept) - tp
    fn = len(gt) - tp
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    return 2 * precision * recall / (precision + recall) if precision + recall else 0.0


def selection_strategies(
    per_model: dict[str, list[np.ndarray]], gts: list[np.ndarray], service_conf: float
) -> dict[str, dict]:
    best_top: list[np.ndarray] = []
    most: list[np.ndarray] = []
    oracle: list[np.ndarray] = []
    for index in range(len(gts)):
        candidates = {label: preds[index] for label, preds in per_model.items()}

        def kept(label: str) -> np.ndarray:
            return candidates[label][candidates[label][:, 4] >= service_conf]

        def top(label: str) -> float:
            values = kept(label)
            return float(values[:, 4].max()) if len(values) else 0.0

        best_top.append(candidates[max(candidates, key=top)])

        def kept_count(label: str) -> tuple[int, float]:
            return len(kept(label)), top(label)

        most.append(candidates[max(candidates, key=kept_count)])
        oracle.append(
            candidates[
                max(
                    candidates,
                    key=lambda label: image_f1(candidates[label], gts[index], service_conf),
                )
            ]
        )
    return {
        "best_top_score": score_predictions(best_top, gts, service_conf),
        "most_detections": score_predictions(most, gts, service_conf),
        "oracle_best_f1": score_predictions(oracle, gts, service_conf),
    }


def render_visual(
    image_paths: list[Path],
    gts: list[np.ndarray],
    per_model: dict[str, list[np.ndarray]],
    output: Path,
    service_conf: float,
    count: int = 3,
) -> None:
    selected = sorted(range(len(image_paths)), key=lambda index: len(gts[index]), reverse=True)[:count]
    rows = []
    for index in selected:
        panels = []
        for label, preds in per_model.items():
            image = Image.open(image_paths[index]).convert("RGB")
            scale = 560 / image.width
            image = image.resize((560, int(image.height * scale)))
            draw = ImageDraw.Draw(image)
            for box in gts[index]:
                draw.rectangle(
                    [box[0] * scale, box[1] * scale, box[2] * scale, box[3] * scale],
                    outline=(255, 255, 255),
                    width=2,
                )
            for row in preds[index][preds[index][:, 4] >= service_conf]:
                draw.rectangle(
                    [row[0] * scale, row[1] * scale, row[2] * scale, row[3] * scale],
                    outline=(0, 220, 120),
                    width=2,
                )
                draw.text((row[0] * scale + 3, row[1] * scale + 2), f"{row[4]:.2f}", fill=(0, 220, 120))
            canvas = Image.new("RGB", (560, image.height + 26), (20, 20, 20))
            canvas.paste(image, (0, 26))
            ImageDraw.Draw(canvas).text((6, 7), label, fill=(255, 255, 255))
            panels.append(canvas)
        row_image = Image.new("RGB", (sum(panel.width for panel in panels), max(panel.height for panel in panels)), (20, 20, 20))
        offset = 0
        for panel in panels:
            row_image.paste(panel, (offset, 0))
            offset += panel.width
        rows.append(row_image)
    montage = Image.new("RGB", (max(row.width for row in rows), sum(row.height for row in rows)), (20, 20, 20))
    offset = 0
    for row_image in rows:
        montage.paste(row_image, (0, offset))
        offset += row_image.height
    output.parent.mkdir(parents=True, exist_ok=True)
    montage.save(output, quality=90)


def main() -> None:
    args = parse_args()
    models = load_models(args.model)
    image_dir = args.data / "images" / args.split
    label_dir = args.data / "labels" / args.split
    image_paths = sorted(
        path for path in image_dir.iterdir() if path.suffix.lower() in IMAGE_SUFFIXES
    )
    if args.limit:
        image_paths = image_paths[: args.limit]
    if not image_paths:
        raise SystemExit(f"no images found in {image_dir}")

    gts = [load_gt(label_dir / f"{path.stem}.txt", path) for path in image_paths]
    print(f"images={len(image_paths)} ground_truth_boxes={sum(len(gt) for gt in gts)}")

    per_model: dict[str, list[np.ndarray]] = {}
    summary: dict[str, object] = {
        "data": str(args.data),
        "split": args.split,
        "images": len(image_paths),
        "groundTruthBoxes": int(sum(len(gt) for gt in gts)),
        "imgsz": args.imgsz,
        "confFloor": args.conf_floor,
        "serviceConf": args.service_conf,
        "matchIou": IOU_MATCH,
        "models": {},
    }

    for label, checkpoint in models.items():
        model = YOLO(str(checkpoint))
        preds: list[np.ndarray] = []
        latencies: list[float] = []
        for index, image_path in enumerate(image_paths, start=1):
            started = time.perf_counter()
            result = model.predict(
                source=str(image_path),
                conf=args.conf_floor,
                iou=args.iou,
                imgsz=args.imgsz,
                max_det=300,
                device=args.device,
                verbose=False,
            )[0]
            latencies.append((time.perf_counter() - started) * 1000)
            boxes = result.boxes
            preds.append(
                np.column_stack([boxes.xyxy.cpu().numpy(), boxes.conf.cpu().numpy()])
                if len(boxes)
                else np.zeros((0, 5), dtype=np.float32)
            )
            if index % 100 == 0:
                print(f"  {label}: {index}/{len(image_paths)}")
        per_model[label] = preds
        metrics = score_predictions(preds, gts, args.service_conf)
        metrics["meanLatencyMs"] = float(np.mean(latencies))
        metrics["p95LatencyMs"] = float(np.percentile(latencies, 95))
        metrics["outcomes"] = outcomes(preds, args.service_conf, args.review_conf)
        metrics["checkpoint"] = str(checkpoint)
        summary["models"][label] = metrics  # type: ignore[index]
        print(
            f"{label}: AP50={metrics['ap50']:.4f} P={metrics['precision']:.4f} "
            f"R={metrics['recall']:.4f} F1={metrics['f1']:.4f} "
            f"latency={metrics['meanLatencyMs']:.1f}ms"
        )

    summary["selectionStrategies"] = selection_strategies(per_model, gts, args.service_conf)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary["selectionStrategies"], indent=2))
    print(f"summary: {args.output / 'summary.json'}")

    if not args.no_visual:
        render_visual(
            image_paths,
            gts,
            per_model,
            args.output / "comparison.jpg",
            args.service_conf,
        )
        print(f"visual: {args.output / 'comparison.jpg'}")


if __name__ == "__main__":
    main()
