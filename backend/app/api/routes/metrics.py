from fastapi import APIRouter, HTTPException, status

from app.schemas.metrics import MetricsResponse
from ml import config

router = APIRouter(prefix="/api")


@router.get("/metrics")
def metrics() -> MetricsResponse:
    """Results from the last `python -m ml.evaluate` run."""
    if not config.METRICS_PATH.is_file():
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "No evaluation results yet. Run `python -m ml.evaluate` in backend/.",
        )
    return MetricsResponse.model_validate_json(config.METRICS_PATH.read_text(encoding="utf-8"))
