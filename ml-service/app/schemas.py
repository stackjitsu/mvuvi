from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Outcome = Literal["completed", "needs_review", "no_match"]


class Box(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class Detection(BaseModel):
    label: str
    score: float = Field(ge=0, le=1)
    box: Box


class LabelScore(BaseModel):
    label: str
    score: float = Field(ge=0, le=1)
    scoreSemantics: Literal["max_detection_confidence"] = (
        "max_detection_confidence"
    )
    detectionCount: int = Field(ge=1)


class ModelMetrics(BaseModel):
    mAP50: float | None = None
    mAP50to95: float | None = None
    precision: float | None = None
    recall: float | None = None


class ModelMetadata(BaseModel):
    id: str
    name: str
    version: str
    trainedAt: str | None = None
    task: str
    classes: list[str]
    imageSize: int
    checksumSha256: str
    metrics: ModelMetrics | None = None


class ClassificationResponse(BaseModel):
    contractVersion: Literal["1"] = "1"
    requestId: str
    reportId: str
    outcome: Outcome
    labels: list[LabelScore]
    detections: list[Detection]
    model: ModelMetadata
    processedAt: str
    durationMs: int


class ErrorBody(BaseModel):
    code: str
    message: str
    retryable: bool


class ErrorResponse(BaseModel):
    error: ErrorBody


class RegisteredModel(BaseModel):
    id: str
    name: str
    path: str
    available: bool
    loaded: bool
    notes: str | None = None


class ModelsResponse(BaseModel):
    contractVersion: Literal["1"] = "1"
    defaultModelId: str
    device: str
    models: list[RegisteredModel]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    device: str
    loadedModels: list[str]


class ModelDetailResponse(BaseModel):
    contractVersion: Literal["1"] = "1"
    model: ModelMetadata


class ValidationErrorDetail(BaseModel):
    field: str
    message: str


class ValidationErrorResponse(BaseModel):
    error: ErrorBody
    details: list[ValidationErrorDetail] = Field(default_factory=list)
