import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getReviewerIdentity,
  ReviewerAuthorizationError,
} from "@/server/auth/reviewer-identity";

function signInPath(next?: string): string {
  if (!next) return "/sign-in";
  const safe =
    next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  return safe ? `/sign-in?next=${encodeURIComponent(safe)}` : "/sign-in";
}

export async function requireReviewer(next?: string) {
  const requestHeaders = await headers();
  // No session cookie means no session/provider/database work is needed.
  if (!requestHeaders.get("cookie")) redirect(signInPath(next));
  try {
    return await getReviewerIdentity(requestHeaders);
  } catch (error) {
    if (error instanceof ReviewerAuthorizationError && error.status === 401)
      redirect(signInPath(next));
    if (error instanceof ReviewerAuthorizationError && error.status === 403)
      return null;
    throw error;
  }
}
