import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  ReporterAuthorizationError,
  toReporterIdentity,
} from "../../src/server/auth/reporter-identity";

describe("reporter-role fuzz smoke", () => {
  it("accepts only the reporter role across arbitrary role claims", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 80 }), (role) => {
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
      { numRuns: 500, seed: 20_261_014 },
    );
  });
});
