"""Image loading, augmentation and dataset listing."""

import random
from pathlib import Path
from typing import BinaryIO

import numpy as np
from PIL import Image, ImageEnhance

from ml.config import CLASS_NAMES, IMAGE_SIZE

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png"}


def prepare_image(image: Image.Image) -> Image.Image:
    """Convert to three identical grey channels and resize to the model input size."""
    size = (IMAGE_SIZE, IMAGE_SIZE)
    return image.convert("L").resize(size, Image.Resampling.BILINEAR).convert("RGB")


def to_array(image: Image.Image) -> np.ndarray:
    """Rescale pixel values to 0-1."""
    return np.asarray(image, dtype=np.float32) / 255.0


def load_image(source: Path | BinaryIO) -> np.ndarray:
    with Image.open(source) as image:
        return to_array(prepare_image(image))


def augment(image: Image.Image, rng: random.Random) -> Image.Image:
    """Random brightness, contrast, flip and rotation. Training images only."""
    image = ImageEnhance.Brightness(image).enhance(rng.uniform(0.8, 1.2))
    image = ImageEnhance.Contrast(image).enhance(rng.uniform(0.8, 1.2))
    if rng.random() < 0.5:
        image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return image.rotate(
        rng.uniform(-15, 15), resample=Image.Resampling.BILINEAR, fillcolor=(0, 0, 0)
    )


def load_augmented(path: Path, rng: random.Random) -> np.ndarray:
    with Image.open(path) as image:
        return to_array(augment(prepare_image(image), rng))


def list_images(root: Path) -> tuple[list[Path], np.ndarray]:
    """Return image paths and integer labels in a stable, sorted order."""
    paths: list[Path] = []
    labels: list[int] = []
    for index, name in enumerate(CLASS_NAMES):
        folder = root / name
        if not folder.is_dir():
            raise FileNotFoundError(f"Missing class folder: {folder}")
        files = sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGE_SUFFIXES)
        paths.extend(files)
        labels.extend([index] * len(files))
    return paths, np.asarray(labels, dtype=np.int64)
