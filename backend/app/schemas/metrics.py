from pydantic import BaseModel


class RocCurve(BaseModel):
    auc: float
    fpr: list[float]
    tpr: list[float]


class ClassMetrics(BaseModel):
    name: str
    precision: float
    recall: float
    f1: float
    support: int
    roc: RocCurve


class TriageRow(BaseModel):
    threshold: float
    coverage: float
    accuracy: float


class TrainingHistory(BaseModel):
    train_loss: list[float]
    val_loss: list[float]
    train_accuracy: list[float]
    val_accuracy: list[float]


class MetricsResponse(BaseModel):
    class_names: list[str]
    train_images: int
    test_images: int
    accuracy: float
    macro_f1: float
    macro_auc: float
    classes: list[ClassMetrics]
    confusion_matrix: list[list[int]]
    triage: list[TriageRow]
    history: TrainingHistory
