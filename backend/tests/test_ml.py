import random
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from app.services.classifier import Classifier
from ml.config import CLASS_NAMES, IMAGE_SIZE, MODEL_PATH, TEST_DIR
from ml.data import augment, list_images, load_image, prepare_image
from ml.model import FINE_TUNED_BLOCK, build_model, split_at_frozen


@pytest.fixture
def scan() -> Image.Image:
    pixels = np.random.default_rng(1).integers(0, 255, (200, 180), dtype=np.uint8)
    return Image.fromarray(pixels)


def make_dataset(root: Path, scan: Image.Image) -> None:
    for name in CLASS_NAMES:
        (root / name).mkdir()
        for stem in ("b", "a"):
            scan.save(root / name / f"{stem}.png")


def test_classes_are_sorted() -> None:
    assert list(CLASS_NAMES) == sorted(CLASS_NAMES)


def test_load_image_is_scaled_and_sized(tmp_path: Path, scan: Image.Image) -> None:
    scan.save(tmp_path / "scan.png")
    array = load_image(tmp_path / "scan.png")
    assert array.shape == (IMAGE_SIZE, IMAGE_SIZE, 3)
    assert 0 <= array.min() <= array.max() <= 1


def test_listing_is_stable_and_labelled(tmp_path: Path, scan: Image.Image) -> None:
    make_dataset(tmp_path, scan)
    paths, labels = list_images(tmp_path)
    assert [p.name for p in paths[:2]] == ["a.png", "b.png"]
    assert labels.tolist() == [0, 0, 1, 1, 2, 2, 3, 3]


def test_missing_class_folder_is_an_error(tmp_path: Path) -> None:
    with pytest.raises(FileNotFoundError, match="Glioma"):
        list_images(tmp_path)


def test_augmentation_varies_but_repeats_with_the_same_seed(scan: Image.Image) -> None:
    image = prepare_image(scan)
    first, again = (np.asarray(augment(image, random.Random(7))) for _ in range(2))
    other = np.asarray(augment(image, random.Random(8)))
    assert np.array_equal(first, again)
    assert not np.array_equal(first, other)


def test_split_model_matches_the_full_model() -> None:
    model = build_model(weights=None)
    trunk, top = split_at_frozen(model)
    batch = np.random.default_rng(2).random((2, IMAGE_SIZE, IMAGE_SIZE, 3), dtype=np.float32)
    whole = model.predict_on_batch(batch)
    assert np.allclose(whole, top.predict_on_batch(trunk.predict_on_batch(batch)), atol=1e-5)
    assert np.allclose(whole.sum(axis=1), 1, atol=1e-5)
    trainable = {layer.name.split("_")[0] for layer in model.layers if layer.trainable_weights}
    assert FINE_TUNED_BLOCK in trainable
    assert not {"block1", "block2", "block3", "block4"} & trainable


@pytest.mark.skipif(
    not (MODEL_PATH.is_file() and TEST_DIR.is_dir()), reason="needs the trained model and data"
)
def test_trained_model_recognises_most_of_a_small_sample() -> None:
    classifier = Classifier.from_file(MODEL_PATH)
    correct = total = 0
    for name in CLASS_NAMES:
        for path in sorted((TEST_DIR / name).iterdir())[:4]:
            with Image.open(path) as image:
                prediction = classifier.predict(image)
            assert sum(prediction.probabilities.values()) == pytest.approx(1, abs=1e-3)
            correct += prediction.label == name
            total += 1
    assert correct / total >= 0.7
