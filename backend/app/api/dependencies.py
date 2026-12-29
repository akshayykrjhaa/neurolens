from fastapi import HTTPException, Request, status

from app.services.classifier import Classifier


def get_classifier(request: Request) -> Classifier:
    classifier: Classifier | None = getattr(request.app.state, "classifier", None)
    if classifier is None:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "The model file is missing. Run `python -m ml.train` in backend/ and restart the API.",
        )
    return classifier
