import { describe, expect, it } from "vitest";
import { validateAuthForm } from "../../src/features/auth/auth-validation";
import { translate } from "../../src/features/locale/messages";

describe("localized reporter auth validation", () => {
  it("validates registration fields and preserves the accepted password bounds", () => {
    expect(
      validateAuthForm("register", {
        name: " ",
        email: "not-an-email",
        password: "short",
      }),
    ).toEqual({
      name: "Enter your name.",
      email: "Enter a valid email address.",
      password: "Password must be at least 8 characters.",
    });

    expect(
      validateAuthForm("register", {
        name: "A Reporter",
        email: "reporter@example.test",
        password: "p".repeat(129),
      }).password,
    ).toBe("Password must be no more than 128 characters.");
  });

  it("validates missing sign-in and password-reset inputs without calling auth", () => {
    expect(validateAuthForm("sign-in", {})).toEqual({
      email: "Enter your email address.",
      password: "Enter your password.",
    });
    expect(validateAuthForm("request-reset", { email: "bad" })).toEqual({
      email: "Enter a valid email address.",
    });

    expect(
      validateAuthForm("sign-in", {
        email: "reporter@example.test",
        password: "legacy-short",
      }),
    ).toEqual({});
  });

  it("requires matching reset passwords within the 8–128 character range", () => {
    expect(
      validateAuthForm("reset-password", {
        password: "newpassword",
        confirmation: "differentpassword",
      }),
    ).toEqual({ confirmation: "Passwords must match." });

    expect(
      validateAuthForm("reset-password", {
        password: "p".repeat(129),
        confirmation: "p".repeat(129),
      }),
    ).toEqual({
      password: "Password must be no more than 128 characters.",
      confirmation: "Password must be no more than 128 characters.",
    });
  });

  it("provides validation copy in Kiswahili", () => {
    expect(translate("sw", "Enter a valid email address.")).toBe(
      "Weka anwani sahihi ya barua pepe.",
    );
    expect(translate("sw", "Passwords must match.")).toBe(
      "Manenosiri lazima yalingane.",
    );
  });
});
