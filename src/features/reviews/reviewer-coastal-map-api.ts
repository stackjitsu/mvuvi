import {
  COASTAL_AREA_IDS,
  type ReviewerCoastalMapResponse,
} from "@/contracts/coastal-brief";

export class ReviewerCoastalMapApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ReviewerCoastalMapApiError";
  }
}

export async function getReviewerCoastalMap(): Promise<ReviewerCoastalMapResponse> {
  const response = await fetch("/api/v1/reviewer/coastal-brief", {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : {};
    throw new ReviewerCoastalMapApiError(
      typeof error.message === "string"
        ? error.message
        : "The coastal map context could not be loaded.",
      response.status,
    );
  }
  if (!isReviewerCoastalMap(body)) {
    throw new ReviewerCoastalMapApiError(
      "The coastal map response was invalid.",
      500,
    );
  }
  return body;
}

function isReviewerCoastalMap(
  value: unknown,
): value is ReviewerCoastalMapResponse {
  if (
    !isRecord(value) ||
    typeof value.checkedAt !== "string" ||
    value.refreshAfterSeconds !== 1_800 ||
    !Array.isArray(value.areas) ||
    value.areas.length !== COASTAL_AREA_IDS.length
  ) {
    return false;
  }

  const seen = new Set<string>();
  return value.areas.every((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.area !== "string" ||
      !COASTAL_AREA_IDS.includes(
        entry.area as (typeof COASTAL_AREA_IDS)[number],
      ) ||
      seen.has(entry.area)
    ) {
      return false;
    }
    seen.add(entry.area);
    if (entry.status === "unavailable") return true;
    if (entry.status !== "available" || !isRecord(entry.brief)) return false;
    return entry.brief.area === entry.area && Array.isArray(entry.brief.hours);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
