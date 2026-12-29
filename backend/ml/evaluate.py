"""Score the trained model on the untouched test set and write reports/metrics.json.

    python -m ml.evaluate
"""

import json
from typing import Any

import keras
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    roc_auc_score,
    roc_curve,
)

from ml.config import CLASS_NAMES, HISTORY_PATH, METRICS_PATH, MODEL_PATH, TEST_DIR, TRAIN_DIR
from ml.data import list_images, load_image

REVIEW_THRESHOLDS = (0.5, 0.6, 0.7, 0.8, 0.9)


def roc_points(is_class: np.ndarray, scores: np.ndarray) -> dict[str, Any]:
    fpr, tpr, _ = roc_curve(is_class, scores)
    return {
        "auc": float(roc_auc_score(is_class, scores)),
        "fpr": [round(float(v), 4) for v in fpr],
        "tpr": [round(float(v), 4) for v in tpr],
    }


def triage_table(correct: np.ndarray, confidence: np.ndarray) -> list[dict[str, float]]:
    """How many scans clear each confidence threshold, and how accurate those are."""
    rows = []
    for threshold in REVIEW_THRESHOLDS:
        kept = confidence >= threshold
        rows.append(
            {
                "threshold": threshold,
                "coverage": float(kept.mean()),
                "accuracy": float(correct[kept].mean()) if kept.any() else 0.0,
            }
        )
    return rows


def compute_metrics(labels: np.ndarray, probabilities: np.ndarray) -> dict[str, Any]:
    predicted = probabilities.argmax(axis=1)
    indices = list(range(len(CLASS_NAMES)))
    report = classification_report(
        labels, predicted, labels=indices, output_dict=True, zero_division=0
    )
    classes = [
        {
            "name": name,
            "precision": float(report[str(i)]["precision"]),
            "recall": float(report[str(i)]["recall"]),
            "f1": float(report[str(i)]["f1-score"]),
            "support": int(report[str(i)]["support"]),
            "roc": roc_points(labels == i, probabilities[:, i]),
        }
        for i, name in enumerate(CLASS_NAMES)
    ]
    return {
        "accuracy": float(accuracy_score(labels, predicted)),
        "macro_f1": float(report["macro avg"]["f1-score"]),
        "macro_auc": float(np.mean([c["roc"]["auc"] for c in classes])),
        "classes": classes,
        "confusion_matrix": confusion_matrix(labels, predicted, labels=indices).tolist(),
        "triage": triage_table(predicted == labels, probabilities.max(axis=1)),
    }


def main() -> None:
    model = keras.models.load_model(MODEL_PATH)
    paths, labels = list_images(TEST_DIR)
    images = np.stack([load_image(path) for path in paths])
    probabilities = model.predict(images, batch_size=32, verbose=0)

    history = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    metrics = {
        "class_names": list(CLASS_NAMES),
        "train_images": len(list_images(TRAIN_DIR)[0]),
        "test_images": len(paths),
        **compute_metrics(labels, probabilities),
        "history": {
            "train_loss": history["loss"],
            "val_loss": history["val_loss"],
            "train_accuracy": history["accuracy"],
            "val_accuracy": history["val_accuracy"],
        },
    }
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Test accuracy {metrics['accuracy']:.4f}, macro AUC {metrics['macro_auc']:.4f}")
    print(np.array(metrics["confusion_matrix"]))


if __name__ == "__main__":
    main()
