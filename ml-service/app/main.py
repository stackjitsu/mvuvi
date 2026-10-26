from __future__ import annotations

import logging
import os
import secrets
from contextlib import asynccontextmanager
from typing import Annotated, AsyncIterator

from fastapi import Depends, FastAPI, File, Form, Header, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

from .errors import ServiceError, invalid_request
from .inference import classify
from .registry import ModelRegistry
from .schemas import (
    HealthResponse,
    ModelDetailResponse,
    ModelsResponse,
    RegisteredModel,
)
from .settings import Settings, load_settings
from .species import SpeciesPredictor

LOGGER = logging.getLogger("mvuvi.ml")


def create_app(
    *,
    settings: Settings | None = None,
    registry: ModelRegistry | None = None,
    species_predictor: SpeciesPredictor | None = None,
) -> FastAPI:
    resolved_settings = settings or load_settings()
    resolved_registry = registry or ModelRegistry(resolved_settings)
    resolved_species_predictor = species_predictor or SpeciesPredictor()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        if resolved_settings.preload_default:
            try:
                await run_in_threadpool(
                    resolved_registry.metadata, resolved_registry.default_model_id
                )
                LOGGER.info(
                    "Preloaded ML model %s on %s",
                    resolved_registry.default_model_id,
                    resolved_registry.device,
                )
            except Exception:  # noqa: BLE001 - keep the service diagnosable
                LOGGER.exception("Could not preload the default ML model")
        yield

    app = FastAPI(
        title="Mvuvi ML classification service",
        version="1.0.0-beta",
        description=(
            "Beta HTTP boundary for Mvuvi AI waste suggestions plus a separate "
            "local fish-species demo endpoint. The species demo is not part of "
            "the waste-report classification contract."
        ),
        lifespan=lifespan,
    )
    app.state.settings = resolved_settings
    app.state.registry = resolved_registry

    @app.exception_handler(ServiceError)
    async def service_error_handler(_request, error: ServiceError) -> JSONResponse:
        return JSONResponse(
            status_code=error.status,
            content={
                "error": {
                    "code": error.code,
                    "message": error.message,
                    "retryable": error.retryable,
                }
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        _request, error: RequestValidationError
    ) -> JSONResponse:
        details = [
            {
                "field": ".".join(str(part) for part in item.get("loc", ())),
                "message": str(item.get("msg", "Invalid value")),
            }
            for item in error.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "INVALID_REQUEST",
                    "message": "The classification request is invalid.",
                    "retryable": False,
                },
                "details": details,
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(_request, error: Exception) -> JSONResponse:
        LOGGER.exception("Unhandled ML service error", exc_info=error)
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "Inference failed unexpectedly.",
                    "retryable": True,
                }
            },
        )

    def authorize(
        authorization: Annotated[str | None, Header()] = None,
    ) -> str:
        if not resolved_settings.require_auth:
            return "anonymous"
        expected = resolved_settings.token or ""
        if not authorization or not authorization.startswith("Bearer "):
            raise ServiceError(
                "AUTHENTICATION_REQUIRED",
                "A bearer token is required.",
                401,
                False,
            )
        provided = authorization.removeprefix("Bearer ").strip()
        if not secrets.compare_digest(provided, expected):
            raise ServiceError(
                "AUTHENTICATION_REQUIRED",
                "The bearer token is invalid.",
                401,
                False,
            )
        return "authorized"

    @app.get("/healthz", response_model=HealthResponse)
    async def healthz() -> HealthResponse:
        return HealthResponse(
            device=resolved_registry.device,
            loadedModels=resolved_registry.loaded_ids(),
        )

    @app.get(
        "/v1/models",
        response_model=ModelsResponse,
        dependencies=[Depends(authorize)],
    )
    async def list_models() -> ModelsResponse:
        return ModelsResponse(
            defaultModelId=resolved_registry.default_model_id,
            device=resolved_registry.device,
            models=[
                RegisteredModel(
                    id=entry.id,
                    name=entry.name,
                    path=str(entry.path),
                    available=entry.path.is_file(),
                    loaded=resolved_registry.is_loaded(entry.id),
                    notes=entry.notes,
                )
                for entry in resolved_registry.entries()
            ],
        )

    @app.get(
        "/v1/models/{model_id}",
        response_model=ModelDetailResponse,
        dependencies=[Depends(authorize)],
    )
    async def model_detail(
        model_id: str,
    ) -> ModelDetailResponse:
        metadata = await run_in_threadpool(resolved_registry.metadata, model_id)
        return ModelDetailResponse(model=metadata)

    @app.post("/v1/classify", dependencies=[Depends(authorize)])
    async def classify_endpoint(
        image: Annotated[UploadFile, File()],
        request_id: Annotated[str, Form(alias="requestId")],
        report_id: Annotated[str, Form(alias="reportId")],
        model_id: Annotated[str | None, Form(alias="modelId")] = None,
        contract_version: Annotated[
            str, Form(alias="contractVersion")
        ] = "1",
    ) -> JSONResponse:
        if contract_version != "1":
            raise ServiceError(
                "CONTRACT_VERSION_UNSUPPORTED",
                f"Contract version {contract_version!r} is not supported.",
                400,
                False,
            )
        _require_identifier("requestId", request_id)
        _require_identifier("reportId", report_id)

        payload = await image.read(resolved_settings.max_image_bytes + 1)
        if len(payload) > resolved_settings.max_image_bytes:
            raise ServiceError(
                "IMAGE_TOO_LARGE",
                f"The uploaded image exceeds {resolved_settings.max_image_bytes} bytes.",
                413,
                False,
            )

        result = await run_in_threadpool(
            classify,
            resolved_registry,
            resolved_settings,
            image_payload=payload,
            declared_media_type=image.content_type,
            request_id=request_id,
            report_id=report_id,
            model_id=model_id,
        )
        return JSONResponse(
            status_code=200,
            content=result.model_dump(mode="json"),
            headers={
                "Cache-Control": "no-store",
                "X-Mvuvi-Contract-Version": "1",
                "X-Mvuvi-Model-Id": result.model.id,
                "X-Mvuvi-Model-Version": result.model.version,
            },
        )

    @app.post("/v1/species/classify", dependencies=[Depends(authorize)])
    async def classify_species_endpoint(
        image: Annotated[UploadFile, File()],
        contract_version: Annotated[str, Form(alias="contractVersion")] = "1",
        top_k: Annotated[int, Form(alias="topK")] = 3,
    ) -> JSONResponse:
        if contract_version != "1":
            raise ServiceError(
                "CONTRACT_VERSION_UNSUPPORTED",
                f"Species contract version {contract_version!r} is not supported.",
                400,
                False,
            )
        if top_k < 1 or top_k > 3:
            raise invalid_request("topK must be between 1 and 3.")
        payload = await image.read(resolved_settings.max_image_bytes + 1)
        if len(payload) > resolved_settings.max_image_bytes:
            raise ServiceError(
                "IMAGE_TOO_LARGE",
                f"The uploaded image exceeds {resolved_settings.max_image_bytes} bytes.",
                413,
                False,
            )
        result = await run_in_threadpool(
            resolved_species_predictor.classify,
            payload,
            image.content_type,
            resolved_settings,
            top_k,
        )
        return JSONResponse(
            status_code=200,
            content=result,
            headers={
                "Cache-Control": "no-store",
                "X-Mvuvi-Species-Contract-Version": "1",
                "X-Mvuvi-Model-Id": "mvuvi-fish-species-demo",
            },
        )

    @app.get("/", include_in_schema=False)
    async def root() -> dict[str, str]:
        return {
            "service": "mvuvi-ml",
            "contract": "1",
            "docs": "/docs",
        }

    return app


def _require_identifier(name: str, value: str) -> None:
    if not value or len(value) > 200:
        raise invalid_request(f"{name} must be a non-empty string of at most 200 characters.")


logging.basicConfig(
    level=os.getenv("ML_LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

app = create_app()
