import { ApplicationApiError, validationError } from "../reports/errors";
import type { PhotoStorage, StoredPhoto } from "../reports/photo-storage";
import type { ReportLocationSource } from "../reports/types";
import type { FieldInputRepository } from "./repository";
import type {
  CatchCursor,
  CatchRecordRecord,
  FieldCursor,
  FieldObservationRecord,
  NormalizedCatchInput,
  NormalizedObservationInput,
} from "./types";
import {
  catchRequestHash,
  observationRequestHash,
  photoDigest,
} from "./validation";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export type ObservationSubmission = {
  observation: NormalizedObservationInput;
  photo: {
    bytes: Uint8Array;
    mediaType: "image/jpeg" | "image/png" | "image/webp";
  } | null;
  idempotencyKey: string;
};

export type CatchSubmission = {
  catchRecord: NormalizedCatchInput;
  idempotencyKey: string;
};

export type ObservationSubmissionResult = {
  observation: FieldObservationRecord;
  idempotentReplay: boolean;
};

export type CatchSubmissionResult = {
  catchRecord: CatchRecordRecord;
  idempotentReplay: boolean;
};

export type ObservationListPage = {
  records: FieldObservationRecord[];
  nextCursor: string | null;
};

export type CatchListPage = {
  records: CatchRecordRecord[];
  nextCursor: string | null;
};

export class FieldInputService {
  constructor(
    private readonly repository: FieldInputRepository,
    private readonly photoStorage: PhotoStorage,
    private readonly onCleanupFailure: () => void = () => undefined,
  ) {}

  async submitObservation(
    reporterId: string,
    input: ObservationSubmission,
  ): Promise<ObservationSubmissionResult> {
    const requestHash = observationRequestHash(input.observation, input.photo);
    const existing = await this.repository.findObservationByIdempotencyKey(
      reporterId,
      input.idempotencyKey,
    );
    if (existing) return this.resolveObservationReplay(existing, requestHash);

    const photoStorageKey = input.photo
      ? await this.photoStorage.write(input.photo)
      : null;
    let record: FieldObservationRecord;
    try {
      record = await this.repository.createObservation({
        reporterId,
        idempotencyKey: input.idempotencyKey,
        requestHash,
        ...input.observation,
        photoStorageKey,
        photoMediaType: input.photo?.mediaType ?? null,
        photoSha256: input.photo ? photoDigest(input.photo.bytes) : null,
      });
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        let winner: FieldObservationRecord | null = null;
        try {
          winner = await this.repository.findObservationByIdempotencyKey(
            reporterId,
            input.idempotencyKey,
          );
        } catch {
          await this.cleanupPhoto(photoStorageKey);
          throw error;
        }
        await this.cleanupPhoto(photoStorageKey);
        if (winner) return this.resolveObservationReplay(winner, requestHash);
      } else {
        await this.cleanupPhoto(photoStorageKey);
      }
      throw error;
    }
    return { observation: record, idempotentReplay: false };
  }

  async listObservations(
    reporterId: string,
    limitValue: string | null,
    cursorValue: string | null,
  ): Promise<ObservationListPage> {
    const limit = parseLimit(limitValue);
    const cursor = decodeFieldCursor(cursorValue);
    const rows = await this.repository.listObservations(
      reporterId,
      limit + 1,
      cursor,
    );
    const hasMore = rows.length > limit;
    const currentRows = hasMore ? rows.slice(0, limit) : rows;
    const last = currentRows.at(-1);
    return {
      records: currentRows,
      nextCursor: hasMore && last ? encodeFieldCursor(last) : null,
    };
  }

  async observationPhoto(
    reporterId: string,
    observationId: string,
  ): Promise<StoredPhoto> {
    const observation = await this.repository.findObservationOwned(
      reporterId,
      observationId,
    );
    if (!observation) {
      throw new ApplicationApiError(
        404,
        "OBSERVATION_NOT_FOUND",
        "Observation not found.",
      );
    }
    if (
      !observation.photoStorageKey ||
      !observation.photoMediaType ||
      !observation.photoSha256
    ) {
      throw new ApplicationApiError(
        404,
        "PHOTO_NOT_FOUND",
        "Observation photo not found.",
      );
    }
    const photo = await this.photoStorage.read(observation.photoStorageKey);
    if (
      !photo ||
      photo.mediaType !== observation.photoMediaType ||
      photoDigest(photo.bytes) !== observation.photoSha256
    ) {
      throw new Error("Private observation photo failed its integrity check.");
    }
    return photo;
  }

  async submitCatch(
    reporterId: string,
    input: CatchSubmission,
  ): Promise<CatchSubmissionResult> {
    const requestHash = catchRequestHash(input.catchRecord);
    const existing = await this.repository.findCatchByIdempotencyKey(
      reporterId,
      input.idempotencyKey,
    );
    if (existing) return this.resolveCatchReplay(existing, requestHash);

    try {
      const record = await this.repository.createCatch({
        reporterId,
        idempotencyKey: input.idempotencyKey,
        requestHash,
        ...input.catchRecord,
      });
      return { catchRecord: record, idempotentReplay: false };
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        const winner = await this.repository.findCatchByIdempotencyKey(
          reporterId,
          input.idempotencyKey,
        );
        if (winner) return this.resolveCatchReplay(winner, requestHash);
      }
      throw error;
    }
  }

  async listCatches(
    reporterId: string,
    limitValue: string | null,
    cursorValue: string | null,
  ): Promise<CatchListPage> {
    const limit = parseLimit(limitValue);
    const cursor = decodeCatchCursor(cursorValue);
    const rows = await this.repository.listCatches(
      reporterId,
      limit + 1,
      cursor,
    );
    const hasMore = rows.length > limit;
    const currentRows = hasMore ? rows.slice(0, limit) : rows;
    const last = currentRows.at(-1);
    return {
      records: currentRows,
      nextCursor: hasMore && last ? encodeCatchCursor(last) : null,
    };
  }

  private resolveObservationReplay(
    existing: FieldObservationRecord,
    requestHash: string,
  ): ObservationSubmissionResult {
    if (existing.requestHash !== requestHash) {
      throw new ApplicationApiError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This idempotency key was already used for different observation content.",
      );
    }
    return { observation: existing, idempotentReplay: true };
  }

  private resolveCatchReplay(
    existing: CatchRecordRecord,
    requestHash: string,
  ): CatchSubmissionResult {
    if (existing.requestHash !== requestHash) {
      throw new ApplicationApiError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This idempotency key was already used for different catch content.",
      );
    }
    return { catchRecord: existing, idempotentReplay: true };
  }

  private async cleanupPhoto(storageKey: string | null): Promise<void> {
    if (!storageKey) return;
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

function encodeFieldCursor(record: FieldObservationRecord): string {
  return Buffer.from(
    JSON.stringify({
      submittedAt: record.submittedAt.toISOString(),
      id: record.id,
    }),
  ).toString("base64url");
}

function decodeFieldCursor(value: string | null): FieldCursor | null {
  return decodeTimestampCursor(value, "Field cursor", "submittedAt");
}

function encodeCatchCursor(record: CatchRecordRecord): string {
  return Buffer.from(
    JSON.stringify({
      occurredAt: record.occurredAt.toISOString(),
      id: record.id,
    }),
  ).toString("base64url");
}

function decodeCatchCursor(value: string | null): CatchCursor | null {
  const decoded = decodeTimestampCursor(value, "Catch cursor", "occurredAt");
  return decoded ? { occurredAt: decoded.submittedAt, id: decoded.id } : null;
}

function decodeTimestampCursor(
  value: string | null,
  label: string,
  timestampField: "submittedAt" | "occurredAt",
): FieldCursor | null {
  if (value === null) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw validationError({ cursor: [`${label} is invalid.`] });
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
      Array.isArray(parsed)
    ) {
      throw new Error("Invalid cursor fields.");
    }
    const fields = parsed as Record<string, unknown>;
    if (
      Object.keys(fields).length !== 2 ||
      typeof fields[timestampField] !== "string" ||
      typeof fields.id !== "string"
    ) {
      throw new Error("Invalid cursor fields.");
    }
    const submittedAt = new Date(fields[timestampField]);
    if (
      !Number.isFinite(submittedAt.getTime()) ||
      submittedAt.toISOString() !== fields[timestampField]
    ) {
      throw new Error("Invalid cursor timestamp.");
    }
    return { submittedAt, id: fields.id };
  } catch {
    throw validationError({ cursor: [`${label} is invalid.`] });
  }
}

export type { ReportLocationSource };
