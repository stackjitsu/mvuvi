import { describe, expect, it, vi } from "vitest";
import { ApplicationApiError } from "../../src/server/application/reports/errors";
import type { ClassificationJobStore } from "../../src/server/application/reports/classification-jobs";
import { ReportService } from "../../src/server/application/reports/service";
import {
  IDEMPOTENCY_KEY,
  MemoryPhotoStorage,
  MemoryReportRepository,
  REPORTER_A,
  REPORTER_B,
  makeRecord,
  validPhoto,
  validReportInput,
} from "./report-test-helpers";

function input(overrides: { description?: string; key?: string } = {}) {
  return {
    report: {
      ...validReportInput,
      ...(overrides.description === undefined
        ? {}
        : { description: overrides.description }),
    },
    photo: validPhoto,
    idempotencyKey: overrides.key ?? IDEMPOTENCY_KEY,
  };
}

function jobStore(
  overrides: Partial<ClassificationJobStore> = {},
): ClassificationJobStore {
  return {
    claimNext: async () => null,
    complete: async () => undefined,
    fail: async () => undefined,
    requeueFailed: async () => false,
    ...overrides,
  };
}

describe("report submission and ownership", () => {
  it("writes the private photo before persisting the report and queued job", async () => {
    const timeline: string[] = [];
    const repository = new MemoryReportRepository();
    const storage = new MemoryPhotoStorage();
    const write = storage.write.bind(storage);
    storage.write = async (photo) => {
      timeline.push("photo-write");
      return write(photo);
    };
    repository.createWithQueuedJob = async (recordInput) => {
      timeline.push("report-and-job-transaction");
      const record = makeRecord({
        ...recordInput,
        id: "c8642b9e-fce1-4a9d-a7d8-3291b35fb65c",
        classificationStatus: "queued",
      });
      repository.records.push(record);
      return record;
    };

    const service = new ReportService(repository, storage);
    const result = await service.submit(REPORTER_A, input());

    expect(timeline).toEqual(["photo-write", "report-and-job-transaction"]);
    expect(result.report.submission.status).toBe("submitted");
    expect(result.report.classification.status).toBe("queued");
    expect(result.report.photo.href).toBe(
      `/api/v1/reports/${result.report.id}/photo`,
    );
    expect(JSON.stringify(result.report)).not.toContain("photoStorageKey");
    expect(storage.files.size).toBe(1);
  });

  it("replays an identical key/content without writing another photo or job", async () => {
    const repository = new MemoryReportRepository();
    const storage = new MemoryPhotoStorage();
    const service = new ReportService(repository, storage);

    const first = await service.submit(REPORTER_A, input());
    const replay = await service.submit(REPORTER_A, input());

    expect(first.idempotentReplay).toBe(false);
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.report.id).toBe(first.report.id);
    expect(repository.records).toHaveLength(1);
    expect(storage.writes).toBe(1);
  });

  it("rejects reuse of a reporter key for different canonical content", async () => {
    const repository = new MemoryReportRepository();
    const storage = new MemoryPhotoStorage();
    const service = new ReportService(repository, storage);
    await service.submit(REPORTER_A, input());

    await expect(
      service.submit(REPORTER_A, input({ description: "different report" })),
    ).rejects.toMatchObject({ status: 409, code: "IDEMPOTENCY_CONFLICT" });
    expect(storage.writes).toBe(1);
    expect(repository.records).toHaveLength(1);
  });

  it("scopes an idempotency key to its reporter", async () => {
    const repository = new MemoryReportRepository();
    const storage = new MemoryPhotoStorage();
    const service = new ReportService(repository, storage);

    await service.submit(REPORTER_A, input());
    const otherReporter = await service.submit(REPORTER_B, input());

    expect(otherReporter.idempotentReplay).toBe(false);
    expect(repository.records).toHaveLength(2);
    expect(
      repository.records.map((record) => record.reporterId).sort(),
    ).toEqual([REPORTER_A, REPORTER_B]);
  });

  it("resolves concurrent same-key creates using the database uniqueness winner", async () => {
    const repository = new MemoryReportRepository();
    const storage = new MemoryPhotoStorage();
    const service = new ReportService(repository, storage);

    const results = await Promise.all([
      service.submit(REPORTER_A, input()),
      service.submit(REPORTER_A, input()),
    ]);

    expect(results.map((result) => result.idempotentReplay).sort()).toEqual([
      false,
      true,
    ]);
    expect(repository.records).toHaveLength(1);
    expect(storage.writes).toBe(2);
    expect(storage.deletes).toBe(1);
    expect(storage.files.size).toBe(1);
  });

  it("attempts photo cleanup when the report/job transaction fails", async () => {
    const repository = new MemoryReportRepository();
    repository.createFailure = new Error("transaction failed");
    const storage = new MemoryPhotoStorage();
    const cleanupFailure = vi.fn();
    const service = new ReportService(repository, storage, cleanupFailure);

    await expect(service.submit(REPORTER_A, input())).rejects.toThrow(
      "transaction failed",
    );
    expect(storage.writes).toBe(1);
    expect(storage.deletes).toBe(1);
    expect(storage.files.size).toBe(0);
    expect(cleanupFailure).not.toHaveBeenCalled();
  });

  it("does not leak ownership through detail, photo, or correction and scopes lists", async () => {
    const original = makeRecord({ reporterId: REPORTER_A });
    const repository = new MemoryReportRepository();
    repository.records.push(original);
    const originalSnapshot = structuredClone(original);
    const storage = new MemoryPhotoStorage();
    storage.files.set(original.photoStorageKey, {
      bytes: validPhoto.bytes,
      mediaType: validPhoto.mediaType,
    });
    const service = new ReportService(repository, storage);

    await expect(service.detail(REPORTER_B, original.id)).rejects.toMatchObject(
      {
        status: 404,
        code: "REPORT_NOT_FOUND",
      },
    );
    await expect(
      service.privatePhoto(REPORTER_B, original.id),
    ).rejects.toMatchObject({
      status: 404,
      code: "REPORT_NOT_FOUND",
    });
    await expect(
      service.correction(
        REPORTER_B,
        original.id,
        input({ key: "a86be946-ea89-4b0c-9db0-bd78b7c7f72b" }),
      ),
    ).rejects.toMatchObject({ status: 404, code: "REPORT_NOT_FOUND" });
    const page = await service.list(REPORTER_B, null, null);

    expect(page.records).toEqual([]);
    expect(storage.reads).toBe(0);
    expect(storage.writes).toBe(0);
    expect(original).toEqual(originalSnapshot);
  });

  it("creates a linked correction without mutating original evidence", async () => {
    const original = makeRecord({ reporterId: REPORTER_A });
    const originalSnapshot = structuredClone(original);
    const repository = new MemoryReportRepository();
    repository.records.push(original);
    const storage = new MemoryPhotoStorage();
    const service = new ReportService(repository, storage);

    const correction = await service.correction(
      REPORTER_A,
      original.id,
      input({ key: "a86be946-ea89-4b0c-9db0-bd78b7c7f72b" }),
    );

    expect(correction.report.correctionOf).toBe(original.id);
    expect(repository.records).toHaveLength(2);
    expect(repository.records[0]).toEqual(originalSnapshot);
    expect(repository.records[1]?.correctionOfId).toBe(original.id);
  });

  it("refuses to serve photo bytes that no longer match the private report reference", async () => {
    const report = makeRecord({ reporterId: REPORTER_A });
    const repository = new MemoryReportRepository();
    repository.records.push(report);
    const storage = new MemoryPhotoStorage();
    storage.files.set(report.photoStorageKey, {
      bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x02]),
      mediaType: "image/jpeg",
    });
    const service = new ReportService(repository, storage);

    await expect(service.privatePhoto(REPORTER_A, report.id)).rejects.toThrow(
      /integrity check/,
    );
  });

  it("accepts limit bounds and rejects malformed pagination inputs", async () => {
    const service = new ReportService(
      new MemoryReportRepository(),
      new MemoryPhotoStorage(),
    );
    await expect(service.list(REPORTER_A, "51", null)).rejects.toBeInstanceOf(
      ApplicationApiError,
    );
    await expect(service.list(REPORTER_A, "1.2", null)).rejects.toBeInstanceOf(
      ApplicationApiError,
    );
  });

  it("paginates newest-first without a total and resumes from an opaque cursor", async () => {
    const repository = new MemoryReportRepository();
    repository.records.push(
      makeRecord({
        reporterId: REPORTER_A,
        submittedAt: new Date("2026-10-17T10:00:00.000Z"),
      }),
      makeRecord({
        reporterId: REPORTER_A,
        submittedAt: new Date("2026-10-16T10:00:00.000Z"),
      }),
      makeRecord({
        reporterId: REPORTER_B,
        submittedAt: new Date("2026-10-18T10:00:00.000Z"),
      }),
    );
    const service = new ReportService(repository, new MemoryPhotoStorage());

    const firstPage = await service.list(REPORTER_A, "1", null);
    const secondPage = await service.list(
      REPORTER_A,
      "1",
      firstPage.nextCursor,
    );

    expect(firstPage.records).toHaveLength(1);
    expect(firstPage.records[0]?.submittedAt.toISOString()).toBe(
      "2026-10-17T10:00:00.000Z",
    );
    expect(firstPage.nextCursor).toEqual(expect.any(String));
    expect(secondPage.records).toHaveLength(1);
    expect(secondPage.records[0]?.submittedAt.toISOString()).toBe(
      "2026-10-16T10:00:00.000Z",
    );
    expect(secondPage.nextCursor).toBeNull();
  });

  it("requeues a failed classification and returns the queued report", async () => {
    const report = makeRecord({
      reporterId: REPORTER_A,
      classificationStatus: "failed",
      classificationAttempts: 3,
      classificationError: {
        code: "SERVICE_UNAVAILABLE",
        message: "down",
        retryable: true,
      },
    });
    const repository = new MemoryReportRepository();
    repository.records.push(report);
    const requeue = vi.fn(async (reportId: string) => {
      if (reportId !== report.id) return false;
      report.classificationStatus = "queued";
      report.classificationAttempts = 0;
      report.classificationError = null;
      return true;
    });
    const service = new ReportService(
      repository,
      new MemoryPhotoStorage(),
      undefined,
      jobStore({ requeueFailed: requeue }),
    );

    const result = await service.retryClassification(REPORTER_A, report.id);

    expect(requeue).toHaveBeenCalledWith(report.id);
    expect(result.classificationStatus).toBe("queued");
    expect(result.classificationAttempts).toBe(0);
    expect(result.classificationError).toBeNull();
  });

  it("rejects retry when the classification is not failed", async () => {
    const report = makeRecord({
      reporterId: REPORTER_A,
      classificationStatus: "result_ready",
    });
    const repository = new MemoryReportRepository();
    repository.records.push(report);
    const requeue = vi.fn(async () => false);
    const service = new ReportService(
      repository,
      new MemoryPhotoStorage(),
      undefined,
      jobStore({ requeueFailed: requeue }),
    );

    await expect(
      service.retryClassification(REPORTER_A, report.id),
    ).rejects.toMatchObject({
      status: 409,
      code: "CLASSIFICATION_RETRY_UNAVAILABLE",
    });
    expect(requeue).toHaveBeenCalledWith(report.id);
  });

  it("does not reveal another reporter's report through retry", async () => {
    const report = makeRecord({
      reporterId: REPORTER_A,
      classificationStatus: "failed",
    });
    const repository = new MemoryReportRepository();
    repository.records.push(report);
    const requeue = vi.fn(async () => true);
    const service = new ReportService(
      repository,
      new MemoryPhotoStorage(),
      undefined,
      jobStore({ requeueFailed: requeue }),
    );

    await expect(
      service.retryClassification(REPORTER_B, report.id),
    ).rejects.toMatchObject({ status: 404, code: "REPORT_NOT_FOUND" });
    expect(requeue).not.toHaveBeenCalled();
  });
});
