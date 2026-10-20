import type { NewReportInput, ReportCursor, ReportRecord } from "./types";
import {
  isClassificationFailureCode,
  retryAllowed,
} from "../classification/policy";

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
  correctionOfId: string | null;
  photoStorageKey: string;
  photoMediaType: ReportRecord["photoMediaType"];
  photoSha256: string;
  idempotencyKey: string;
  requestHash: string;
  classificationJob?: {
    status: ReportRecord["classificationStatus"];
    attempts?: number;
    manualRetryCount?: number;
    lastFailureRetryable?: boolean;
    suggestion?: unknown;
    failureCode?: string | null;
  } | null;
};

function toSuggestion(
  value: unknown,
): ReportRecord["classificationSuggestion"] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const suggestion = value as Record<string, unknown>;
  const model = suggestion.model;
  if (
    typeof suggestion.contractVersion !== "string" ||
    typeof suggestion.requestId !== "string" ||
    typeof suggestion.responseAt !== "string" ||
    !Array.isArray(suggestion.predictions) ||
    typeof model !== "object" ||
    model === null ||
    Array.isArray(model) ||
    !("name" in model) ||
    !("version" in model) ||
    typeof model.name !== "string" ||
    typeof model.version !== "string"
  ) {
    return null;
  }
  const predictions = [];
  for (const prediction of suggestion.predictions) {
    if (
      typeof prediction !== "object" ||
      prediction === null ||
      Array.isArray(prediction) ||
      !("label" in prediction) ||
      !("score" in prediction) ||
      !("scoreSemantics" in prediction) ||
      typeof prediction.label !== "string" ||
      typeof prediction.score !== "number" ||
      !Number.isFinite(prediction.score) ||
      typeof prediction.scoreSemantics !== "string"
    ) {
      return null;
    }
    predictions.push({
      label: prediction.label,
      score: prediction.score,
      scoreSemantics: prediction.scoreSemantics,
    });
  }
  return {
    contractVersion: suggestion.contractVersion,
    requestId: suggestion.requestId,
    predictions,
    model: { name: model.name, version: model.version },
    responseAt: suggestion.responseAt,
  };
}

function toReportRecord(value: unknown, queuedIfMissing = false): ReportRecord {
  const row = value as DatabaseReport;
  const classificationStatus =
    row.classificationJob?.status ?? (queuedIfMissing ? "queued" : null);
  if (!classificationStatus) {
    throw new Error("Persisted report is missing its classification job.");
  }
  const classificationJob = row.classificationJob;
  const attemptCount = classificationJob?.attempts ?? 0;
  const manualRetryCount = classificationJob?.manualRetryCount ?? 0;
  const lastFailureRetryable = classificationJob?.lastFailureRetryable ?? false;

  return {
    id: row.id,
    reporterId: row.reporterId,
    observedAt: new Date(row.observedAt),
    submittedAt: new Date(row.submittedAt),
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    correctionOfId: row.correctionOfId,
    photoStorageKey: row.photoStorageKey,
    photoMediaType: row.photoMediaType,
    photoSha256: row.photoSha256,
    idempotencyKey: row.idempotencyKey,
    requestHash: row.requestHash,
    classificationStatus,
    classificationAttemptCount: attemptCount,
    classificationSuggestion: toSuggestion(classificationJob?.suggestion),
    classificationFailureCode: isClassificationFailureCode(
      classificationJob?.failureCode,
    )
      ? classificationJob.failureCode
      : null,
    classificationRetryAllowed: retryAllowed({
      status: classificationStatus,
      lastFailureRetryable,
      manualRetryCount,
    }),
  };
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
      include: { classificationJob: true },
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
      include: { classificationJob: true },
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
      include: { classificationJob: true },
    });
    return row ? toReportRecord(row) : null;
  }

  async findById(reportId: string): Promise<ReportRecord | null> {
    const database = await this.database();
    const row = await database.report.findUnique({
      where: { id: reportId },
      include: { classificationJob: true },
    });
    return row ? toReportRecord(row) : null;
  }
}

async function loadPrismaReportsClient(): Promise<PrismaReportsClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaReportsClient;
}
