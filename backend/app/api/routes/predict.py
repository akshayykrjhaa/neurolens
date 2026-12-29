from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool

from app.api.dependencies import get_classifier
from app.core.rate_limit import limit_predictions
from app.core.settings import Settings, get_settings
from app.schemas.prediction import ClassProbability, PredictionResponse
from app.services.classifier import Classifier, Prediction
from app.services.uploads import InvalidScanError, read_scan

router = APIRouter(prefix="/api")

BYTES_PER_MB = 1024 * 1024
IMAGE_BODY = {
    "requestBody": {
        "required": True,
        "content": {
            kind: {"schema": {"type": "string", "format": "binary"}}
            for kind in ("image/png", "image/jpeg")
        },
    }
}


async def read_limited_body(
    request: Request, settings: Annotated[Settings, Depends(get_settings)]
) -> bytes:
    """Read the upload into memory and stop as soon as it passes the limit.

    The image is the raw request body. A multipart form would be spooled to a temporary file.
    """
    limit = settings.max_upload_mb * BYTES_PER_MB
    content = bytearray()
    async for chunk in request.stream():
        content.extend(chunk)
        if len(content) > limit:
            raise HTTPException(
                status.HTTP_413_CONTENT_TOO_LARGE,
                f"The file is larger than {settings.max_upload_mb} MB. Export a smaller copy.",
            )
    return bytes(content)


def classify(content: bytes, max_pixels: int, classifier: Classifier) -> Prediction:
    return classifier.predict(read_scan(content, max_pixels))


@router.post("/predict", dependencies=[Depends(limit_predictions)], openapi_extra=IMAGE_BODY)
async def predict(
    classifier: Annotated[Classifier, Depends(get_classifier)],
    content: Annotated[bytes, Depends(read_limited_body)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> PredictionResponse:
    """Classify one MRI slice, sent as a JPG or PNG request body."""
    try:
        result = await run_in_threadpool(classify, content, settings.max_pixels, classifier)
    except InvalidScanError as error:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(error)) from error
    return PredictionResponse(
        label=result.label,
        confidence=result.confidence,
        probabilities=[
            ClassProbability(name=name, probability=p) for name, p in result.probabilities.items()
        ],
        needs_review=result.confidence < settings.review_threshold,
        review_threshold=settings.review_threshold,
        heatmap=result.heatmap,
        inference_ms=result.inference_ms,
    )
