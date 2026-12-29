# NeuroLens: brain tumor detection from MRI

Upload a brain MRI slice and NeuroLens tells you which of four classes it resembles (glioma,
meningioma, pituitary macroadenoma or healthy), how confident it is, and which part of the image it
relied on.

> A student project for learning and demonstration. It is not a medical device and must not be used
> to diagnose anyone.

## Run it on Windows

You need Python 3.11 to 3.13 and Node.js 20.9 or newer.

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Then open http://localhost:3000. The first run installs the packages and builds the website, which
takes several minutes.

<details>
<summary>Run the two parts yourself (any system)</summary>

```bash
# Terminal 1, in backend/
python -m venv .venv
.venv/Scripts/python -m pip install -e ".[dev]"      # .venv/bin/python on macOS and Linux
.venv/Scripts/python -m uvicorn app.main:app --port 8000

# Terminal 2, in frontend/
npm ci
npm run dev
```

</details>

## Results

Measured on 229 test scans the model never trained on:

| | This model | Original notebook model |
|---|---|---|
| Accuracy | **80.8%** (185 of 229) | 79.0% (181 of 229) |
| Average AUC | **0.958** | 0.947 |
| Wrong answers given with 80% confidence or more | **6 of 136** | 14 of 144 |

| Class | Recall | Precision | AUC |
|---|---|---|---|
| Glioma | 81% | 79% | 0.97 |
| Healthy | 88% | 95% | 0.98 |
| Meningioma | 57% | 62% | 0.89 |
| Pituitary macroadenoma | 96% | 87% | 0.99 |

The accuracy gain is small enough to be chance. The clearer gain is that high-confidence answers are
wrong less often. Meningioma is the weak spot: it is often mistaken for glioma, and its recall is
lower than the original model's 70%.

The training setup was chosen with 3-fold cross-validation on the training images (82.6% average).
Retraining can shift these numbers by a point or two.

## How it works

1. **Split.** 80% of each class trains the model and 20% tests it, with a fixed seed (42).
2. **Prepare.** Every image becomes grey, 128 × 128 pixels, scaled to 0–1.
3. **Augment.** Random brightness, contrast, flip and rotation, on training images only.
4. **Train.** VGG16 pre-trained on ImageNet, with its last convolution block and a new four-class head trained on
   the MRI scans. Early stopping uses a validation split taken from the training images.
5. **Evaluate.** Accuracy, confusion matrix, ROC/AUC and a confidence table on the test images.

The API also returns a Grad-CAM heatmap and flags answers below 80% confidence for human review.

## Retrain it

Put the dataset in `data/Training` and `data/Testing`, each with four class folders, then run these
in `backend/`:

```bash
.venv/Scripts/python -m ml.split_dataset --check    # confirm the split matches the seed
.venv/Scripts/python -m ml.train
.venv/Scripts/python -m ml.evaluate
.venv/Scripts/python -m ml.export_samples           # refresh the website's examples
```

To split a folder of raw images yourself, use `-m ml.split_dataset --source <folder>`.

## Project layout

```
backend/ml/         split, preprocessing, model, training, evaluation
backend/app/        FastAPI service: prediction, heatmap, upload checks
backend/models/     trained model
backend/reports/    metrics shown on the website
backend/tests/      tests
frontend/src/       Next.js website
```

## Checks

```bash
cd backend  && .venv/Scripts/python -m ruff check . && .venv/Scripts/python -m pytest
cd frontend && npm run typecheck && npm run lint && npm run build
```

## Known limits

- It reads one flat image and knows only four classes. It will still pick one of them for a scan of
  something else.
- It learned from about 900 images from a single dataset, so other scanners may give worse results.
- The dataset has no patient IDs. Slices from one patient could be in both the training and test
  sets, so real-world accuracy may be lower.
- There is no login, so run it on your own computer or put it behind one before sharing it.

## Data

Jamil, Nusrat and Khan, Abbas Ali (2025). *Multi-Class Brain Tumor MRI Dataset: Glioma, Healthy
Brain, Meningioma, and Pituitary Macroadenoma*, V2. Mendeley Data.
[doi:10.17632/82mtzd8x72.2](https://doi.org/10.17632/82mtzd8x72.2). Licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The example scans in
`frontend/public/samples` come from this dataset, converted to PNG.
