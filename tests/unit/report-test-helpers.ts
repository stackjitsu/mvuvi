import { createHash, randomUUID } from "node:crypto";
import type {
  PhotoStorage,
  StoredPhoto,
} from "../../src/server/application/reports/photo-storage";
import type {
  ReportRepository,
  ReviewQueueFilter,
  NewReviewRecord,
} from "../../src/server/application/reports/repository";
import type {
  NewReportInput,
  NormalizedReportInput,
  PhotoInput,
  ReportCursor,
  ReportRecord,
} from "../../src/server/application/reports/types";

export const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]);
export const REPORTER_A = "reporter-a";
export const REPORTER_B = "reporter-b";
export const IDEMPOTENCY_KEY = "a8c5f083-1d9d-4b9a-9d4d-58325f55ff71";

export const validReportInput: NormalizedReportInput = {
  observedAt: new Date("2026-10-17T10:20:30.000Z"),
  latitude: -6.1623,
  longitude: 39.1921,
  locationSource: "manual_entry",
  locationAccuracyMeters: null,
  description: "Plastic near the shore",
};

export const validPhoto: PhotoInput = {
  bytes: JPEG_BYTES,
  mediaType: "image/jpeg",
};

export function makeRecord(input: Partial<ReportRecord> = {}): ReportRecord {
  const now = new Date("2026-10-17T10:30:00.000Z");
  return {
    id: randomUUID(),
    reporterId: REPORTER_A,
    observedAt: validReportInput.observedAt,
    submittedAt: now,
    description: validReportInput.description,
    latitude: validReportInput.latitude,
    longitude: validReportInput.longitude,
    locationSource: "manual_entry",
    locationAccuracyMeters: null,
    correctionOfId: null,
    photoStorageKey: randomUUID(),
    photoMediaType: "image/jpeg",
    photoSha256: createHash("sha256").update(JPEG_BYTES).digest("hex"),
    idempotencyKey: IDEMPOTENCY_KEY,
    requestHash: "b".repeat(64),
    classificationStatus: "queued",
    classificationAttempts: 0,
    classificationSuggestion: null,
    classificationError: null,
    currentReview: null,
    ...input,
  };
}

export class MemoryReportRepository implements ReportRepository {
  readonly records: ReportRecord[] = [];
  readonly events: string[] = [];
  readonly reviewKeys = new Map<
    string,
    { reportId: string; requestHash: string }
  >();
  readonly reviewHistory = new Map<
    string,
    NonNullable<ReportRecord["currentReview"]>[]
  >();
  createFailure?: unknown;

  async findByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<ReportRecord | null> {
    return (
      this.records.find(
        (record) =>
          record.reporterId === reporterId &&
          record.idempotencyKey === idempotencyKey,
      ) ?? null
    );
  }

  async createWithQueuedJob(input: NewReportInput): Promise<ReportRecord> {
    this.events.push("database-transaction");
    if (this.createFailure) throw this.createFailure;
    if (
      this.records.some(
        (record) =>
          record.reporterId === input.reporterId &&
          record.idempotencyKey === input.idempotencyKey,
      )
    ) {
      throw { code: "P2002" };
    }
    const record = makeRecord({
      ...input,
      id: randomUUID(),
      submittedAt: new Date(),
      classificationStatus: "queued",
    });
    this.records.push(record);
    this.events.push("report-and-queued-job-committed");
    return record;
  }

  async listOwned(
    reporterId: string,
    limit: number,
    cursor: ReportCursor | null,
  ): Promise<ReportRecord[]> {
    this.events.push(`list:${reporterId}`);
    return this.records
      .filter((record) => record.reporterId === reporterId)
      .filter(
        (record) =>
          !cursor ||
          record.submittedAt < cursor.submittedAt ||
          (record.submittedAt.getTime() === cursor.submittedAt.getTime() &&
            record.id < cursor.id),
      )
      .sort(
        (left, right) =>
          right.submittedAt.getTime() - left.submittedAt.getTime() ||
          right.id.localeCompare(left.id),
      )
      .slice(0, limit);
  }

  async findOwned(
    reporterId: string,
    reportId: string,
  ): Promise<ReportRecord | null> {
    return (
      this.records.find(
        (record) => record.id === reportId && record.reporterId === reporterId,
      ) ?? null
    );
  }

  async findById(reportId: string): Promise<ReportRecord | null> {
    return this.records.find((record) => record.id === reportId) ?? null;
  }

  async listForReview(
    limit: number,
    cursor: ReportCursor | null,
    filter: ReviewQueueFilter,
  ): Promise<ReportRecord[]> {
    return this.records
      .filter((record) => {
        if (filter === "unreviewed" || filter === "attention") {
          if (record.currentReview) return false;
        }
        if (filter === "attention") {
          return (
            record.classificationStatus === "needs_review" ||
            record.classificationStatus === "failed"
          );
        }
        return true;
      })
      .filter(
        (record) =>
          !cursor ||
          record.submittedAt < cursor.submittedAt ||
          (record.submittedAt.getTime() === cursor.submittedAt.getTime() &&
            record.id < cursor.id),
      )
      .sort(
        (left, right) =>
          right.submittedAt.getTime() - left.submittedAt.getTime() ||
          right.id.localeCompare(left.id),
      )
      .slice(0, limit);
  }

  async findReviewByIdempotencyKey(
    reviewerId: string,
    idempotencyKey: string,
  ): Promise<{ report: ReportRecord; requestHash: string } | null> {
    const stored = this.reviewKeys.get(`${reviewerId}:${idempotencyKey}`);
    if (!stored) return null;
    const report = await this.findById(stored.reportId);
    return report ? { report, requestHash: stored.requestHash } : null;
  }

  async createReview(input: NewReviewRecord): Promise<ReportRecord> {
    const record = this.records.find((item) => item.id === input.reportId);
    if (!record) throw new Error("Report not found.");
    const review = {
      id: randomUUID(),
      reviewerId: input.reviewerId,
      decision: input.decision,
      humanClassification: input.humanClassification,
      reason: input.reason,
      createdAt: new Date(),
    };
    const history = this.reviewHistory.get(input.reportId) ?? [];
    history.push(review);
    this.reviewHistory.set(input.reportId, history);
    record.currentReview = review;
    this.reviewKeys.set(`${input.reviewerId}:${input.idempotencyKey}`, {
      reportId: input.reportId,
      requestHash: input.requestHash,
    });
    this.events.push("review-created");
    return record;
  }
}

export class MemoryPhotoStorage implements PhotoStorage {
  readonly files = new Map<string, StoredPhoto>();
  readonly events: string[] = [];
  writes = 0;
  reads = 0;
  deletes = 0;

  async write(photo: PhotoInput): Promise<string> {
    this.events.push("photo-write");
    const key = randomUUID();
    this.files.set(key, {
      bytes: new Uint8Array(photo.bytes),
      mediaType: photo.mediaType,
    });
    this.writes += 1;
    return key;
  }

  async read(storageKey: string): Promise<StoredPhoto | null> {
    this.reads += 1;
    return this.files.get(storageKey) ?? null;
  }

  async delete(storageKey: string): Promise<void> {
    this.deletes += 1;
    this.files.delete(storageKey);
    this.events.push("photo-delete");
  }
}
