from __future__ import annotations

import hashlib
import os
import threading
import time
from pathlib import Path
from typing import Any

import numpy as np

from .errors import internal_error, model_load_failed
from .inference import decode_image
from .settings import Settings

DEFAULT_BUNDLE = Path(__file__).resolve().parents[1] / "models" / "fish-species-demo" / "fish_species_models_and_metadata.joblib"
EXPECTED_ENCODER = "hf-hub:imageomics/bioclip"


class SpeciesPredictor:
    """Local demo classifier: BioCLIP image embedding plus the saved sklearn head."""

    def __init__(self, bundle_path: Path | None = None) -> None:
        configured = os.getenv("ML_SPECIES_BUNDLE")
        selected_path = bundle_path or (Path(configured) if configured else DEFAULT_BUNDLE)
        self.bundle_path = selected_path.resolve()
        self._lock = threading.RLock()
        self._encoder: Any | None = None
        self._preprocess: Any | None = None
        self._classifier: Any | None = None
        self._classes: list[str] | None = None
        self._version: str | None = None
        self.device = "cpu"

    def load(self) -> None:
        with self._lock:
            if self._classifier is not None:
                return
            if not self.bundle_path.is_file():
                raise model_load_failed("mvuvi-fish-species-demo", f"bundle not found at {self.bundle_path}")
            try:
                # This is a local, trusted artifact supplied by the Mvuvi project owner.
                # Never point ML_SPECIES_BUNDLE at a user-uploaded or public file.
                import joblib
                import open_clip
                import torch

                bundle = joblib.load(self.bundle_path)
                if not isinstance(bundle, dict) or bundle.get("encoder") != EXPECTED_ENCODER:
                    raise ValueError("unsupported species-model bundle or encoder")
                classes = bundle.get("classes")
                classifier = bundle.get("all_data_demo_classifier")
                if (
                    not isinstance(classes, list)
                    or not classes
                    or not all(isinstance(label, str) and label for label in classes)
                    or not hasattr(classifier, "predict_proba")
                ):
                    raise ValueError("bundle is missing ordered classes or classifier")

                model, preprocess = open_clip.create_model_from_pretrained(EXPECTED_ENCODER)
                model.eval()
                model.to("cuda" if torch.cuda.is_available() else "cpu")
                self.device = "cuda" if torch.cuda.is_available() else "cpu"
                class_indices = np.asarray(classifier.classes_)
                if not np.array_equal(class_indices, np.arange(len(classes))):
                    raise ValueError("classifier class IDs do not match bundle class order")

                digest = hashlib.sha256()
                with self.bundle_path.open("rb") as handle:
                    for chunk in iter(lambda: handle.read(1024 * 1024), b""):
                        digest.update(chunk)
                self._encoder = model
                self._preprocess = preprocess
                self._classifier = classifier
                self._classes = classes
                self._version = digest.hexdigest()
            except Exception as error:  # noqa: BLE001 - mapped to service boundary
                raise model_load_failed("mvuvi-fish-species-demo", str(error)) from error

    def classify(
        self,
        payload: bytes,
        declared_media_type: str | None,
        settings: Settings,
        top_k: int = 3,
    ) -> dict[str, Any]:
        import torch
        import torch.nn.functional as functional

        decoded = decode_image(payload, declared_media_type, settings)
        self.load()
        started = time.perf_counter()
        try:
            tensor = self._preprocess(decoded.image).unsqueeze(0).to(self.device)
            with self._lock, torch.inference_mode():
                embedding = functional.normalize(self._encoder.encode_image(tensor).float(), dim=-1)
                scores = self._classifier.predict_proba(embedding.cpu().numpy())[0]
            order = np.argsort(scores)[::-1][:top_k]
            suggestions = [
                {
                    "label": self._classes[int(self._classifier.classes_[index])],
                    "score": round(float(scores[index]), 6),
                    "rank": rank + 1,
                }
                for rank, index in enumerate(order)
            ]
        except Exception as error:  # noqa: BLE001 - inference errors are bounded
            raise internal_error() from error
        return {
            "contractVersion": "1",
            "outcome": "completed",
            "suggestions": suggestions,
            "scoreSemantics": "uncalibrated_classifier_score",
            "model": {
                "id": "mvuvi-fish-species-demo",
                "version": self._version,
                "encoder": EXPECTED_ENCODER,
                "classes": self._classes,
                "device": self.device,
            },
            "processedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "durationMs": max(0, int((time.perf_counter() - started) * 1000)),
            "note": "Suggestions apply to a single clearly visible fish; not validated for mixed catches or schools.",
        }
