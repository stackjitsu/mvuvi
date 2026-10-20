export type FailureDecisionInput = {
  /** 1-based number of the attempt that just failed. */
  attempts: number;
  maxAttempts: number;
  retryable: boolean;
  now: Date;
  retryBaseDelayMs: number;
  retryMaxDelayMs: number;
};

export type FailureDecision = {
  retryAt: Date | null;
};

export function decideFailure({
  attempts,
  maxAttempts,
  retryable,
  now,
  retryBaseDelayMs,
  retryMaxDelayMs,
}: FailureDecisionInput): FailureDecision {
  if (!retryable || attempts >= maxAttempts) return { retryAt: null };
  const exponent = Math.max(0, attempts - 1);
  const delay = Math.min(retryMaxDelayMs, retryBaseDelayMs * 2 ** exponent);
  return { retryAt: new Date(now.getTime() + delay) };
}
