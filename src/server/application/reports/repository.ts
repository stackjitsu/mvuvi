import type { NewReportInput, ReportCursor, ReportRecord } from "./types";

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
  classificationJob?: { status: ReportRecord["classificationStatus"] } | null;
};

function toReportRecord(value: unknown, queuedIfMissing = false): ReportRecord {
  const row = value as DatabaseReport;
  const classificationStatus =
    row.classificationJob?.status ?? (queuedIfMissing ? "queued" : null);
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
    correctionOfId: row.correctionOfId,
    photoStorageKey: row.photoStorageKey,
    photoMediaType: row.photoMediaType,
    photoSha256: row.photoSha256,
    idempotencyKey: row.idempotencyKey,
    requestHash: row.requestHash,
    classificationStatus,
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
      include: { classificationJob: { select: { status: true } } },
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
      include: { classificationJob: { select: { status: true } } },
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
      include: { classificationJob: { select: { status: true } } },
    });
    return row ? toReportRecord(row) : null;
  }

  async findById(reportId: string): Promise<ReportRecord | null> {
    const database = await this.database();
    const row = await database.report.findUnique({
      where: { id: reportId },
      include: { classificationJob: { select: { status: true } } },
    });
    return row ? toReportRecord(row) : null;
  }
}

async function loadPrismaReportsClient(): Promise<PrismaReportsClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaReportsClient;
}
