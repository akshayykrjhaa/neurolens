import base64
import io

import numpy as np
from PIL import Image

from app.services.classifier import Classifier
from app.services.heatmap import HEATMAP_SIZE, MAX_ALPHA, to_data_url
from ml.config import CLASS_NAMES
from ml.data import prepare_image, to_array
from ml.model import build_model

MAX_PREDICTION_MS = 5000


def decode(url: str) -> np.ndarray:
    return np.asarray(Image.open(io.BytesIO(base64.b64decode(url.split(",", 1)[1]))))


def test_heatmap_is_transparent_where_the_model_did_not_look() -> None:
    activation = np.zeros((8, 8), dtype=np.float32)
    activation[6, 6] = 1.0
    pixels = decode(to_data_url(activation, (200, 200)))
    cell = HEATMAP_SIZE // 8
    assert pixels.shape == (HEATMAP_SIZE, HEATMAP_SIZE, 4)
    assert pixels[cell, cell, 3] == 0
    assert pixels[int(6.5 * cell), int(6.5 * cell), 3] > MAX_ALPHA * 0.8


def test_heatmap_keeps_the_proportions_of_the_scan() -> None:
    pixels = decode(to_data_url(np.ones((8, 8), dtype=np.float32), (400, 200)))
    assert pixels.shape[:2] == (HEATMAP_SIZE // 2, HEATMAP_SIZE)


def test_classifier_returns_every_class_and_a_heatmap() -> None:
    model = build_model(weights=None)
    scan = Image.new("L", (300, 200), 90)
    prediction = Classifier(model).predict(scan)
    direct = model.predict_on_batch(to_array(prepare_image(scan))[np.newaxis])[0]
    assert np.allclose(list(prediction.probabilities.values()), direct, atol=1e-5)
    assert list(prediction.probabilities) == list(CLASS_NAMES)
    assert prediction.confidence == max(prediction.probabilities.values())
    assert decode(prediction.heatmap).shape[2] == 4
    # Guards against the oneDNN slowdown described in ml/__init__.py.
    assert prediction.inference_ms < MAX_PREDICTION_MS
