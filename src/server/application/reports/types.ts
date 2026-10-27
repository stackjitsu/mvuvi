export type ReportLocationSource = "manual_entry" | "browser_geolocation";

export type NormalizedReportInput = {
  observedAt: Date;
  latitude: number;
  longitude: number;
  locationSource: ReportLocationSource;
  locationAccuracyMeters: number | null;
  description: string | null;
};

export type PhotoInput = {
  bytes: Uint8Array;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
};

export type ClassificationSuggestion = {
  outcome: "completed" | "needs_review" | "no_match";
  labels: Array<{
    label: string;
    score: number;
    scoreSemantics: "max_detection_confidence";
    detectionCount: number;
  }>;
  model: {
    id: string;
    name: string;
    version: string;
  };
  contractVersion: string;
  processedAt: string;
  durationMs: number;
};

export type ClassificationError = {
  code: string;
  message: string;
  retryable: boolean;
};

export type ReviewDecision = "verified" | "rejected";

export type ReportReviewRecord = {
  id: string;
  reviewerId: string;
  decision: ReviewDecision;
  humanClassification: string | null;
  reason: string;
  createdAt: Date;
};

export type ReportReviewRepresentation = {
  status: "not_reviewed" | ReviewDecision;
  current: {
    id: string;
    decision: ReviewDecision;
    humanClassification: string | null;
    reason: string;
    createdAt: string;
  } | null;
};

export type NewReportInput = {
  reporterId: string;
  idempotencyKey: string;
  requestHash: string;
  observedAt: Date;
  latitude: number;
  longitude: number;
  locationSource: ReportLocationSource;
  locationAccuracyMeters: number | null;
  description: string | null;
  correctionOfId: string | null;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
  photoSha256: string;
};

export type ReportRecord = {
  id: string;
  reporterId: string;
  observedAt: Date;
  submittedAt: Date;
  description: string | null;
  latitude: number;
  longitude: number;
  locationSource: ReportLocationSource;
  locationAccuracyMeters: number | null;
  correctionOfId: string | null;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
  photoSha256: string;
  idempotencyKey: string;
  requestHash: string;
  classificationStatus:
    "queued" | "processing" | "result_ready" | "needs_review" | "failed";
  classificationAttempts?: number;
  classificationSuggestion?: ClassificationSuggestion | null;
  classificationError?: ClassificationError | null;
  currentReview?: ReportReviewRecord | null;
};

export type ReportRepresentation = {
  id: string;
  observedAt: string;
  submittedAt: string;
  description: string | null;
  location: {
    latitude: number;
    longitude: number;
    confirmed: true;
    source: ReportLocationSource;
    accuracyMeters: number | null;
  };
  photo: { href: string };
  correctionOf: string | null;
  submission: { status: "submitted" };
  classification: {
    status: ReportRecord["classificationStatus"];
    attempts: number;
    suggestion: ClassificationSuggestion | null;
    lastError: ClassificationError | null;
    retryAvailable: boolean;
  };
  review: ReportReviewRepresentation;
};

export type ReportCursor = {
  submittedAt: Date;
  id: string;
};

export type ReportListPage = {
  records: ReportRecord[];
  nextCursor: string | null;
};

export function toReportRepresentation(
  report: ReportRecord,
): ReportRepresentation {
  return {
    id: report.id,
    observedAt: report.observedAt.toISOString(),
    submittedAt: report.submittedAt.toISOString(),
    description: report.description,
    location: {
      latitude: report.latitude,
      longitude: report.longitude,
      confirmed: true,
      source: report.locationSource,
      accuracyMeters: report.locationAccuracyMeters,
    },
    photo: { href: `/api/v1/reports/${report.id}/photo` },
    correctionOf: report.correctionOfId,
    submission: { status: "submitted" },
    classification: {
      status: report.classificationStatus,
      attempts: report.classificationAttempts ?? 0,
      suggestion: report.classificationSuggestion ?? null,
      lastError: report.classificationError ?? null,
      retryAvailable: report.classificationStatus === "failed",
    },
    review: {
      status: report.currentReview?.decision ?? "not_reviewed",
      current: report.currentReview
        ? {
            id: report.currentReview.id,
            decision: report.currentReview.decision,
            humanClassification: report.currentReview.humanClassification,
            reason: report.currentReview.reason,
            createdAt: report.currentReview.createdAt.toISOString(),
          }
        : null,
    },
  };
}
