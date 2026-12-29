"""VGG16 transfer-learning model."""

import keras
from keras import layers

from ml.config import CLASS_NAMES, IMAGE_SIZE

# ImageNet channel means in the BGR order VGG16 was trained with. Inputs are grey (three equal
# channels), so subtracting the means in this order reproduces VGG16's own preprocessing.
VGG_MEANS = (103.939, 116.779, 123.68)

FROZEN_OUTPUT = "block4_pool"
LAST_CONV = "block5_conv3"
FINE_TUNED_BLOCK = "block5"


def build_model(weights: str | None = "imagenet", dropout: float = 0.4) -> keras.Model:
    """Build the classifier. Input is a batch of RGB images scaled to 0-1."""
    inputs = keras.Input((IMAGE_SIZE, IMAGE_SIZE, 3), name="mri")
    scaled = layers.Rescaling(255.0, offset=[-m for m in VGG_MEANS], name="vgg_scaling")(inputs)
    base = keras.applications.VGG16(include_top=False, weights=weights, input_tensor=scaled)
    for layer in base.layers:
        layer.trainable = layer.name.startswith(FINE_TUNED_BLOCK)

    x = layers.GlobalAveragePooling2D(name="pool")(base.output)
    x = layers.Dropout(dropout, name="dropout_1")(x)
    x = layers.Dense(256, activation="relu", name="dense")(x)
    x = layers.Dropout(dropout, name="dropout_2")(x)
    outputs = layers.Dense(len(CLASS_NAMES), activation="softmax", name="probabilities")(x)
    return keras.Model(inputs, outputs, name="neurolens_vgg16")


def split_at_frozen(model: keras.Model) -> tuple[keras.Model, keras.Model]:
    """Split into the frozen trunk and the trainable top. Both share layers with `model`.

    The trunk never changes, so its features can be computed once and reused every epoch.
    """
    boundary = model.get_layer(FROZEN_OUTPUT)
    trunk = keras.Model(model.input, boundary.output, name="frozen_trunk")
    top_input = keras.Input(boundary.output.shape[1:], name="trunk_features")
    x = top_input
    start = model.layers.index(boundary) + 1
    for layer in model.layers[start:]:
        x = layer(x)
    return trunk, keras.Model(top_input, x, name="trainable_top")
