export type OpsAttempt = {
  attemptNumber: number;
  startedAt: string;
  finishedAt: string | null;
  outcome: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  retryable: boolean | null;
  durationMs: number | null;
  modelId: string | null;
  modelVersion: string | null;
};

export type OpsDetection = {
  label: string;
  score: number;
  box: { x1: number; y1: number; x2: number; y2: number };
};

export type OpsJob = {
  jobId: string;
  reportId: string;
  status: string;
  attempts: number;
  attemptCount: number;
  outcome: string | null;
  label: string | null;
  score: number | null;
  detectionCount: number | null;
  scoreSemantics: string | null;
  detections: OpsDetection[];
  modelId: string | null;
  modelVersion: string | null;
  contractVersion: string | null;
  durationMs: number | null;
  lastError: {
    code: string;
    message: string;
    retryable: boolean;
  } | null;
  createdAt: string;
  updatedAt: string;
  attemptStartedAt: string | null;
  nextAttemptAt: string | null;
  completedAt: string | null;
  attemptHistory: OpsAttempt[];
};

export type OpsPipeline = {
  generatedAt: string;
  total: number;
  counts: Record<string, number>;
  oldestQueuedAt: string | null;
  lastActivityAt: string | null;
  jobs: OpsJob[];
};

export class OpsApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "OpsApiError";
  }
}

export async function fetchOpsPipeline(
  token: string,
  limit = 25,
): Promise<OpsPipeline> {
  const response = await fetch(`/api/v1/ops/pipeline?limit=${limit}`, {
    headers: {
      Accept: "application/json",
      "x-ops-console-token": token,
    },
    cache: "no-store",
  });

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : null;
    throw new OpsApiError(
      error && typeof error.message === "string"
        ? error.message
        : "The ops console could not read the pipeline.",
      response.status,
    );
  }

  if (!isOpsPipeline(body)) {
    throw new OpsApiError("The pipeline response was invalid.", 500);
  }

  return body;
}

export async function fetchOpsPhotoBlob(
  token: string,
  reportId: string,
): Promise<Blob> {
  const response = await fetch(
    `/api/v1/ops/reports/${encodeURIComponent(reportId)}/photo`,
    {
      headers: { "x-ops-console-token": token },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new OpsApiError(
      "The stored report photo could not be read.",
      response.status,
    );
  }

  return response.blob();
}

function isOpsPipeline(value: unknown): value is OpsPipeline {
  return (
    isRecord(value) &&
    typeof value.generatedAt === "string" &&
    typeof value.total === "number" &&
    isRecord(value.counts) &&
    Array.isArray(value.jobs) &&
    value.jobs.every((job) => isRecord(job) && typeof job.jobId === "string")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
