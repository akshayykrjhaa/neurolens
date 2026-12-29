"""Pick random test scans and save them, with heatmaps, as the website's examples.

    python -m ml.export_samples
"""

import base64
import json
import random

from PIL import Image

from app.services.classifier import Classifier
from ml.config import CLASS_NAMES, MODEL_PATH, PROJECT_DIR, SEED, TEST_DIR
from ml.split_dataset import image_names

PER_CLASS = 2
PUBLIC_DIR = PROJECT_DIR / "frontend" / "public"
SAMPLES_JSON = PROJECT_DIR / "frontend" / "src" / "lib" / "samples.json"


def main() -> None:
    classifier = Classifier.from_file(MODEL_PATH)
    rng = random.Random(SEED)
    folder = PUBLIC_DIR / "samples"
    folder.mkdir(parents=True, exist_ok=True)
    samples = []
    for name in CLASS_NAMES:
        # Chosen at random, not by result, so wrong answers can appear among the examples.
        for number, file in enumerate(rng.sample(image_names(TEST_DIR / name), PER_CLASS), 1):
            sample_id = f"{name.lower().replace(' ', '-')}-{number}"
            with Image.open(TEST_DIR / name / file) as image:
                scan = image.convert("RGB")
            scan.save(folder / f"{sample_id}.png", optimize=True)
            prediction = classifier.predict(scan)
            heatmap = base64.b64decode(prediction.heatmap.split(",", 1)[1])
            (folder / f"{sample_id}-heat.png").write_bytes(heatmap)
            samples.append(
                {
                    "id": sample_id,
                    "label": name,
                    "image": f"/samples/{sample_id}.png",
                    "heatmap": f"/samples/{sample_id}-heat.png",
                    "predicted": prediction.label,
                    "confidence": round(prediction.confidence, 4),
                }
            )
            print(f"{name}/{file}: {prediction.label} ({prediction.confidence:.2f})")
    SAMPLES_JSON.write_text(json.dumps(samples, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
