import type {
  ClassificationError,
  ClassificationSuggestion,
  NewReportInput,
  ReportCursor,
  ReportRecord,
  ReviewDecision,
} from "./types";

export type ReviewQueueFilter = "all" | "unreviewed" | "attention";

export type NewReviewRecord = {
  reportId: string;
  reviewerId: string;
  decision: ReviewDecision;
  humanClassification: string | null;
  reason: string;
  idempotencyKey: string;
  requestHash: string;
};

export interface ReportRepository {
  findByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<ReportRecord | null>;
  createWithQueuedJob(input: NewReportInput): Promise<ReportRecord>;
  listOwned(
    reporterId: string,
    limit: number,
    cursor: ReportCursor | null,
  ): Promise<ReportRecord[]>;
  findOwned(reporterId: string, reportId: string): Promise<ReportRecord | null>;
  findById(reportId: string): Promise<ReportRecord | null>;
  listForReview(
    limit: number,
    cursor: ReportCursor | null,
    filter: ReviewQueueFilter,
  ): Promise<ReportRecord[]>;
  findReviewByIdempotencyKey(
    reviewerId: string,
    idempotencyKey: string,
  ): Promise<{ report: ReportRecord; requestHash: string } | null>;
  createReview(input: NewReviewRecord): Promise<ReportRecord>;
}

type PrismaDelegate = {
  create(args: object): Promise<unknown>;
  findFirst(args: object): Promise<unknown>;
  findMany(args: object): Promise<unknown[]>;
  findUnique(args: object): Promise<unknown>;
};

type PrismaTransaction = {
  report: PrismaDelegate;
  classificationJob: PrismaDelegate;
};

export type PrismaReportsClient = PrismaTransaction & {
  reportReview: PrismaDelegate;
  $transaction<T>(
    callback: (transaction: PrismaTransaction) => Promise<T>,
  ): Promise<T>;
};

type DatabaseReport = {
  id: string;
  reporterId: string;
  observedAt: Date | string;
  submittedAt: Date | string;
  description: string | null;
  latitude: number;
  longitude: number;
  locationSource: ReportRecord["locationSource"];
  locationAccuracyMeters: number | null;
  correctionOfId: string | null;
  photoStorageKey: string;
  photoMediaType: ReportRecord["photoMediaType"];
  photoSha256: string;
  idempotencyKey: string;
  requestHash: string;
  classificationJob?: {
    status: ReportRecord["classificationStatus"];
    attempts: number;
    result: unknown;
    lastErrorCode: string | null;
    lastErrorMessage: string | null;
    lastErrorRetryable: boolean | null;
  } | null;
  reviews?: DatabaseReview[];
};

type DatabaseReview = {
  id: string;
  reviewerId: string;
  decision: ReviewDecision;
  humanClassification: string | null;
  reason: string;
  createdAt: Date | string;
};

const CLASSIFICATION_JOB_SELECT = {
  status: true,
  attempts: true,
  result: true,
  lastErrorCode: true,
  lastErrorMessage: true,
  lastErrorRetryable: true,
} as const;

const REVIEW_SELECT = {
  id: true,
  reviewerId: true,
  decision: true,
  humanClassification: true,
  reason: true,
  createdAt: true,
} as const;

function toReportRecord(value: unknown, queuedIfMissing = false): ReportRecord {
  const row = value as DatabaseReport;
  const job = row.classificationJob;
  const classificationStatus =
    job?.status ?? (queuedIfMissing ? "queued" : null);
  if (!classificationStatus) {
    throw new Error("Persisted report is missing its classification job.");
  }

  return {
    id: row.id,
    reporterId: row.reporterId,
    observedAt: new Date(row.observedAt),
    submittedAt: new Date(row.submittedAt),
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    locationSource: row.locationSource ?? "manual_entry",
    locationAccuracyMeters:
      row.locationAccuracyMeters === null ||
      row.locationAccuracyMeters === undefined
        ? null
        : Number(row.locationAccuracyMeters),
    correctionOfId: row.correctionOfId,
    photoStorageKey: row.photoStorageKey,
    photoMediaType: row.photoMediaType,
    photoSha256: row.photoSha256,
    idempotencyKey: row.idempotencyKey,
    requestHash: row.requestHash,
    classificationStatus,
    classificationAttempts: job?.attempts ?? 0,
    classificationSuggestion: parseSuggestion(job?.result),
    classificationError: parseError(job),
    currentReview: parseReview(row.reviews?.[0]),
  };
}

function parseReview(
  value: DatabaseReview | undefined,
): ReportRecord["currentReview"] {
  if (!value) return null;
  return {
    id: value.id,
    reviewerId: value.reviewerId,
    decision: value.decision,
    humanClassification: value.humanClassification,
    reason: value.reason,
    createdAt: new Date(value.createdAt),
  };
}

function parseSuggestion(value: unknown): ClassificationSuggestion | null {
  if (!isRecord(value)) return null;
  if (
    value.contractVersion !== "1" ||
    (value.outcome !== "completed" &&
      value.outcome !== "needs_review" &&
      value.outcome !== "no_match") ||
    !Array.isArray(value.labels) ||
    !isRecord(value.model) ||
    typeof value.model.id !== "string" ||
    typeof value.model.name !== "string" ||
    typeof value.model.version !== "string" ||
    typeof value.processedAt !== "string" ||
    Number.isNaN(Date.parse(value.processedAt)) ||
    typeof value.durationMs !== "number"
  ) {
    return null;
  }

  const labels = value.labels.flatMap((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.label !== "string" ||
      typeof entry.score !== "number" ||
      entry.scoreSemantics !== "max_detection_confidence" ||
      typeof entry.detectionCount !== "number"
    ) {
      return [];
    }
    return [
      {
        label: entry.label,
        score: entry.score,
        scoreSemantics: "max_detection_confidence" as const,
        detectionCount: entry.detectionCount,
      },
    ];
  });
  if (labels.length !== value.labels.length) return null;

  return {
    outcome: value.outcome,
    labels,
    model: {
      id: value.model.id,
      name: value.model.name,
      version: value.model.version,
    },
    contractVersion: value.contractVersion,
    processedAt: value.processedAt,
    durationMs: value.durationMs,
  };
}

function parseError(
  job: DatabaseReport["classificationJob"],
): ClassificationError | null {
  if (!job?.lastErrorCode) return null;
  return {
    code: job.lastErrorCode,
    message: job.lastErrorMessage ?? "Classification failed.",
    retryable: job.lastErrorRetryable ?? false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export class PrismaReportRepository implements ReportRepository {
  constructor(
    private readonly clientProvider: () => Promise<PrismaReportsClient> = loadPrismaReportsClient,
  ) {}

  private async database(): Promise<PrismaReportsClient> {
    return this.clientProvider();
  }

  async findByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<ReportRecord | null> {
    const database = await this.database();
    const row = await database.report.findUnique({
      where: {
        reporterId_idempotencyKey: { reporterId, idempotencyKey },
      },
      include: {
        classificationJob: { select: CLASSIFICATION_JOB_SELECT },
        reviews: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: REVIEW_SELECT,
        },
      },
    });
    return row ? toReportRecord(row) : null;
  }

  async createWithQueuedJob(input: NewReportInput): Promise<ReportRecord> {
    const database = await this.database();
    return database.$transaction(async (transaction) => {
      const row = await transaction.report.create({
        data: {
          reporterId: input.reporterId,
          observedAt: input.observedAt,
          description: input.description,
          latitude: input.latitude,
          longitude: input.longitude,
          locationSource: input.locationSource,
          locationAccuracyMeters: input.locationAccuracyMeters,
          correctionOfId: input.correctionOfId,
          photoStorageKey: input.photoStorageKey,
          photoMediaType: input.photoMediaType,
          photoSha256: input.photoSha256,
          idempotencyKey: input.idempotencyKey,
          requestHash: input.requestHash,
        },
      });
      const record = toReportRecord(row, true);
      await transaction.classificationJob.create({
        data: { reportId: record.id, status: "queued" },
      });
      return record;
    });
  }

  async listOwned(
    reporterId: string,
    limit: number,
    cursor: ReportCursor | null,
  ): Promise<ReportRecord[]> {
    const cursorFilter = cursor
      ? {
          OR: [
            { submittedAt: { lt: cursor.submittedAt } },
            { submittedAt: cursor.submittedAt, id: { lt: cursor.id } },
          ],
        }
      : {};
    const database = await this.database();
    const rows = await database.report.findMany({
      where: { reporterId, ...cursorFilter },
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: limit,
      include: {
        classificationJob: { select: CLASSIFICATION_JOB_SELECT },
        reviews: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: REVIEW_SELECT,
        },
      },
    });
    return rows.map((row) => toReportRecord(row));
  }

  async findOwned(
    reporterId: string,
    reportId: string,
  ): Promise<ReportRecord | null> {
    const database = await this.database();
    const row = await database.report.findFirst({
      where: { id: reportId, reporterId },
      include: {
        classificationJob: { select: CLASSIFICATION_JOB_SELECT },
        reviews: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: REVIEW_SELECT,
        },
      },
    });
    return row ? toReportRecord(row) : null;
  }

  async findById(reportId: string): Promise<ReportRecord | null> {
    const database = await this.database();
    const row = await database.report.findUnique({
      where: { id: reportId },
      include: {
        classificationJob: { select: CLASSIFICATION_JOB_SELECT },
        reviews: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: REVIEW_SELECT,
        },
      },
    });
    return row ? toReportRecord(row) : null;
  }

  async listForReview(
    limit: number,
    cursor: ReportCursor | null,
    filter: ReviewQueueFilter,
  ): Promise<ReportRecord[]> {
    const database = await this.database();
    const cursorFilter = cursor
      ? {
          OR: [
            { submittedAt: { lt: cursor.submittedAt } },
            { submittedAt: cursor.submittedAt, id: { lt: cursor.id } },
          ],
        }
      : {};
    const statusFilter =
      filter === "unreviewed"
        ? { reviews: { none: {} } }
        : filter === "attention"
          ? {
              reviews: { none: {} },
              classificationJob: {
                is: { status: { in: ["needs_review", "failed"] } },
              },
            }
          : {};
    const rows = await database.report.findMany({
      where: { ...statusFilter, ...cursorFilter },
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: limit,
      include: {
        classificationJob: { select: CLASSIFICATION_JOB_SELECT },
        reviews: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: REVIEW_SELECT,
        },
      },
    });
    return rows.map((row) => toReportRecord(row));
  }

  async findReviewByIdempotencyKey(
    reviewerId: string,
    idempotencyKey: string,
  ): Promise<{ report: ReportRecord; requestHash: string } | null> {
    const database = await this.database();
    const review = await database.reportReview.findUnique({
      where: { reviewerId_idempotencyKey: { reviewerId, idempotencyKey } },
      select: { reportId: true, requestHash: true },
    });
    if (!review) return null;
    const row = review as { reportId: string; requestHash: string };
    const report = await this.findById(row.reportId);
    return report ? { report, requestHash: row.requestHash } : null;
  }

  async createReview(input: NewReviewRecord): Promise<ReportRecord> {
    const database = await this.database();
    await database.reportReview.create({ data: input });
    const report = await this.findById(input.reportId);
    if (!report) throw new Error("Reviewed report could not be reloaded.");
    return report;
  }
}

async function loadPrismaReportsClient(): Promise<PrismaReportsClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaReportsClient;
}
