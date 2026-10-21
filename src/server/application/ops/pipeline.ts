/**
 * Read model for the development ops console.
 *
 * The console is an observability view over the classification pipeline, not a
 * product surface: it exposes job state, attempt history, model metadata, and
 * errors, but never reporter coordinates, descriptions, photos, or identities.
 */

export type OpsAttemptView = {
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

export type OpsDetectionView = {
  label: string;
  score: number;
  box: { x1: number; y1: number; x2: number; y2: number };
};

export type OpsJobView = {
  jobId: string;
  reportId: string;
  status: string;
  /** Attempt counter for the current retry budget. */
  attempts: number;
  /** Number of preserved attempt-history rows. */
  attemptCount: number;
  outcome: string | null;
  label: string | null;
  score: number | null;
  detectionCount: number | null;
  scoreSemantics: string | null;
  detections: OpsDetectionView[];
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
  attemptHistory: OpsAttemptView[];
};

export type OpsPipelineSnapshot = {
  generatedAt: string;
  total: number;
  counts: Record<string, number>;
  oldestQueuedAt: string | null;
  lastActivityAt: string | null;
  jobs: OpsJobView[];
};

export type OpsPipelineDelegate = {
  classificationJob: {
    findMany(args: object): Promise<unknown[]>;
    findFirst(args: object): Promise<unknown>;
    count(args: object): Promise<number>;
  };
};

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

const PIPELINE_STATUSES = [
  "queued",
  "processing",
  "result_ready",
  "needs_review",
  "failed",
] as const;

type DatabaseAttempt = {
  attemptNumber: number;
  startedAt: Date | string;
  finishedAt: Date | string | null;
  outcome: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  retryable: boolean | null;
  durationMs: number | null;
  modelId: string | null;
  modelVersion: string | null;
};

type DatabaseJob = {
  id: string;
  reportId: string;
  status: string;
  attempts: number;
  attemptStartedAt: Date | string | null;
  nextAttemptAt: Date | string | null;
  completedAt: Date | string | null;
  result: unknown;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  lastErrorRetryable: boolean | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  attemptHistory?: DatabaseAttempt[];
};

export async function readOpsPipeline(
  delegate: OpsPipelineDelegate,
  options: { limit?: number; now?: Date } = {},
): Promise<OpsPipelineSnapshot> {
  const limit = clampLimit(options.limit);
  const now = options.now ?? new Date();

  const rows = (await delegate.classificationJob.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: {
      attemptHistory: { orderBy: [{ attemptNumber: "asc" }] },
    },
  })) as DatabaseJob[];

  const counts: Record<string, number> = {};
  for (const status of PIPELINE_STATUSES) {
    counts[status] = await delegate.classificationJob.count({
      where: { status },
    });
  }

  const oldestQueued = (await delegate.classificationJob.findFirst({
    where: { status: "queued" },
    orderBy: [{ createdAt: "asc" }],
    select: { createdAt: true },
  })) as { createdAt: Date | string } | null;

  const jobs = rows.map(toJobView);
  const lastActivityAt = jobs.reduce<string | null>((latest, job) => {
    const candidate = job.updatedAt;
    if (!latest || candidate > latest) return candidate;
    return latest;
  }, null);

  return {
    generatedAt: now.toISOString(),
    total: Object.values(counts).reduce((sum, value) => sum + value, 0),
    counts,
    oldestQueuedAt: oldestQueued ? toIsoString(oldestQueued.createdAt) : null,
    lastActivityAt,
    jobs,
  };
}

function toJobView(row: DatabaseJob): OpsJobView {
  const result = parseResult(row.result);
  const attemptHistory = (row.attemptHistory ?? []).map(toAttemptView);

  return {
    jobId: row.id,
    reportId: row.reportId,
    status: row.status,
    attempts: row.attempts,
    attemptCount: attemptHistory.length,
    outcome: result.outcome,
    label: result.label,
    score: result.score,
    detectionCount: result.detectionCount,
    scoreSemantics: result.scoreSemantics,
    detections: result.detections,
    modelId: result.modelId ?? row.attemptHistory?.[0]?.modelId ?? null,
    modelVersion:
      result.modelVersion ?? row.attemptHistory?.[0]?.modelVersion ?? null,
    contractVersion: result.contractVersion,
    durationMs: result.durationMs,
    lastError: row.lastErrorCode
      ? {
          code: row.lastErrorCode,
          message: row.lastErrorMessage ?? "Classification failed.",
          retryable: row.lastErrorRetryable ?? false,
        }
      : null,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
    attemptStartedAt: toNullableIsoString(row.attemptStartedAt),
    nextAttemptAt: toNullableIsoString(row.nextAttemptAt),
    completedAt: toNullableIsoString(row.completedAt),
    attemptHistory,
  };
}

function toAttemptView(attempt: DatabaseAttempt): OpsAttemptView {
  return {
    attemptNumber: attempt.attemptNumber,
    startedAt: toIsoString(attempt.startedAt),
    finishedAt: toNullableIsoString(attempt.finishedAt),
    outcome: attempt.outcome,
    errorCode: attempt.errorCode,
    errorMessage: attempt.errorMessage,
    retryable: attempt.retryable,
    durationMs: attempt.durationMs,
    modelId: attempt.modelId,
    modelVersion: attempt.modelVersion,
  };
}

type ParsedResult = {
  outcome: string | null;
  label: string | null;
  score: number | null;
  detectionCount: number | null;
  scoreSemantics: string | null;
  detections: OpsDetectionView[];
  modelId: string | null;
  modelVersion: string | null;
  contractVersion: string | null;
  durationMs: number | null;
};

function parseResult(value: unknown): ParsedResult {
  const empty: ParsedResult = {
    outcome: null,
    label: null,
    score: null,
    detectionCount: null,
    scoreSemantics: null,
    detections: [],
    modelId: null,
    modelVersion: null,
    contractVersion: null,
    durationMs: null,
  };
  if (!isRecord(value)) return empty;

  const label = Array.isArray(value.labels)
    ? value.labels.find((entry) => isRecord(entry))
    : null;

  return {
    outcome: typeof value.outcome === "string" ? value.outcome : null,
    label: label && typeof label.label === "string" ? label.label : null,
    score: label && typeof label.score === "number" ? label.score : null,
    detectionCount:
      label && typeof label.detectionCount === "number"
        ? label.detectionCount
        : null,
    scoreSemantics:
      label && typeof label.scoreSemantics === "string"
        ? label.scoreSemantics
        : null,
    detections: parseDetections(value.detections),
    modelId:
      isRecord(value.model) && typeof value.model.id === "string"
        ? value.model.id
        : null,
    modelVersion:
      isRecord(value.model) && typeof value.model.version === "string"
        ? value.model.version
        : null,
    contractVersion:
      typeof value.contractVersion === "string" ? value.contractVersion : null,
    durationMs: typeof value.durationMs === "number" ? value.durationMs : null,
  };
}

function parseDetections(value: unknown): OpsDetectionView[] {
  if (!Array.isArray(value)) return [];

  const detections: OpsDetectionView[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || !isRecord(entry.box)) continue;
    const { x1, y1, x2, y2 } = entry.box;
    if (
      typeof x1 !== "number" ||
      typeof y1 !== "number" ||
      typeof x2 !== "number" ||
      typeof y2 !== "number" ||
      typeof entry.label !== "string" ||
      typeof entry.score !== "number"
    ) {
      continue;
    }
    detections.push({
      label: entry.label,
      score: entry.score,
      box: { x1, y1, x2, y2 },
    });
  }
  return detections;
}

function clampLimit(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value))
    return DEFAULT_LIMIT;
  return Math.min(Math.max(Math.trunc(value), 1), MAX_LIMIT);
}

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toNullableIsoString(value: Date | string | null): string | null {
  if (value === null) return null;
  return toIsoString(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
