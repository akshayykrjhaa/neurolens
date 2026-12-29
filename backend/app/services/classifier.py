import time
from dataclasses import dataclass
from pathlib import Path
from threading import Lock

import keras
import numpy as np
from PIL import Image

from app.services.heatmap import build_cam_model, grad_cam, to_data_url
from ml.config import CLASS_NAMES
from ml.data import prepare_image, to_array
from ml.model import LAST_CONV


@dataclass(frozen=True)
class Prediction:
    probabilities: dict[str, float]
    heatmap: str
    inference_ms: int

    @property
    def label(self) -> str:
        return max(self.probabilities, key=self.probabilities.__getitem__)

    @property
    def confidence(self) -> float:
        return self.probabilities[self.label]


class Classifier:
    """Wraps the trained model. One prediction runs at a time to keep CPU use bounded."""

    def __init__(self, model: keras.Model) -> None:
        self._cam_model = build_cam_model(model, LAST_CONV)
        self._lock = Lock()
        self.predict(Image.new("RGB", (128, 128)))  # Warm up, so the first real scan is quick.

    @classmethod
    def from_file(cls, path: Path) -> "Classifier":
        return cls(keras.models.load_model(path))

    def predict(self, image: Image.Image) -> Prediction:
        batch = to_array(prepare_image(image))[np.newaxis]
        started = time.perf_counter()
        with self._lock:
            probabilities, activation = grad_cam(self._cam_model, batch)
        elapsed = time.perf_counter() - started
        return Prediction(
            probabilities={
                name: float(np.clip(p, 0, 1))
                for name, p in zip(CLASS_NAMES, probabilities, strict=True)
            },
            heatmap=to_data_url(activation, image.size),
            inference_ms=round(elapsed * 1000),
        )
