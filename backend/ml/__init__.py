"""Training and evaluation pipeline for the brain MRI classifier."""

import os

# Must be set before TensorFlow is imported. With oneDNN on, TensorFlow 2.22 took over 20 seconds
# for a single image on a 13th-gen Intel CPU. Without it, the same image takes about 0.1 seconds.
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")
