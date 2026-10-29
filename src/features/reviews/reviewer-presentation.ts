import type { MessageKey } from "@/features/locale/messages";
import type { ReviewCommand } from "./review-api";
export type ReviewAction = "classification" | "verified" | "rejected";
export function reviewStateMessage(state: string): MessageKey {
  switch (state) {
    case "not_reviewed":
      return "Not human-reviewed";
    case "verified":
      return "Human verified";
    case "rejected":
      return "Human rejected";
    default:
      return "Unknown review state";
  }
}
export function shapeReviewCommand(
  revision: number,
  classification: string,
  action: ReviewAction,
  reason: string,
): ReviewCommand | null {
  const label = classification.trim();
  const rationale = reason.trim();
  if (
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    revision > 2147483646 ||
    [...label].length > 200
  )
    return null;
  if (action === "classification" && !label) return null;
  if (
    action !== "classification" &&
    (rationale.length === 0 || [...rationale].length > 2000)
  )
    return null;
  return {
    expectedRevision: revision,
    ...(label ? { humanClassification: label } : {}),
    ...(action !== "classification"
      ? { decision: { outcome: action, reason: rationale } }
      : {}),
  };
}
export function reviewErrorMessage(error: unknown): MessageKey {
  const status =
    error && typeof error === "object" && "status" in error
      ? error.status
      : undefined;
  if (status === 401) return "Your session has ended. Sign in to continue.";
  if (status === 403) return "Reviewer access is required.";
  if (status === 404) return "Report not found";
  if (status === 422) return "Check the classification and reason limits.";
  return "Human review is unavailable. Try again.";
}
export const reviewControl =
  "min-h-11 rounded border border-border bg-surface px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-70";
export const reviewPanel = "space-y-4 border border-border bg-surface p-5";
