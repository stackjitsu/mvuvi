export type ReviewerIdentity = {
  userId: string;
  email: string;
  role: "reviewer";
};
export class ReviewerAuthorizationError extends Error {
  constructor(readonly status: 401 | 403) {
    super(
      status === 401
        ? "Authentication is required."
        : "Reviewer access is required.",
    );
  }
}
export function toReviewerIdentity(
  user: {
    id: string;
    email?: string | null;
    role?: string | null;
    emailVerified?: boolean;
  } | null,
): ReviewerIdentity {
  if (!user) throw new ReviewerAuthorizationError(401);
  if (user.role !== "reviewer" || user.emailVerified !== true)
    throw new ReviewerAuthorizationError(403);
  return { userId: user.id, email: user.email ?? "", role: "reviewer" };
}
export async function getReviewerIdentity(
  headers: Headers,
): Promise<ReviewerIdentity> {
  const { auth } = await import("./index");
  return toReviewerIdentity(
    (await auth.api.getSession({ headers }))?.user ?? null,
  );
}
