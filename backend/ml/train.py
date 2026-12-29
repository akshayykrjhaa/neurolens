"""Fine-tune VGG16 on the training set.

    python -m ml.train

The test set is never read here. Early stopping uses a validation split taken from training data.
"""

import argparse
import json
import random
import tempfile
from collections.abc import Callable, Iterator
from pathlib import Path

import keras
import numpy as np
from sklearn.model_selection import train_test_split

from ml.config import HISTORY_PATH, MODEL_PATH, SEED, TRAIN_DIR, VAL_FRACTION
from ml.data import list_images, load_augmented, load_image
from ml.model import build_model, split_at_frozen

FEATURE_BATCH = 64


def chunked(paths: list[Path]) -> Iterator[tuple[slice, list[Path]]]:
    for start in range(0, len(paths), FEATURE_BATCH):
        part = paths[start : start + FEATURE_BATCH]
        yield slice(start, start + len(part)), part


def frozen_features(
    trunk: keras.Model, paths: list[Path], load: Callable[[Path], np.ndarray], out: np.ndarray
) -> None:
    """Fill `out` with trunk features, a small chunk at a time to keep memory use low."""
    for position, part in chunked(paths):
        out[position] = trunk.predict_on_batch(np.stack([load(p) for p in part]))


def plain_features(trunk: keras.Model, paths: list[Path]) -> np.ndarray:
    features = np.empty((len(paths), *trunk.output.shape[1:]), dtype=np.float32)
    frozen_features(trunk, paths, load_image, features)
    return features


def augmented_features(
    trunk: keras.Model, paths: list[Path], views: int, seed: int, store: Path
) -> np.ndarray:
    """Features for `views` random versions of every image, shaped (views, images, ...).

    They are kept in a file rather than in memory, because they take several hundred MB.
    """
    rng = random.Random(seed)
    shape = (views, len(paths), *trunk.output.shape[1:])
    features = np.lib.format.open_memmap(store, mode="w+", dtype=np.float16, shape=shape)
    for view in range(views):
        frozen_features(trunk, paths, lambda p: load_augmented(p, rng), features[view])
        print(f"Prepared augmented view {view + 1} of {views}", flush=True)
    return features


class AugmentedFeatures(keras.utils.PyDataset):
    """Serves one randomly chosen augmented view of each training image per epoch."""

    def __init__(self, features: np.ndarray, labels: np.ndarray, batch: int, seed: int) -> None:
        super().__init__()
        self._features, self._labels, self._batch = features, labels, batch
        self._rng = np.random.default_rng(seed)
        self._reshuffle()

    def _reshuffle(self) -> None:
        views, count = self._features.shape[:2]
        self._order = self._rng.permutation(count)
        self._views = self._rng.integers(0, views, count)

    def __len__(self) -> int:
        return int(np.ceil(len(self._labels) / self._batch))

    def __getitem__(self, index: int) -> tuple[np.ndarray, np.ndarray]:
        chosen = self._order[index * self._batch : (index + 1) * self._batch]
        batch = self._features[self._views[chosen], chosen].astype(np.float32)
        return batch, self._labels[chosen]

    def on_epoch_end(self) -> None:
        self._reshuffle()


def fit_top(
    top: keras.Model,
    train: AugmentedFeatures,
    validation: tuple[np.ndarray, np.ndarray],
    epochs: int,
    learning_rate: float,
    patience: int = 6,
) -> dict[str, list[float]]:
    top.compile(
        optimizer=keras.optimizers.Adam(learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks = [
        keras.callbacks.EarlyStopping("val_loss", patience=patience, restore_best_weights=True),
        keras.callbacks.ReduceLROnPlateau("val_loss", factor=0.3, patience=3, min_lr=1e-6),
    ]
    history = top.fit(
        train, validation_data=validation, epochs=epochs, callbacks=callbacks, verbose=2
    )
    return {key: [float(v) for v in values] for key, values in history.history.items()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epochs", type=int, default=40)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--learning-rate", type=float, default=1e-4)
    parser.add_argument("--views", type=int, default=8, help="augmented versions per image")
    args = parser.parse_args()

    keras.utils.set_random_seed(SEED)
    paths, labels = list_images(TRAIN_DIR)
    fit_idx, val_idx = train_test_split(
        np.arange(len(paths)), test_size=VAL_FRACTION, stratify=labels, random_state=SEED
    )
    print(f"Fitting on {len(fit_idx)} images, validating on {len(val_idx)}")

    model = build_model()
    trunk, top = split_at_frozen(model)
    val_features = plain_features(trunk, [paths[i] for i in val_idx])

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        fit_features = augmented_features(
            trunk, [paths[i] for i in fit_idx], args.views, SEED, Path(folder) / "features.npy"
        )
        history = fit_top(
            top,
            AugmentedFeatures(fit_features, labels[fit_idx], args.batch_size, SEED),
            (val_features, labels[val_idx]),
            args.epochs,
            args.learning_rate,
        )
        del fit_features  # Close the file so Windows can delete it.

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    # `model` shares its layers with `top`, so it already holds the trained weights.
    model.save(MODEL_PATH, include_optimizer=False)
    HISTORY_PATH.write_text(json.dumps(history, indent=2), encoding="utf-8")
    print(f"Saved {MODEL_PATH}")


if __name__ == "__main__":
    main()
