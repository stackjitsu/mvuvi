import type { AuthenticatedUser } from "./reporter-identity";

export type ReviewerIdentity = {
  userId: string;
  email: string;
  role: "reviewer";
};

export class ReviewerAuthorizationError extends Error {
  constructor(
    readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "ReviewerAuthorizationError";
  }
}

export function toReviewerIdentity(
  user: AuthenticatedUser | null,
): ReviewerIdentity {
  if (!user) {
    throw new ReviewerAuthorizationError(401, "Authentication is required.");
  }
  if (user.role !== "reviewer") {
    throw new ReviewerAuthorizationError(403, "Reviewer access is required.");
  }
  return { userId: user.id, email: user.email, role: "reviewer" };
}

export async function getReviewerIdentity(
  headers: Headers,
): Promise<ReviewerIdentity> {
  const { auth } = await import("./index");
  const session = await auth.api.getSession({ headers });
  return toReviewerIdentity(session?.user ?? null);
}
