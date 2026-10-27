export type ReportRecord = {
  id?: string;
  reportId?: string;
  observedAt?: string;
  submittedAt?: string;
  description?: string | null;
  location?: {
    latitude?: number;
    longitude?: number;
    source?: "manual_entry" | "browser_geolocation";
    accuracyMeters?: number | null;
  };
  photo?: {
    href?: string;
  };
  correctionOf?: string | null;
  submission?: {
    status?: string;
  };
  classification?: {
    status?: string;
    attempts?: number;
    suggestion?: {
      outcome?: string;
      labels?: Array<{
        label?: string;
        score?: number;
        scoreSemantics?: string;
        detectionCount?: number;
      }>;
      model?: {
        id?: string;
        name?: string;
        version?: string;
      };
      contractVersion?: string;
      processedAt?: string;
      durationMs?: number;
    } | null;
    lastError?: {
      code?: string;
      message?: string;
      retryable?: boolean;
    } | null;
    retryAvailable?: boolean;
  };
  review?: {
    status?: "not_reviewed" | "verified" | "rejected";
    current?: {
      id?: string;
      decision?: "verified" | "rejected";
      humanClassification?: string | null;
      reason?: string;
      createdAt?: string;
    } | null;
  };
};

export type ReportListResponse = {
  items: ReportRecord[];
  nextCursor: string | null;
};

export class ReportApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ReportApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function reportIdOf(report: ReportRecord): string | null {
  return report.id ?? report.reportId ?? null;
}

export async function getReportHistory(
  cursor?: string,
): Promise<ReportListResponse> {
  const query = new URLSearchParams({ limit: "20" });
  if (cursor) query.set("cursor", cursor);

  const response = await fetch(`/api/v1/reports?${query.toString()}`, {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  const body = await readResponse(response);

  if (!isReportList(body)) {
    throw new ReportApiError("The report history response was invalid.", 500);
  }

  return body;
}

export async function getReport(reportId: string): Promise<ReportRecord> {
  const response = await fetch(
    `/api/v1/reports/${encodeURIComponent(reportId)}`,
    {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    },
  );
  const body = await readResponse(response);

  if (!isReportRecord(body)) {
    throw new ReportApiError("The report response was invalid.", 500);
  }

  return body;
}

export async function retryReportClassification(
  reportId: string,
): Promise<ReportRecord> {
  const response = await fetch(
    `/api/v1/reports/${encodeURIComponent(reportId)}/classification/retry`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    },
  );
  const body = await readResponse(response);

  if (!isReportRecord(body)) {
    throw new ReportApiError("The retry response was invalid.", 500);
  }

  return body;
}

export async function submitReport({
  report,
  photo,
  correctionOf,
  idempotencyKey,
}: {
  report: {
    observedAt: string;
    location: {
      latitude: number;
      longitude: number;
      confirmed: true;
      source?: "manual_entry" | "browser_geolocation";
      accuracyMeters?: number | null;
    };
    description?: string;
  };
  photo: File;
  correctionOf?: string;
  idempotencyKey: string;
}): Promise<ReportRecord> {
  const body = new FormData();
  body.append("report", JSON.stringify(report));
  body.append("photo", photo, photo.name);

  const endpoint = correctionOf
    ? `/api/v1/reports/${encodeURIComponent(correctionOf)}/corrections`
    : "/api/v1/reports";
  const response = await fetch(endpoint, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body,
  });
  const result = await readResponse(response);

  if (!isReportRecord(result)) {
    throw new ReportApiError("The submission response was invalid.", 500);
  }

  return result;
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
          fieldErrors[field] = messages.filter(isString);
        }
      }
    }

    throw new ReportApiError(
      isString(error.message)
        ? error.message
        : "We could not reach the report service. Please try again.",
      response.status,
      fieldErrors,
    );
  }

  return body;
}

function isReportList(value: unknown): value is ReportListResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isReportRecord) &&
    (typeof value.nextCursor === "string" || value.nextCursor === null)
  );
}

function isReportRecord(value: unknown): value is ReportRecord {
  return isRecord(value) && (isString(value.id) || isString(value.reportId));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}
