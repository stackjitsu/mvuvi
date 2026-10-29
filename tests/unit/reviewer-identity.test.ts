import { describe, expect, it } from "vitest";
import {
  toReporterIdentity,
  ReporterAuthorizationError,
} from "../../src/server/auth/reporter-identity";
import {
  toReviewerIdentity,
  ReviewerAuthorizationError,
} from "../../src/server/auth/reviewer-identity";

const reporter = {
  id: "reporter-a",
  email: "reporter@example.org",
  role: "reporter",
};
const reviewer = {
  id: "reviewer-a",
  email: "reviewer@example.org",
  role: "reviewer",
  emailVerified: true,
};

describe("reporter and reviewer access boundaries", () => {
  it("rejects a reviewer from reporter-only operations", () => {
    expect(() => toReporterIdentity(reviewer)).toThrow(
      ReporterAuthorizationError,
    );
  });

  it("rejects a reporter from reviewer-only operations", () => {
    expect(() => toReviewerIdentity(reporter)).toThrow(
      ReviewerAuthorizationError,
    );
  });

  it("rejects unauthenticated reviewer access", () => {
    expect(() => toReviewerIdentity(null)).toThrow(ReviewerAuthorizationError);
  });

  it.each([undefined, false])(
    "rejects a reviewer without verified email (%s)",
    (emailVerified) => {
      expect(() => toReviewerIdentity({ ...reviewer, emailVerified })).toThrow(
        ReviewerAuthorizationError,
      );
    },
  );

  it.each(["admin", "reviewer,reporter", "Reviewer", "reporter"])(
    "requires the exact reviewer role (%s)",
    (role) => {
      expect(() => toReviewerIdentity({ ...reviewer, role })).toThrow(
        ReviewerAuthorizationError,
      );
    },
  );

  it("accepts the matching roles", () => {
    expect(toReporterIdentity(reporter).userId).toBe("reporter-a");
    expect(toReviewerIdentity(reviewer).userId).toBe("reviewer-a");
  });
});
