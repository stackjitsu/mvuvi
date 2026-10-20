import { describe, expect, it } from "vitest";
import { decideFailure } from "../../src/server/ml-adapter/retry";

const now = new Date("2026-10-20T12:00:00.000Z");
const base = {
  now,
  retryBaseDelayMs: 1_000,
  retryMaxDelayMs: 10_000,
};

describe("classification retry policy", () => {
  it("retries a retryable failure with exponential backoff", () => {
    expect(
      decideFailure({ ...base, attempts: 1, maxAttempts: 3, retryable: true }),
    ).toEqual({ retryAt: new Date("2026-10-20T12:00:01.000Z") });
    expect(
      decideFailure({ ...base, attempts: 2, maxAttempts: 3, retryable: true }),
    ).toEqual({ retryAt: new Date("2026-10-20T12:00:02.000Z") });
  });

  it("caps the backoff at the configured maximum", () => {
    expect(
      decideFailure({
        ...base,
        attempts: 4,
        maxAttempts: 10,
        retryable: true,
        retryBaseDelayMs: 8_000,
        retryMaxDelayMs: 12_000,
      }),
    ).toEqual({ retryAt: new Date("2026-10-20T12:00:12.000Z") });
  });

  it("does not retry non-retryable or exhausted failures", () => {
    expect(
      decideFailure({ ...base, attempts: 1, maxAttempts: 3, retryable: false }),
    ).toEqual({ retryAt: null });
    expect(
      decideFailure({ ...base, attempts: 3, maxAttempts: 3, retryable: true }),
    ).toEqual({ retryAt: null });
  });
});
