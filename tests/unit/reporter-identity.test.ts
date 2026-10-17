import { describe, expect, it } from "vitest";
import {
  ReporterAuthorizationError,
  toReporterIdentity,
} from "../../src/server/auth/reporter-identity";

describe("reporter identity authorization", () => {
  it("returns a stable reporter identity for an authenticated reporter", () => {
    expect(
      toReporterIdentity({
        id: "reporter-123",
        email: "reporter@example.test",
        role: "reporter",
      }),
    ).toEqual({
      userId: "reporter-123",
      email: "reporter@example.test",
      role: "reporter",
    });
  });

  it("rejects missing sessions and non-reporter roles", () => {
    expect(() => toReporterIdentity(null)).toThrowError(
      new ReporterAuthorizationError(401, "Authentication is required."),
    );
    expect(() =>
      toReporterIdentity({
        id: "reviewer-123",
        email: "reviewer@example.test",
        role: "reviewer",
      }),
    ).toThrowError(ReporterAuthorizationError);
  });
});
