import io

import numpy as np
from PIL import Image

from app.services.uploads import read_scan


def test_16_bit_scan_keeps_its_detail_instead_of_turning_white() -> None:
    gradient = np.linspace(0, 4000, 128 * 128).reshape(128, 128).astype(np.uint16)
    buffer = io.BytesIO()
    Image.fromarray(gradient).save(buffer, "PNG")
    pixels = np.asarray(read_scan(buffer.getvalue(), 1_000_000))
    assert pixels.min() == 0
    assert pixels.max() == 255
    assert 110 < pixels.mean() < 145
