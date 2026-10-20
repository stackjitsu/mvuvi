from __future__ import annotations

from dataclasses import dataclass


@dataclass
class ServiceError(Exception):
    """A machine-readable ML service failure mapped onto the v1 error vocabulary."""

    code: str
    message: str
    status: int
    retryable: bool

    def __str__(self) -> str:
        return f"{self.code}: {self.message}"


def invalid_request(message: str) -> ServiceError:
    return ServiceError("INVALID_REQUEST", message, 422, False)


def invalid_image(message: str) -> ServiceError:
    return ServiceError("INVALID_IMAGE", message, 422, False)


def unsupported_media_type(message: str) -> ServiceError:
    return ServiceError("UNSUPPORTED_MEDIA_TYPE", message, 415, False)


def image_too_large(message: str) -> ServiceError:
    return ServiceError("IMAGE_TOO_LARGE", message, 413, False)


def model_not_found(model_id: str) -> ServiceError:
    return ServiceError(
        "MODEL_NOT_FOUND",
        f"The model {model_id!r} is not registered.",
        404,
        False,
    )


def model_load_failed(model_id: str, detail: str) -> ServiceError:
    return ServiceError(
        "MODEL_LOAD_FAILED",
        f"The model {model_id!r} could not be loaded: {detail}",
        503,
        False,
    )


def internal_error() -> ServiceError:
    return ServiceError(
        "INTERNAL_ERROR",
        "Inference failed unexpectedly.",
        500,
        True,
    )
