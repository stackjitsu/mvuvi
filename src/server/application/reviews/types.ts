import type {
  ClassificationSuggestion,
  ReportRepresentation,
} from "../reports/types";

export type ReviewState = "not_reviewed" | "verified" | "rejected";
export type Actor = { userId: string };
export type ReviewCommand = {
  expectedRevision: number;
  humanClassification?: string;
  decision?: { outcome: "verified" | "rejected"; reason: string };
};
export type ClassificationReference = { eventId: string; revision: number };
export type ReviewEvent = {
  id: string;
  reportId: string;
  revision: number;
  schemaVersion: 1;
  actor: Actor;
  recordedAt: string;
  humanClassification: { text: string; source: "human" } | null;
  decision: {
    outcome: "verified" | "rejected";
    reason: string;
    supersedesDecisionEventId: string | null;
    assessedClassification: ClassificationReference | null;
  } | null;
};
type Attribution = {
  eventId: string;
  revision: number;
  actor: Actor;
  recordedAt: string;
};
export type ReviewSummary = {
  revision: number;
  state: ReviewState;
  humanClassification:
    (NonNullable<ReviewEvent["humanClassification"]> & Attribution) | null;
  decision: (NonNullable<ReviewEvent["decision"]> & Attribution) | null;
  classificationChangedAfterDecision: boolean;
};
export type ReviewerReport = Omit<ReportRepresentation, "photo"> & {
  photo: { href: string };
  review: ReviewSummary;
};
export type AiAttempt = {
  attemptNumber: number;
  startedAt: string;
  finishedAt: string | null;
  outcome: "completed" | "needs_review" | "no_match" | null;
  error: { code: string; message: string; retryable: boolean } | null;
  durationMs: number | null;
  contractVersion: string | null;
  model: { id: string | null; version: string | null } | null;
  suggestion: ClassificationSuggestion | null;
};
export type Page<T> = { items: T[]; nextCursor: string | null };
export type ReviewQuery = {
  limit: number;
  state: ReviewState | "all";
  after: { submittedAt: string; id: string } | null;
};
export type HistoryQuery = { limit: number; after: number };
export const emptyReview = (): ReviewSummary => ({
  revision: 0,
  state: "not_reviewed",
  humanClassification: null,
  decision: null,
  classificationChangedAfterDecision: false,
});

export function foldReview(
  previous: ReviewSummary,
  event: ReviewEvent,
): ReviewSummary {
  const attribution = {
    eventId: event.id,
    revision: event.revision,
    actor: event.actor,
    recordedAt: event.recordedAt,
  };
  const humanClassification = event.humanClassification
    ? { ...event.humanClassification, ...attribution }
    : previous.humanClassification;
  const decision = event.decision
    ? { ...event.decision, ...attribution }
    : previous.decision;
  return {
    revision: event.revision,
    state: decision?.outcome ?? "not_reviewed",
    humanClassification,
    decision,
    classificationChangedAfterDecision: !!(
      decision &&
      humanClassification &&
      humanClassification.revision > decision.revision
    ),
  };
}
