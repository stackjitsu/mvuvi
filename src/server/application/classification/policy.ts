export const MAX_AUTOMATIC_ATTEMPTS = 3;
export const MAX_MANUAL_RETRIES = 1;
export const CLASSIFICATION_LEASE_MS = 60_000;
export const AUTOMATIC_RETRY_DELAYS_MS = [1_000, 5_000] as const;

export const CLASSIFICATION_FAILURE_CODES = Object.freeze([
  "classification_invalid_input",
  "classification_transient_failure",
  "classification_permanent_failure",
  "classification_adapter_failure",
  "classification_photo_unavailable",
  "classification_invalid_response",
] as const);

export type ClassificationFailureCode =
  (typeof CLASSIFICATION_FAILURE_CODES)[number];

export function isClassificationFailureCode(
  value: unknown,
): value is ClassificationFailureCode {
  return (
    typeof value === "string" &&
    CLASSIFICATION_FAILURE_CODES.includes(value as ClassificationFailureCode)
  );
}

export function retryAllowed(input: {
  status: string;
  lastFailureRetryable: boolean;
  manualRetryCount: number;
}): boolean {
  return (
    input.status === "failed" &&
    input.lastFailureRetryable &&
    input.manualRetryCount < MAX_MANUAL_RETRIES
  );
}
