import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ApplicationApiError } from "../../src/server/application/reports/errors";
import {
  parseIdempotencyKey,
  parseReportJson,
} from "../../src/server/application/reports/validation";

describe("report input fuzz smoke", () => {
  it("returns a validated report or a typed validation error for arbitrary JSON values", () => {
    fc.assert(
      fc.property(fc.anything(), (value) => {
        try {
          const parsed = parseReportJson(value);
          expect(parsed.observedAt).toBeInstanceOf(Date);
          expect(parsed.latitude).toBeGreaterThanOrEqual(-90);
          expect(parsed.latitude).toBeLessThanOrEqual(90);
          expect(parsed.longitude).toBeGreaterThanOrEqual(-180);
          expect(parsed.longitude).toBeLessThanOrEqual(180);
        } catch (error) {
          expect(error).toBeInstanceOf(ApplicationApiError);
        }
      }),
      { numRuns: 500, seed: 20_261_017 },
    );
  });

  it("accepts only UUIDv4 keys under arbitrary header values", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 160 }), (key) => {
        try {
          const normalized = parseIdempotencyKey(key);
          expect(normalized).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
          );
        } catch (error) {
          expect(error).toBeInstanceOf(ApplicationApiError);
        }
      }),
      { numRuns: 500, seed: 20_261_018 },
    );
  });
});
