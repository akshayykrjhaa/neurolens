from pydantic import BaseModel, Field


class ClassProbability(BaseModel):
    name: str
    probability: float = Field(ge=0, le=1)


class PredictionResponse(BaseModel):
    label: str
    confidence: float = Field(ge=0, le=1)
    probabilities: list[ClassProbability]
    needs_review: bool
    review_threshold: float
    heatmap: str = Field(description="PNG data URL, transparent where the model paid no attention")
    inference_ms: int
