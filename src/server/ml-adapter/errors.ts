export type MlErrorCode =
  | "AUTHENTICATION_REQUIRED"
  | "CONTRACT_VERSION_UNSUPPORTED"
  | "INVALID_REQUEST"
  | "INVALID_IMAGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "IMAGE_TOO_LARGE"
  | "MODEL_NOT_FOUND"
  | "MODEL_LOAD_FAILED"
  | "SERVICE_OVERLOADED"
  | "INTERNAL_ERROR"
  | "REQUEST_TIMEOUT"
  | "SERVICE_UNAVAILABLE"
  | "INVALID_RESPONSE"
  | "CONFIGURATION_INVALID"
  | "PHOTO_UNAVAILABLE";

export class MlServiceError extends Error {
  readonly code: MlErrorCode;
  readonly retryable: boolean;
  readonly httpStatus: number | null;

  constructor(
    code: MlErrorCode,
    message: string,
    options: {
      retryable: boolean;
      httpStatus?: number | null;
      cause?: unknown;
    },
  ) {
    super(
      message,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = "MlServiceError";
    this.code = code;
    this.retryable = options.retryable;
    this.httpStatus = options.httpStatus ?? null;
  }
}

const KNOWN_CODES: ReadonlySet<string> = new Set<MlErrorCode>([
  "AUTHENTICATION_REQUIRED",
  "CONTRACT_VERSION_UNSUPPORTED",
  "INVALID_REQUEST",
  "INVALID_IMAGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "IMAGE_TOO_LARGE",
  "MODEL_NOT_FOUND",
  "MODEL_LOAD_FAILED",
  "SERVICE_OVERLOADED",
  "INTERNAL_ERROR",
]);

export function isMlServiceError(value: unknown): value is MlServiceError {
  return value instanceof MlServiceError;
}

export function errorCodeFromService(value: unknown): MlErrorCode | null {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return null;
  }
  const error = (value as { error?: unknown }).error;
  if (
    typeof error !== "object" ||
    error === null ||
    !("code" in error) ||
    typeof (error as { code?: unknown }).code !== "string"
  ) {
    return null;
  }
  const code = (error as { code: string }).code;
  return KNOWN_CODES.has(code) ? (code as MlErrorCode) : null;
}

export function errorMessageFromService(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return null;
  }
  const error = (value as { error?: unknown }).error;
  if (
    typeof error !== "object" ||
    error === null ||
    !("message" in error) ||
    typeof (error as { message?: unknown }).message !== "string"
  ) {
    return null;
  }
  return (error as { message: string }).message;
}

export function retryableFromService(value: unknown): boolean | null {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return null;
  }
  const error = (value as { error?: unknown }).error;
  if (
    typeof error !== "object" ||
    error === null ||
    !("retryable" in error) ||
    typeof (error as { retryable?: unknown }).retryable !== "boolean"
  ) {
    return null;
  }
  return (error as { retryable: boolean }).retryable;
}
