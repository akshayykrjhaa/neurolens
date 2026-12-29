"""Grad-CAM: which regions pushed the model towards its answer."""

import base64
import io

import keras
import numpy as np
import tensorflow as tf
from PIL import Image

HEATMAP_SIZE = 384
MAX_ALPHA = 200
# Dark red through orange to pale yellow, so brightness carries the value on a grey scan.
RAMP = np.array([[122, 4, 3], [214, 56, 16], [251, 140, 30], [255, 233, 140]], dtype=np.float32)


def build_cam_model(model: keras.Model, conv_layer: str) -> keras.Model:
    """Expose the last convolution and the class scores before softmax.

    Softmax flattens out when the model is very sure, which would erase the gradient.
    """
    final = model.layers[-1]
    scores = keras.layers.Dense(final.units, name="scores")
    outputs = scores(final.input)
    scores.set_weights(final.get_weights())
    return keras.Model(model.input, [model.get_layer(conv_layer).output, outputs])


def grad_cam(cam_model: keras.Model, batch: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Return class probabilities and a 0-1 activation map for the top class."""
    with tf.GradientTape() as tape:
        features, scores = cam_model(batch, training=False)
        score = tf.reduce_max(scores[0])
    weights = tf.reduce_mean(tape.gradient(score, features), axis=(1, 2), keepdims=True)
    activation = tf.nn.relu(tf.reduce_sum(weights * features, axis=-1))[0].numpy()
    peak = activation.max()
    normalised = activation / peak if peak > 0 else activation
    return tf.nn.softmax(scores[0]).numpy(), normalised


def to_data_url(activation: np.ndarray, scan_size: tuple[int, int]) -> str:
    """Render the map in the scan's own proportions, so it lines up when laid over it."""
    scale = HEATMAP_SIZE / max(scan_size)
    width, height = (max(1, round(side * scale)) for side in scan_size)
    smooth = Image.fromarray(np.uint8(activation * 255)).resize(
        (width, height), Image.Resampling.BICUBIC
    )
    values = np.asarray(smooth, dtype=np.float32) / 255.0
    stops = np.linspace(0, 1, len(RAMP))
    channels = [np.interp(values, stops, RAMP[:, c]) for c in range(3)]
    rgba = np.stack([*channels, values * MAX_ALPHA], axis=-1).astype(np.uint8)
    buffer = io.BytesIO()
    Image.fromarray(rgba).save(buffer, format="PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")
