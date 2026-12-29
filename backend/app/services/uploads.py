"""Validation of uploaded images. Nothing here touches the disk."""

import io
import warnings

import numpy as np
from PIL import Image, UnidentifiedImageError

ALLOWED_FORMATS = ("JPEG", "PNG")
MIN_SIDE = 64
# MRI slices are grey. Scans in the dataset stay far below this average channel spread (0-255).
MAX_COLOUR_SPREAD = 12.0


class InvalidScanError(ValueError):
    """The upload cannot be used. The message is safe to show to the user."""


def read_scan(content: bytes, max_pixels: int) -> Image.Image:
    if not content:
        raise InvalidScanError("The file is empty. Choose a JPG or PNG image of an MRI slice.")
    image = _decode(content, max_pixels)
    if min(image.size) < MIN_SIDE:
        raise InvalidScanError(f"The image is too small. Use one at least {MIN_SIDE} pixels wide.")
    if _colour_spread(image) > MAX_COLOUR_SPREAD:
        raise InvalidScanError(
            "This looks like a colour picture, not an MRI slice. Upload a greyscale brain MRI."
        )
    return image


def _decode(content: bytes, max_pixels: int) -> Image.Image:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            image = Image.open(io.BytesIO(content), formats=ALLOWED_FORMATS)
            if image.width * image.height > max_pixels:
                raise InvalidScanError("The image has too many pixels. Export a smaller copy.")
            return _to_8_bit(image).convert("RGB")
    except InvalidScanError:
        raise
    except (Image.DecompressionBombWarning, Image.DecompressionBombError) as error:
        raise InvalidScanError("The image has too many pixels. Export a smaller copy.") from error
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as error:
        raise InvalidScanError("This file can't be read. Upload a JPG or PNG image.") from error


def _to_8_bit(image: Image.Image) -> Image.Image:
    """Stretch 16-bit and floating-point greys to 0-255. Pillow would clip them to white."""
    if not image.mode.startswith(("I", "F")):
        return image
    values = np.asarray(image, dtype=np.float32)
    low, high = float(values.min()), float(values.max())
    scaled = (values - low) / (high - low) * 255 if high > low else np.zeros_like(values)
    return Image.fromarray(scaled.astype(np.uint8))


def _colour_spread(image: Image.Image) -> float:
    pixels = np.asarray(image.resize((64, 64)), dtype=np.float32)
    return float((pixels.max(axis=2) - pixels.min(axis=2)).mean())
