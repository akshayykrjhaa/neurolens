from fastapi import APIRouter, Request

from app.schemas.health import HealthResponse

router = APIRouter()


@router.get("/health")
def health(request: Request) -> HealthResponse:
    return HealthResponse(model_ready=getattr(request.app.state, "classifier", None) is not None)
