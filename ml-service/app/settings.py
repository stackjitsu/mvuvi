from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


def _bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return int(raw)


def _float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return float(raw)


def _path(name: str, default: str) -> Path:
    return Path(os.getenv(name, default)).expanduser().resolve()


@dataclass(frozen=True)
class Settings:
    models_config: Path
    models_dir: Path
    token: str | None
    require_auth: bool
    device: str
    confidence_threshold: float
    review_threshold: float
    iou_threshold: float
    max_detections: int
    max_image_bytes: int
    max_image_pixels: int
    preload_default: bool
    preload_all: bool

    @property
    def default_model_id(self) -> str:
        return _registry_default_model_id(self.models_config)


def _registry_default_model_id(models_config: Path) -> str:
    import json

    with models_config.open("r", encoding="utf-8") as handle:
        payload = json.load(handle)
    default_model_id = payload.get("defaultModelId")
    if not isinstance(default_model_id, str) or not default_model_id:
        raise ValueError("models.json must define a non-empty defaultModelId")
    return default_model_id


def load_settings() -> Settings:
    token = os.getenv("ML_SERVICE_TOKEN")
    require_auth = _bool("ML_REQUIRE_AUTH", True)
    if require_auth and not token:
        raise RuntimeError(
            "ML_SERVICE_TOKEN must be set when ML_REQUIRE_AUTH is enabled "
            "(set ML_REQUIRE_AUTH=false only for isolated local testing)."
        )

    settings = Settings(
        models_config=_path("ML_MODELS_CONFIG", "models.json"),
        models_dir=_path("ML_MODELS_DIR", "models"),
        token=token,
        require_auth=require_auth,
        device=os.getenv("ML_DEVICE", "auto"),
        confidence_threshold=_float("ML_CONFIDENCE_THRESHOLD", 0.25),
        review_threshold=_float("ML_REVIEW_THRESHOLD", 0.55),
        iou_threshold=_float("ML_IOU_THRESHOLD", 0.7),
        max_detections=_int("ML_MAX_DETECTIONS", 50),
        max_image_bytes=_int("ML_MAX_IMAGE_BYTES", 10 * 1024 * 1024),
        max_image_pixels=_int("ML_MAX_IMAGE_PIXELS", 40_000_000),
        preload_default=_bool("ML_PRELOAD_DEFAULT", True),
        preload_all=_bool("ML_PRELOAD_ALL", False),
    )
    if settings.review_threshold < settings.confidence_threshold:
        raise RuntimeError(
            "ML_REVIEW_THRESHOLD must be greater than or equal to "
            "ML_CONFIDENCE_THRESHOLD."
        )
    return settings
