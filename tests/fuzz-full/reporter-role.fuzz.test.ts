import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  ReporterAuthorizationError,
  toReporterIdentity,
} from "../../src/server/auth/reporter-identity";

describe("reporter-role extended fuzz", () => {
  it("rejects every arbitrary role except the exact reporter grant", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 256 }), (role) => {
        if (role === "reporter") {
          expect(
            toReporterIdentity({
              id: "user-1",
              email: "person@example.test",
              role,
            }).role,
          ).toBe("reporter");
          return;
        }

        expect(() =>
          toReporterIdentity({
            id: "user-1",
            email: "person@example.test",
            role,
          }),
        ).toThrowError(ReporterAuthorizationError);
      }),
      { numRuns: 100_000, seed: 20_261_014 },
    );
  });
});
