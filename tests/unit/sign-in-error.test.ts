import { describe, expect, it } from "vitest";
import { signInErrorMessage } from "../../src/features/auth/sign-in-error";

describe("sign-in error presentation", () => {
  it("shows verification guidance only for Better Auth's verification code", () => {
    expect(signInErrorMessage("EMAIL_NOT_VERIFIED")).toContain(
      "Verify your email",
    );
    expect(signInErrorMessage("INVALID_ORIGIN")).toContain(
      "untrusted app address",
    );
    expect(signInErrorMessage("MISSING_OR_NULL_ORIGIN")).toContain(
      "untrusted app address",
    );
  });

  it("keeps other credential errors generic", () => {
    expect(signInErrorMessage("INVALID_EMAIL_OR_PASSWORD")).toBe(
      "Email or password was not accepted. Check your details and try again.",
    );
    expect(signInErrorMessage(undefined)).toBe(
      "Email or password was not accepted. Check your details and try again.",
    );
  });
});
