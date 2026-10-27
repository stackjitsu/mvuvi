import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  getReviewerIdentity,
  ReviewerAuthorizationError,
} from "@/server/auth/reviewer-identity";

export async function requireReviewer() {
  try {
    return await getReviewerIdentity(await headers());
  } catch (error) {
    if (error instanceof ReviewerAuthorizationError) {
      if (error.status === 401) redirect("/sign-in");
      notFound();
    }
    throw error;
  }
}
