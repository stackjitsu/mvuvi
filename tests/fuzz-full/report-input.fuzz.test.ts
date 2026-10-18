import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ApplicationApiError } from "../../src/server/application/reports/errors";
import {
  parseIdempotencyKey,
  parseReportJson,
} from "../../src/server/application/reports/validation";

describe("report input extended fuzz", () => {
  it("keeps arbitrary JSON input within normalized report or validation-error states", () => {
    fc.assert(
      fc.property(fc.anything(), (value) => {
        try {
          const parsed = parseReportJson(value);
          expect(Number.isFinite(parsed.observedAt.getTime())).toBe(true);
          expect(parsed.latitude).toBeGreaterThanOrEqual(-90);
          expect(parsed.latitude).toBeLessThanOrEqual(90);
          expect(parsed.longitude).toBeGreaterThanOrEqual(-180);
          expect(parsed.longitude).toBeLessThanOrEqual(180);
          expect(
            parsed.description === null ||
              [...parsed.description].length <= 1_000,
          ).toBe(true);
        } catch (error) {
          expect(error).toBeInstanceOf(ApplicationApiError);
          expect((error as ApplicationApiError).status).toBe(422);
        }
      }),
      { numRuns: 10_000, seed: 20_261_017 },
    );
  });

  it("never accepts a non-UUIDv4 idempotency key", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 512 }), (key) => {
        try {
          expect(parseIdempotencyKey(key)).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
          );
        } catch (error) {
          expect(error).toBeInstanceOf(ApplicationApiError);
          expect((error as ApplicationApiError).status).toBe(422);
        }
      }),
      { numRuns: 10_000, seed: 20_261_018 },
    );
  });
});
