import { ApplicationApiError } from "../reports/errors";
export { ApplicationApiError };
export function invalid(): never {
  throw new ApplicationApiError(
    422,
    "VALIDATION_FAILED",
    "Invalid review request.",
  );
}
export function conflict(
  code: "IDEMPOTENCY_CONFLICT" | "REVIEW_REVISION_CONFLICT",
): never {
  throw new ApplicationApiError(
    409,
    code,
    "Refetch the report and consciously resubmit with a fresh key and revision.",
  );
}
export function missing(): never {
  throw new ApplicationApiError(404, "REPORT_NOT_FOUND", "Report not found.");
}
export function unavailable(): ApplicationApiError {
  return new ApplicationApiError(
    503,
    "REVIEW_SERVICE_UNAVAILABLE",
    "The review service is unavailable.",
  );
}
