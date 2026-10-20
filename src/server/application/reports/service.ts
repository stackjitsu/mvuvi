import { ApplicationApiError, reportNotFound, validationError } from "./errors";
import type { PhotoStorage, StoredPhoto } from "./photo-storage";
import type { ReportRepository } from "./repository";
import type { ClassificationJobRepository } from "../classification/repository";
import type {
  NormalizedReportInput,
  PhotoInput,
  ReportCursor,
  ReportListPage,
  ReportRecord,
} from "./types";
import { toReportRepresentation } from "./types";
import { canonicalRequestHash, isUuid, photoSha256 } from "./validation";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export type ReportSubmissionInput = {
  report: NormalizedReportInput;
  photo: PhotoInput;
  idempotencyKey: string;
};

export type ReportSubmissionResult = {
  report: ReturnType<typeof toReportRepresentation>;
  idempotentReplay: boolean;
};

export class ReportService {
  constructor(
    private readonly repository: ReportRepository,
    private readonly photoStorage: PhotoStorage,
    private readonly onCleanupFailure: () => void = () => undefined,
    private readonly classificationRepository?: Pick<
      ClassificationJobRepository,
      "requestManualRetry"
    >,
  ) {}

  async submit(
    reporterId: string,
    input: ReportSubmissionInput,
    correctionOfId: string | null = null,
  ): Promise<ReportSubmissionResult> {
    const requestHash = canonicalRequestHash(
      input.report,
      input.photo,
      correctionOfId,
    );
    const existing = await this.repository.findByIdempotencyKey(
      reporterId,
      input.idempotencyKey,
    );
    if (existing) return this.resolveReplay(existing, requestHash);

    const photoStorageKey = await this.photoStorage.write(input.photo);
    let record: ReportRecord;
    try {
      record = await this.repository.createWithQueuedJob({
        reporterId,
        idempotencyKey: input.idempotencyKey,
        requestHash,
        observedAt: input.report.observedAt,
        latitude: input.report.latitude,
        longitude: input.report.longitude,
        description: input.report.description,
        correctionOfId,
        photoStorageKey,
        photoMediaType: input.photo.mediaType,
        photoSha256: photoSha256(input.photo.bytes),
      });
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        let winner: ReportRecord | null;
        try {
          winner = await this.repository.findByIdempotencyKey(
            reporterId,
            input.idempotencyKey,
          );
        } catch {
          await this.cleanupPhoto(photoStorageKey);
          throw error;
        }
        await this.cleanupPhoto(photoStorageKey);
        if (winner) return this.resolveReplay(winner, requestHash);
      } else {
        await this.cleanupPhoto(photoStorageKey);
      }
      throw error;
    }
    return {
      report: toReportRepresentation(record),
      idempotentReplay: false,
    };
  }

  async list(
    reporterId: string,
    limitValue: string | null,
    cursorValue: string | null,
  ): Promise<ReportListPage> {
    const limit = parseLimit(limitValue);
    const cursor = decodeCursor(cursorValue);
    const rows = await this.repository.listOwned(reporterId, limit + 1, cursor);
    const hasMore = rows.length > limit;
    const currentRows = hasMore ? rows.slice(0, limit) : rows;
    const last = currentRows.at(-1);
    return {
      records: currentRows.map((record) => record),
      nextCursor: hasMore && last ? encodeCursor(last) : null,
    };
  }

  async detail(reporterId: string, reportId: string): Promise<ReportRecord> {
    const report = await this.repository.findOwned(reporterId, reportId);
    if (!report) throw reportNotFound();
    return report;
  }

  async reviewerDetail(reportId: string): Promise<ReportRecord> {
    const report = await this.repository.findById(reportId);
    if (!report) throw reportNotFound();
    return report;
  }

  async correction(
    reporterId: string,
    reportId: string,
    input: ReportSubmissionInput,
  ): Promise<ReportSubmissionResult> {
    const original = await this.repository.findOwned(reporterId, reportId);
    if (!original) throw reportNotFound();
    return this.submit(reporterId, input, original.id);
  }

  async retryClassification(
    reporterId: string,
    reportId: string,
  ): Promise<ReturnType<typeof toReportRepresentation>> {
    const owned = await this.repository.findOwned(reporterId, reportId);
    if (!owned) throw reportNotFound();
    if (!this.classificationRepository) {
      throw new Error("Classification retry repository is not configured.");
    }

    const accepted = await this.classificationRepository.requestManualRetry(
      reportId,
      new Date(),
    );
    if (!accepted) {
      throw new ApplicationApiError(
        409,
        "CLASSIFICATION_RETRY_NOT_ALLOWED",
        "Classification cannot be retried in its current state.",
      );
    }
    const current = await this.repository.findOwned(reporterId, reportId);
    if (!current) throw reportNotFound();
    return toReportRepresentation(current);
  }

  async privatePhoto(
    reporterId: string,
    reportId: string,
  ): Promise<StoredPhoto> {
    const report = await this.repository.findOwned(reporterId, reportId);
    if (!report) throw reportNotFound();
    return this.readPrivatePhoto(report);
  }

  async reviewerPrivatePhoto(reportId: string): Promise<StoredPhoto> {
    const report = await this.repository.findById(reportId);
    if (!report) throw reportNotFound();
    return this.readPrivatePhoto(report);
  }

  private async readPrivatePhoto(report: ReportRecord): Promise<StoredPhoto> {
    const photo = await this.photoStorage.read(report.photoStorageKey);
    if (
      !photo ||
      photo.mediaType !== report.photoMediaType ||
      photoSha256(photo.bytes) !== report.photoSha256
    ) {
      throw new Error(
        "Private report photo failed its stored integrity check.",
      );
    }
    return photo;
  }

  private resolveReplay(
    existing: ReportRecord,
    requestHash: string,
  ): ReportSubmissionResult {
    if (existing.requestHash !== requestHash) {
      throw new ApplicationApiError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This idempotency key was already used for different report content.",
      );
    }
    return {
      report: toReportRepresentation(existing),
      idempotentReplay: true,
    };
  }

  private async cleanupPhoto(storageKey: string): Promise<void> {
    try {
      await this.photoStorage.delete(storageKey);
    } catch {
      try {
        this.onCleanupFailure();
      } catch {
        // Preserve the database error while still attempting orphan cleanup.
      }
    }
  }
}

function isUniqueConstraintViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function parseLimit(value: string | null): number {
  if (value === null) return DEFAULT_LIMIT;
  if (!/^[1-9]\d*$/.test(value)) {
    throw validationError({
      limit: ["Limit must be an integer from 1 to 50."],
    });
  }
  const limit = Number(value);
  if (!Number.isSafeInteger(limit) || limit > MAX_LIMIT) {
    throw validationError({
      limit: ["Limit must be an integer from 1 to 50."],
    });
  }
  return limit;
}

function encodeCursor(record: ReportRecord): string {
  return Buffer.from(
    JSON.stringify({
      submittedAt: record.submittedAt.toISOString(),
      id: record.id,
    }),
  ).toString("base64url");
}

function decodeCursor(value: string | null): ReportCursor | null {
  if (value === null) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw validationError({ cursor: ["Cursor is invalid."] });
  }
  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    if (Buffer.from(decoded, "utf8").toString("base64url") !== value) {
      throw new Error("Invalid base64url cursor.");
    }
    const parsed: unknown = JSON.parse(decoded);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed) ||
      Object.keys(parsed).length !== 2 ||
      !("submittedAt" in parsed) ||
      !("id" in parsed) ||
      typeof parsed.submittedAt !== "string" ||
      typeof parsed.id !== "string" ||
      !isUuid(parsed.id)
    ) {
      throw new Error("Invalid cursor fields.");
    }
    const submittedAt = new Date(parsed.submittedAt);
    if (
      !Number.isFinite(submittedAt.getTime()) ||
      submittedAt.toISOString() !== parsed.submittedAt
    ) {
      throw new Error("Invalid cursor timestamp.");
    }
    return { submittedAt, id: parsed.id };
  } catch {
    throw validationError({ cursor: ["Cursor is invalid."] });
  }
}
