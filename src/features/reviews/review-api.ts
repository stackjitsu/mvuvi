import type {
  AiAttempt,
  Page,
  ReviewCommand,
  ReviewEvent,
  ReviewerReport,
  ReviewSummary,
} from "@/server/application/reviews/types";
export type {
  AiAttempt,
  Page,
  ReviewCommand,
  ReviewEvent,
  ReviewerReport,
  ReviewSummary,
};

export class ReviewApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}
export async function reviewRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ReviewApiError(
      response.status,
      typeof body?.error?.code === "string" ? body.error.code : "UNKNOWN",
    );
  }
  return response.json() as Promise<T>;
}
export const reviewerPath = (id: string) =>
  `/api/v1/reviewer/reports/${encodeURIComponent(id)}`;
export const getReviewerReport = (id: string) =>
  reviewRequest<ReviewerReport>(reviewerPath(id));
export const getOwnReview = (id: string) =>
  reviewRequest<ReviewSummary>(
    `/api/v1/reports/${encodeURIComponent(id)}/review`,
  );
export function appendReview(id: string, command: ReviewCommand, key: string) {
  return reviewRequest<{ event: ReviewEvent }>(`${reviewerPath(id)}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(command),
  });
}
