from __future__ import annotations

import hashlib
import json
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .errors import model_load_failed, model_not_found
from .schemas import ModelMetadata, ModelMetrics
from .settings import Settings


@dataclass(frozen=True)
class ModelEntry:
    id: str
    name: str
    path: Path
    notes: str | None = None
    serving_label: str | None = None


@dataclass(frozen=True)
class LoadedModel:
    entry: ModelEntry
    model: Any
    metadata: ModelMetadata


class ModelRegistry:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._entries = self._read_entries(settings)
        self._default_model_id = self._read_default_id(settings)
        self._loaded: dict[str, LoadedModel] = {}
        self._load_lock = threading.RLock()
        self.inference_lock = threading.Lock()
        self.device = self._resolve_device(settings.device)

    @staticmethod
    def _read_payload(settings: Settings) -> dict[str, Any]:
        if not settings.models_config.is_file():
            raise RuntimeError(
                f"ML models config not found: {settings.models_config}"
            )
        with settings.models_config.open("r", encoding="utf-8") as handle:
            payload = json.load(handle)
        if not isinstance(payload, dict):
            raise RuntimeError("ML models config must be a JSON object")
        return payload

    def _read_entries(self, settings: Settings) -> dict[str, ModelEntry]:
        payload = self._read_payload(settings)
        raw_models = payload.get("models")
        if not isinstance(raw_models, list) or not raw_models:
            raise RuntimeError("ML models config must define a non-empty models list")

        entries: dict[str, ModelEntry] = {}
        for raw in raw_models:
            if not isinstance(raw, dict):
                raise RuntimeError("Each ML model entry must be an object")
            model_id = raw.get("id")
            name = raw.get("name")
            relative_path = raw.get("path")
            if not all(isinstance(value, str) and value for value in (model_id, name, relative_path)):
                raise RuntimeError("Each ML model entry needs string id, name, and path")
            if model_id in entries:
                raise RuntimeError(f"Duplicate ML model id: {model_id}")
            path = Path(relative_path)
            if not path.is_absolute():
                path = settings.models_dir / path
            serving_label = raw.get("servingLabel")
            if serving_label is not None:
                if not isinstance(serving_label, str) or not serving_label.strip():
                    raise RuntimeError(
                        "servingLabel must be a non-empty string when provided"
                    )
                serving_label = serving_label.strip()
            entries[model_id] = ModelEntry(
                id=model_id,
                name=name,
                path=path.resolve(),
                notes=raw.get("notes") if isinstance(raw.get("notes"), str) else None,
                serving_label=serving_label,
            )
        return entries

    def _read_default_id(self, settings: Settings) -> str:
        payload = self._read_payload(settings)
        default_model_id = payload.get("defaultModelId")
        if not isinstance(default_model_id, str) or default_model_id not in self._entries:
            raise RuntimeError(
                "defaultModelId must reference a registered model in the ML models config"
            )
        return default_model_id

    @staticmethod
    def _resolve_device(configured: str) -> str:
        if configured not in {"auto", ""}:
            return configured
        try:
            import torch

            if torch.cuda.is_available():
                return "0"
        except Exception:  # pragma: no cover - defensive fallback
            pass
        return "cpu"

    @property
    def default_model_id(self) -> str:
        return self._default_model_id

    def entries(self) -> list[ModelEntry]:
        return list(self._entries.values())

    def entry(self, model_id: str | None) -> ModelEntry:
        resolved_id = model_id or self._default_model_id
        entry = self._entries.get(resolved_id)
        if entry is None:
            raise model_not_found(resolved_id)
        return entry

    def is_loaded(self, model_id: str) -> bool:
        return model_id in self._loaded

    def loaded_ids(self) -> list[str]:
        return sorted(self._loaded)

    def metadata(self, model_id: str | None) -> ModelMetadata:
        entry = self.entry(model_id)
        return self._load(entry).metadata

    def model_for(self, model_id: str | None) -> LoadedModel:
        entry = self.entry(model_id)
        return self._load(entry)

    def _load(self, entry: ModelEntry) -> LoadedModel:
        with self._load_lock:
            cached = self._loaded.get(entry.id)
            if cached is not None:
                return cached
            if not entry.path.is_file():
                raise model_load_failed(
                    entry.id,
                    f"weights file not found at {entry.path}",
                )
            try:
                from ultralytics import YOLO

                model = YOLO(str(entry.path))
                metadata = _metadata_for(entry, model, entry.path)
            except Exception as error:  # noqa: BLE001 - surfaced as service error
                raise model_load_failed(entry.id, str(error)) from error
            loaded = LoadedModel(entry=entry, model=model, metadata=metadata)
            self._loaded[entry.id] = loaded
            return loaded


def _metadata_for(entry: ModelEntry, model: Any, path: Path) -> ModelMetadata:
    checkpoint = getattr(model, "ckpt", None)
    checkpoint = checkpoint if isinstance(checkpoint, dict) else {}
    train_args = checkpoint.get("train_args")
    train_args = train_args if isinstance(train_args, dict) else {}

    inner = getattr(model, "model", None)
    names = getattr(inner, "names", None)
    if not isinstance(names, dict):
        names = getattr(model, "names", None)
    if entry.serving_label is not None:
        classes = [entry.serving_label]
    elif isinstance(names, dict):
        classes = [str(names[key]) for key in sorted(names)]
    elif isinstance(names, list):
        classes = [str(name) for name in names]
    else:
        classes = ["waste"]

    image_size = train_args.get("imgsz", 640)
    if isinstance(image_size, (list, tuple)) and image_size:
        image_size = image_size[0]
    try:
        image_size = int(image_size)
    except (TypeError, ValueError):
        image_size = 640

    checksum = _sha256(path)
    trained_at = checkpoint.get("date")
    trained_at = trained_at if isinstance(trained_at, str) else None
    version = f"{(trained_at or 'unknown')[:10]}+{checksum[:12]}"

    metrics = _metrics(checkpoint.get("train_metrics"))

    task = getattr(model, "task", None) or train_args.get("task") or "detect"

    return ModelMetadata(
        id=entry.id,
        name=entry.name,
        version=version,
        trainedAt=trained_at,
        task=str(task),
        classes=classes,
        imageSize=image_size,
        checksumSha256=checksum,
        metrics=metrics,
    )


def _metrics(raw: Any) -> ModelMetrics | None:
    if not isinstance(raw, dict):
        return None

    def value(*keys: str) -> float | None:
        for key in keys:
            candidate = raw.get(key)
            if isinstance(candidate, (int, float)):
                return float(candidate)
        return None

    metrics = ModelMetrics(
        mAP50=value("metrics/mAP50(B)", "mAP50"),
        mAP50to95=value("metrics/mAP50-95(B)", "mAP50-95"),
        precision=value("metrics/precision(B)", "precision"),
        recall=value("metrics/recall(B)", "recall"),
    )
    if all(getattr(metrics, field) is None for field in metrics.model_fields):
        return None
    return metrics


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()
