import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getReviewerIdentity,
  ReviewerAuthorizationError,
} from "@/server/auth/reviewer-identity";
export async function requireReviewer() {
  const requestHeaders = await headers();
  // No session cookie means no session/provider/database work is needed.
  if (!requestHeaders.get("cookie")) redirect("/sign-in");
  try {
    return await getReviewerIdentity(requestHeaders);
  } catch (error) {
    if (error instanceof ReviewerAuthorizationError && error.status === 401)
      redirect("/sign-in");
    if (error instanceof ReviewerAuthorizationError && error.status === 403)
      return null;
    throw error;
  }
}
