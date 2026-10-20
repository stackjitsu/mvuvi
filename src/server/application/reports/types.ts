export type NormalizedReportInput = {
  observedAt: Date;
  latitude: number;
  longitude: number;
  description: string | null;
};

export type PhotoInput = {
  bytes: Uint8Array;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
};

export type NewReportInput = {
  reporterId: string;
  idempotencyKey: string;
  requestHash: string;
  observedAt: Date;
  latitude: number;
  longitude: number;
  description: string | null;
  correctionOfId: string | null;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
  photoSha256: string;
};

export type ClassificationSuggestion = {
  contractVersion: string;
  requestId: string;
  predictions: {
    label: string;
    score: number;
    scoreSemantics: string;
  }[];
  model: { name: string; version: string };
  responseAt: string;
};

export type ReportRecord = {
  id: string;
  reporterId: string;
  observedAt: Date;
  submittedAt: Date;
  description: string | null;
  latitude: number;
  longitude: number;
  correctionOfId: string | null;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
  photoSha256: string;
  idempotencyKey: string;
  requestHash: string;
  classificationStatus:
    "queued" | "processing" | "result_ready" | "needs_review" | "failed";
  classificationAttemptCount: number;
  classificationSuggestion: ClassificationSuggestion | null;
  classificationFailureCode: string | null;
  classificationRetryAllowed: boolean;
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
  };
  photo: { href: string };
  correctionOf: string | null;
  submission: { status: "submitted" };
  classification: {
    status: ReportRecord["classificationStatus"];
    attemptCount: number;
    suggestion?: ClassificationSuggestion;
    failure?: { code: string };
    retry: { allowed: boolean };
  };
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
    },
    photo: { href: `/api/v1/reports/${report.id}/photo` },
    correctionOf: report.correctionOfId,
    submission: { status: "submitted" },
    classification: {
      status: report.classificationStatus,
      attemptCount: report.classificationAttemptCount,
      ...(report.classificationSuggestion
        ? { suggestion: report.classificationSuggestion }
        : {}),
      ...(report.classificationStatus === "failed" &&
      report.classificationFailureCode
        ? { failure: { code: report.classificationFailureCode } }
        : {}),
      retry: { allowed: report.classificationRetryAllowed },
    },
  };
}
