import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import health, metrics, predict
from app.core.settings import get_settings
from app.services.classifier import Classifier
from ml.config import MODEL_PATH

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    if MODEL_PATH.is_file():
        app.state.classifier = Classifier.from_file(MODEL_PATH)
        logger.info("Model loaded from %s", MODEL_PATH)
    else:
        app.state.classifier = None
        logger.warning("No model at %s. Predictions will return 503.", MODEL_PATH)
    yield


app = FastAPI(title="NeuroLens API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
app.include_router(health.router)
app.include_router(metrics.router)
app.include_router(predict.router)
