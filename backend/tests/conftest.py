import io
from collections.abc import Iterator

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.api.dependencies import get_classifier
from app.core.rate_limit import limiter
from app.main import app
from app.services.classifier import Prediction


class StubClassifier:
    """Returns fixed probabilities, so API tests don't need the trained model."""

    def __init__(self, probabilities: dict[str, float]) -> None:
        self._probabilities = probabilities

    def predict(self, image: Image.Image) -> Prediction:
        return Prediction(self._probabilities, "data:image/png;base64,AAAA", 12)


def image_bytes(colour: bool = False, size: int = 128, fmt: str = "PNG") -> bytes:
    rng = np.random.default_rng(0)
    grey = rng.integers(0, 255, (size, size, 1), dtype=np.uint8)
    pixels = rng.integers(0, 255, (size, size, 3), dtype=np.uint8) if colour else grey.repeat(3, 2)
    buffer = io.BytesIO()
    Image.fromarray(pixels).save(buffer, fmt)
    return buffer.getvalue()


@pytest.fixture
def client() -> Iterator[TestClient]:
    """API client without startup, so no model is loaded."""
    limiter._hits.clear()
    app.state.classifier = None
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def confident_client(client: TestClient) -> TestClient:
    stub = StubClassifier(
        {"Glioma": 0.95, "Healthy": 0.02, "Meningioma": 0.02, "Pituitary Macroadenoma": 0.01}
    )
    app.dependency_overrides[get_classifier] = lambda: stub
    return client


@pytest.fixture
def unsure_client(client: TestClient) -> TestClient:
    stub = StubClassifier(
        {"Glioma": 0.45, "Healthy": 0.05, "Meningioma": 0.4, "Pituitary Macroadenoma": 0.1}
    )
    app.dependency_overrides[get_classifier] = lambda: stub
    return client
