import type { MessageKey } from "@/features/locale/messages";

const UNVERIFIED_CODE = "EMAIL_NOT_VERIFIED";
const ORIGIN_CODES = new Set(["INVALID_ORIGIN", "MISSING_OR_NULL_ORIGIN"]);

export function signInErrorMessage(code: string | undefined): MessageKey {
  const normalizedCode = code?.toUpperCase();
  if (normalizedCode === UNVERIFIED_CODE) {
    return "Verify your email before signing in. Check your inbox for the verification link.";
  }
  if (normalizedCode && ORIGIN_CODES.has(normalizedCode)) {
    return "This sign-in request came from an untrusted app address. Open Mvuvi at the approved URL or contact the local administrator.";
  }
  return "Email or password was not accepted. Check your details and try again.";
}
