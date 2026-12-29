import json
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from app.schemas.metrics import MetricsResponse
from ml import evaluate, export_samples, train
from ml.config import CLASS_NAMES
from ml.model import build_model

IMAGES_PER_CLASS = 8


def make_images(root: Path) -> None:
    rng = np.random.default_rng(0)
    for name in CLASS_NAMES:
        (root / name).mkdir(parents=True)
        for number in range(IMAGES_PER_CLASS):
            pixels = rng.integers(0, 255, (64, 64), dtype=np.uint8)
            Image.fromarray(pixels).save(root / name / f"{number}.png")


def test_train_evaluate_and_export_work_together(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    train_dir, test_dir = tmp_path / "Training", tmp_path / "Testing"
    make_images(train_dir)
    make_images(test_dir)
    paths = {
        "TRAIN_DIR": train_dir,
        "TEST_DIR": test_dir,
        "MODEL_PATH": tmp_path / "models" / "model.keras",
        "HISTORY_PATH": tmp_path / "reports" / "history.json",
        "METRICS_PATH": tmp_path / "reports" / "metrics.json",
        "PUBLIC_DIR": tmp_path / "public",
        "SAMPLES_JSON": tmp_path / "samples.json",
    }
    for module in (train, evaluate, export_samples):
        for name, path in paths.items():
            if hasattr(module, name):
                monkeypatch.setattr(module, name, path)
    monkeypatch.setattr(train, "build_model", lambda: build_model(weights=None))
    monkeypatch.setattr("sys.argv", ["train", "--epochs", "2", "--views", "1"])

    train.main()
    evaluate.main()
    export_samples.main()

    metrics = MetricsResponse.model_validate_json(paths["METRICS_PATH"].read_text("utf-8"))
    assert metrics.test_images == IMAGES_PER_CLASS * len(CLASS_NAMES)
    assert len(metrics.history.val_loss) == 2
    samples = json.loads(paths["SAMPLES_JSON"].read_text("utf-8"))
    assert [s["label"] for s in samples[::2]] == list(CLASS_NAMES)
    assert all((paths["PUBLIC_DIR"] / s["heatmap"].lstrip("/")).is_file() for s in samples)
