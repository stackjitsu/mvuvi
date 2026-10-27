import type { ReportRecord } from "@/features/reports/report-api";

export type ReviewFilter = "all" | "unreviewed" | "attention";

export type ReviewerQueueResponse = {
  items: ReportRecord[];
  nextCursor: string | null;
};

export class ReviewerApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ReviewerApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function getReviewerQueue({
  cursor,
  filter,
}: {
  cursor?: string;
  filter: ReviewFilter;
}): Promise<ReviewerQueueResponse> {
  const query = new URLSearchParams({ filter });
  if (cursor) query.set("cursor", cursor);
  const response = await fetch(`/api/v1/reviewer/reports?${query.toString()}`, {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  const body = await readResponse(response);
  if (
    !isRecord(body) ||
    !Array.isArray(body.items) ||
    !(typeof body.nextCursor === "string" || body.nextCursor === null)
  ) {
    throw new ReviewerApiError("The reviewer queue response was invalid.", 500);
  }
  return body as ReviewerQueueResponse;
}

export async function submitReview({
  reportId,
  decision,
  humanClassification,
  reason,
  idempotencyKey,
}: {
  reportId: string;
  decision: "verified" | "rejected";
  humanClassification?: string;
  reason: string;
  idempotencyKey: string;
}): Promise<ReportRecord> {
  const response = await fetch(
    `/api/v1/reviewer/reports/${encodeURIComponent(reportId)}/reviews`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        decision,
        reason,
        ...(humanClassification ? { humanClassification } : {}),
      }),
    },
  );
  const body = await readResponse(response);
  if (!isRecord(body) || typeof body.id !== "string") {
    throw new ReviewerApiError("The review response was invalid.", 500);
  }
  return body as ReportRecord;
}

async function readResponse(response: Response): Promise<unknown> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : {};
    const fieldErrors: Record<string, string[]> = {};
    if (isRecord(error.fieldErrors)) {
      for (const [field, messages] of Object.entries(error.fieldErrors)) {
        if (Array.isArray(messages)) {
          fieldErrors[field] = messages.filter(
            (message): message is string => typeof message === "string",
          );
        }
      }
    }
    throw new ReviewerApiError(
      typeof error.message === "string"
        ? error.message
        : "We could not reach the reviewer service. Please try again.",
      response.status,
      fieldErrors,
    );
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
