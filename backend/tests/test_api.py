import json
from pathlib import Path

import numpy as np
import pytest
from conftest import image_bytes
from fastapi.testclient import TestClient

from app.core.rate_limit import RateLimiter
from app.core.settings import Settings, get_settings
from app.main import app
from ml import config
from ml.evaluate import compute_metrics


def post(client: TestClient, content: bytes):  # noqa: ANN201
    return client.post("/api/predict", content=content, headers={"Content-Type": "image/png"})


def test_health_reports_missing_model(client: TestClient) -> None:
    assert client.get("/health").json() == {"status": "ok", "model_ready": False}


def test_predict_without_model_returns_503_not_a_guess(client: TestClient) -> None:
    assert post(client, image_bytes()).status_code == 503


def test_predict_returns_class_confidence_and_heatmap(confident_client: TestClient) -> None:
    body = post(confident_client, image_bytes()).json()
    assert body["label"] == "Glioma"
    assert body["confidence"] == pytest.approx(0.95)
    assert [p["name"] for p in body["probabilities"]] == list(config.CLASS_NAMES)
    assert body["heatmap"].startswith("data:image/png;base64,")
    assert body["needs_review"] is False


def test_low_confidence_is_flagged_for_review(unsure_client: TestClient) -> None:
    assert post(unsure_client, image_bytes()).json()["needs_review"] is True


@pytest.mark.parametrize(
    ("content", "message"),
    [
        (b"", "empty"),
        (b"not an image", "can't be read"),
        (image_bytes()[:200], "can't be read"),
        (image_bytes(fmt="GIF"), "can't be read"),
        (image_bytes(size=32), "too small"),
        (image_bytes(colour=True), "colour picture"),
    ],
)
def test_unusable_files_get_a_clear_message(
    confident_client: TestClient, content: bytes, message: str
) -> None:
    response = post(confident_client, content)
    assert response.status_code == 422
    assert message in response.json()["detail"]


def test_oversized_image_dimensions_are_rejected(confident_client: TestClient) -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(max_pixels=1000)
    response = post(confident_client, image_bytes())
    assert response.status_code == 422
    assert "too many pixels" in response.json()["detail"]


def test_oversized_file_is_rejected(confident_client: TestClient) -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(max_upload_mb=1)
    assert post(confident_client, b"0" * (1024 * 1024 + 1)).status_code == 413


def test_rate_limit_applies(confident_client: TestClient) -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(predictions_per_minute=2)
    codes = [post(confident_client, image_bytes()).status_code for _ in range(3)]
    assert codes == [200, 200, 429]


def test_rate_limit_window_expires() -> None:
    limiter = RateLimiter()
    assert limiter.allow("a", 1, now=0)
    assert not limiter.allow("a", 1, now=59)
    assert limiter.allow("b", 1, now=59)
    assert limiter.allow("a", 1, now=61)


def test_metrics_round_trip(
    client: TestClient, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    labels = np.array([0, 1, 2, 3, 0, 1, 2, 3])
    probabilities = np.full((8, 4), 0.1)
    probabilities[np.arange(8), [0, 1, 2, 3, 0, 1, 2, 0]] = 0.7
    history = {k: [0.5] for k in ("train_loss", "val_loss", "train_accuracy", "val_accuracy")}
    metrics = {
        "class_names": list(config.CLASS_NAMES),
        "train_images": 8,
        "test_images": 8,
        **compute_metrics(labels, probabilities),
        "history": history,
    }
    path = tmp_path / "metrics.json"
    monkeypatch.setattr(config, "METRICS_PATH", path)
    assert client.get("/api/metrics").status_code == 503

    path.write_text(json.dumps(metrics), encoding="utf-8")
    body = client.get("/api/metrics").json()
    assert body["accuracy"] == pytest.approx(7 / 8)
    assert body["confusion_matrix"][3] == [1, 0, 0, 1]
