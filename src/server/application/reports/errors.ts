export type ErrorFieldErrors = Record<string, string[]>;

export class ApplicationApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors?: ErrorFieldErrors,
  ) {
    super(message);
    this.name = "ApplicationApiError";
  }
}

export function validationError(
  fieldErrors: ErrorFieldErrors,
  message = "Check the submitted fields and try again.",
): ApplicationApiError {
  return new ApplicationApiError(422, "VALIDATION_ERROR", message, fieldErrors);
}

export function reportNotFound(): ApplicationApiError {
  return new ApplicationApiError(404, "REPORT_NOT_FOUND", "Report not found.");
}
