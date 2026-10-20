import type { MessageKey } from "@/features/locale/messages";

export type AuthValidationFlow =
  "register" | "sign-in" | "request-reset" | "reset-password";

export type AuthValidationField =
  "name" | "email" | "password" | "confirmation";

export type AuthValidationValues = Partial<Record<AuthValidationField, string>>;

export type AuthValidationErrors = Partial<
  Record<AuthValidationField, MessageKey>
>;

export function validateAuthForm(
  flow: AuthValidationFlow,
  values: AuthValidationValues,
): AuthValidationErrors {
  const errors: AuthValidationErrors = {};

  if (flow === "register" && !values.name?.trim()) {
    errors.name = "Enter your name.";
  }

  if (flow !== "reset-password") {
    const email = values.email?.trim() ?? "";
    if (!email) {
      errors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+$/u.test(email)) {
      errors.email = "Enter a valid email address.";
    }
  }

  if (flow === "register") {
    const passwordError = validatePassword(
      values.password ?? "",
      "Enter your password.",
    );
    if (passwordError) errors.password = passwordError;
  }

  if (flow === "sign-in" && !values.password) {
    errors.password = "Enter your password.";
  }

  if (flow === "request-reset") return errors;

  if (flow === "reset-password") {
    const password = values.password ?? "";
    const confirmation = values.confirmation ?? "";
    const passwordError = validatePassword(password, "Enter a new password.");
    if (passwordError) errors.password = passwordError;

    if (!confirmation) {
      errors.confirmation = "Confirm your new password.";
    } else if (confirmation.length < 8) {
      errors.confirmation = "Password must be at least 8 characters.";
    } else if (confirmation.length > 128) {
      errors.confirmation = "Password must be no more than 128 characters.";
    } else if (password && confirmation !== password) {
      errors.confirmation = "Passwords must match.";
    }
  }

  return errors;
}

function validatePassword(
  password: string,
  missingMessage: MessageKey,
): MessageKey | undefined {
  if (!password) return missingMessage;
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 128)
    return "Password must be no more than 128 characters.";
  return undefined;
}
