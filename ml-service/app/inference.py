from __future__ import annotations

import io
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from PIL import Image, ImageOps, UnidentifiedImageError

from .errors import (
    image_too_large,
    internal_error,
    invalid_image,
    unsupported_media_type,
)
from .registry import LoadedModel, ModelRegistry
from .schemas import Box, ClassificationResponse, Detection, LabelScore, Outcome
from .settings import Settings

SUPPORTED_MEDIA_TYPES = {"image/jpeg", "image/png", "image/webp"}


@dataclass(frozen=True)
class DecodedImage:
    image: Image.Image
    media_type: str
    width: int
    height: int


def detect_media_type(payload: bytes) -> str | None:
    if len(payload) >= 3 and payload[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if len(payload) >= 8 and payload[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if (
        len(payload) >= 12
        and payload[:4] == b"RIFF"
        and payload[8:12] == b"WEBP"
    ):
        return "image/webp"
    return None


def decode_image(
    payload: bytes,
    declared_media_type: str | None,
    settings: Settings,
) -> DecodedImage:
    if not payload:
        raise invalid_image("The uploaded image was empty.")
    if len(payload) > settings.max_image_bytes:
        raise image_too_large(
            f"The uploaded image exceeds {settings.max_image_bytes} bytes."
        )

    media_type = detect_media_type(payload)
    if media_type is None or media_type not in SUPPORTED_MEDIA_TYPES:
        raise unsupported_media_type(
            "Only JPEG, PNG, or WebP images are supported."
        )
    if declared_media_type and declared_media_type not in {
        media_type,
        "application/octet-stream",
        "",
    }:
        raise unsupported_media_type(
            "The declared content type does not match the image bytes."
        )

    previous_limit = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = settings.max_image_pixels
    try:
        with Image.open(io.BytesIO(payload)) as opened:
            width, height = opened.size
            if width <= 0 or height <= 0:
                raise invalid_image("The uploaded image has invalid dimensions.")
            if width * height > settings.max_image_pixels:
                raise image_too_large(
                    "The uploaded image has too many pixels."
                )
            opened.load()
            oriented = ImageOps.exif_transpose(opened).convert("RGB")
            # YOLO sees the EXIF-oriented image, so normalized boxes must be
            # divided by the oriented dimensions, not the raw stored ones.
            width, height = oriented.size
    except (UnidentifiedImageError, OSError, ValueError) as error:
        raise invalid_image("The uploaded image could not be decoded.") from error
    except Image.DecompressionBombError as error:  # pragma: no cover - guard
        raise image_too_large(
            "The uploaded image has too many pixels."
        ) from error
    finally:
        Image.MAX_IMAGE_PIXELS = previous_limit

    return DecodedImage(
        image=oriented,
        media_type=media_type,
        width=width,
        height=height,
    )


def classify(
    registry: ModelRegistry,
    settings: Settings,
    *,
    image_payload: bytes,
    declared_media_type: str | None,
    request_id: str,
    report_id: str,
    model_id: str | None,
) -> ClassificationResponse:
    started = time.perf_counter()
    decoded = decode_image(image_payload, declared_media_type, settings)
    loaded = registry.model_for(model_id)

    try:
        with registry.inference_lock:
            results = loaded.model.predict(
                source=decoded.image,
                conf=settings.confidence_threshold,
                iou=settings.iou_threshold,
                imgsz=loaded.metadata.imageSize,
                device=registry.device,
                max_det=settings.max_detections,
                verbose=False,
            )
    except Exception as error:  # noqa: BLE001 - mapped to the v1 vocabulary
        raise internal_error() from error

    detections = _detections(results, loaded, decoded)
    outcome = _outcome(detections, settings)
    labels = _labels(detections)
    duration_ms = max(0, int((time.perf_counter() - started) * 1000))

    return ClassificationResponse(
        requestId=request_id,
        reportId=report_id,
        outcome=outcome,
        labels=labels,
        detections=detections,
        model=loaded.metadata,
        processedAt=datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        durationMs=duration_ms,
    )


def _detections(
    results: Any,
    loaded: LoadedModel,
    decoded: DecodedImage,
) -> list[Detection]:
    if not results:
        return []
    boxes = getattr(results[0], "boxes", None)
    if boxes is None or len(boxes) == 0:
        return []

    coordinates = boxes.xyxy.tolist()
    confidences = boxes.conf.tolist()
    class_ids = boxes.cls.tolist()
    classes = loaded.metadata.classes

    detections: list[Detection] = []
    for coordinate, confidence, class_id in zip(
        coordinates, confidences, class_ids, strict=True
    ):
        index = int(class_id)
        if loaded.entry.serving_label is not None:
            label = loaded.entry.serving_label
        else:
            label = classes[index] if 0 <= index < len(classes) else str(index)
        x1, y1, x2, y2 = (float(value) for value in coordinate)
        detections.append(
            Detection(
                label=label,
                score=round(min(max(float(confidence), 0.0), 1.0), 6),
                box=Box(
                    x1=round(min(max(x1 / decoded.width, 0.0), 1.0), 6),
                    y1=round(min(max(y1 / decoded.height, 0.0), 1.0), 6),
                    x2=round(min(max(x2 / decoded.width, 0.0), 1.0), 6),
                    y2=round(min(max(y2 / decoded.height, 0.0), 1.0), 6),
                ),
            )
        )
    detections.sort(key=lambda detection: detection.score, reverse=True)
    return detections


def _outcome(detections: list[Detection], settings: Settings) -> Outcome:
    if not detections:
        return "no_match"
    best = detections[0].score
    if best < settings.review_threshold:
        return "needs_review"
    return "completed"


def _labels(detections: list[Detection]) -> list[LabelScore]:
    grouped: dict[str, list[float]] = {}
    for detection in detections:
        grouped.setdefault(detection.label, []).append(detection.score)

    labels = [
        LabelScore(
            label=label,
            score=round(max(scores), 6),
            detectionCount=len(scores),
        )
        for label, scores in grouped.items()
    ]
    labels.sort(key=lambda label: label.score, reverse=True)
    return labels
