import { describe, expect, it } from "vitest";
import {
  shapeReviewCommand,
  reviewStateMessage,
  reviewErrorMessage,
} from "@/features/reviews/reviewer-presentation";
import { translate } from "@/features/locale/messages";
import { ReviewApiError } from "@/features/reviews/review-api";
describe("human review presentation boundary", () => {
  it("supports independent classification-only without a fabricated decision", () => {
    expect(
      shapeReviewCommand(0, "  Plastic  ", "classification", "ignored"),
    ).toEqual({ expectedRevision: 0, humanClassification: "Plastic" });
  });
  it("allows reasoned decisions without imposing an ML taxonomy or human label", () => {
    expect(
      shapeReviewCommand(2, "", "verified", "  Evidence inspected  "),
    ).toEqual({
      expectedRevision: 2,
      decision: { outcome: "verified", reason: "Evidence inspected" },
    });
    expect(
      shapeReviewCommand(2, "Mixed material", "rejected", "Not waste"),
    ).toEqual({
      expectedRevision: 2,
      humanClassification: "Mixed material",
      decision: { outcome: "rejected", reason: "Not waste" },
    });
  });
  it("enforces code-point bounds after trim, not UTF-16 length", () => {
    expect(
      shapeReviewCommand(0, " 🐟 ".repeat(1).trim(), "classification", ""),
    ).not.toBeNull();
    expect(
      shapeReviewCommand(0, "😀".repeat(200), "classification", ""),
    ).not.toBeNull();
    expect(
      shapeReviewCommand(0, "😀".repeat(201), "classification", ""),
    ).toBeNull();
    expect(
      shapeReviewCommand(0, "", "verified", "😀".repeat(2000)),
    ).not.toBeNull();
    expect(shapeReviewCommand(0, "", "rejected", "😀".repeat(2001))).toBeNull();
    expect(shapeReviewCommand(0, " ", "classification", "")).toBeNull();
    expect(shapeReviewCommand(0, "", "verified", " \n ")).toBeNull();
  });
  it.each([-1, 1.5, 2147483647, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity])(
    "rejects invalid revision %s",
    (revision) => {
      expect(
        shapeReviewCommand(revision, "Plastic", "classification", ""),
      ).toBeNull();
    },
  );
  it("keeps unknown states safe and distinguishes model needs-review from human state", () => {
    expect(reviewStateMessage("needs_review")).toBe("Unknown review state");
    expect(reviewStateMessage("not_reviewed")).toBe("Not human-reviewed");
    expect(reviewStateMessage("verified")).toBe("Human verified");
    expect(translate("sw", reviewStateMessage("rejected"))).toBe(
      "Imekataliwa na binadamu",
    );
    expect(translate("en", reviewStateMessage("rejected"))).toBe(
      "Human rejected",
    );
  });
  it("does not display raw server/provider errors", () => {
    expect(reviewErrorMessage(new Error("secret"))).toBe(
      "Human review is unavailable. Try again.",
    );
    expect(
      reviewErrorMessage(new ReviewApiError(401, "AUTHENTICATION_REQUIRED")),
    ).toBe("Your session has ended. Sign in to continue.");
    expect(
      reviewErrorMessage(new ReviewApiError(403, "REVIEWER_REQUIRED")),
    ).toBe("Reviewer access is required.");
  });
});
