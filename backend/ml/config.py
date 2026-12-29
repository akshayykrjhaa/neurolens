"""Single source of truth for paths, classes and preprocessing constants."""

from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = BACKEND_DIR.parent

DATA_DIR = PROJECT_DIR / "data"
TRAIN_DIR = DATA_DIR / "Training"
TEST_DIR = DATA_DIR / "Testing"

MODEL_PATH = BACKEND_DIR / "models" / "brain_tumor_vgg16.keras"
HISTORY_PATH = BACKEND_DIR / "reports" / "history.json"
METRICS_PATH = BACKEND_DIR / "reports" / "metrics.json"

# Sorted, so a class always maps to the same index on every run.
CLASS_NAMES: tuple[str, ...] = (
    "Glioma",
    "Healthy",
    "Meningioma",
    "Pituitary Macroadenoma",
)

IMAGE_SIZE = 128
SEED = 42
TEST_FRACTION = 0.2
VAL_FRACTION = 0.15
