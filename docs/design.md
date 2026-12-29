# NeuroLens design

**Purpose.** Turn the four-class brain MRI classifier (glioma, healthy, meningioma,
pituitary macroadenoma) into a working product: a reproducible training pipeline, a prediction
API and a healthcare website. Built for demonstration and study, not for clinical use.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Next.js + FastAPI + TensorFlow (chosen)** | Best UI, clean split between site and model; two processes |
| Streamlit / Gradio | Fastest to build, looks like a demo |
| Flask templates | One process, harder to make polished or interactive |

## How it fits together

    data/ -> ml.train -> models/*.keras -> ml.evaluate -> reports/metrics.json
                              |                                  |
                              +-------> FastAPI  <---------------+
                                           |
                                        Next.js

## Rules that matter

- The 229 test images are used once per final evaluation. Model choices use training data only.
- Class order is the sorted class names, fixed in one place (`ml/config.py`).
- Augmentation is applied to training images only.
- Every number on the website is read from `metrics.json`. None is typed by hand.
- Uploaded scans are processed in memory and never written to disk.
- Results below the confidence threshold are flagged for human review.
- Every result says it is not a medical diagnosis.
- If the model file is missing, the API says so. It never returns a made-up prediction.

## Not included

User accounts, stored patient records, DICOM support and tumor segmentation.
