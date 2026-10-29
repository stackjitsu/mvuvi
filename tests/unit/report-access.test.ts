import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { PrismaReportRepository } from "../../src/server/application/reports/repository";
import { toReportRepresentation } from "../../src/server/application/reports/types";
import { validReportInput } from "./report-test-helpers";
import { toReportViewerIdentity } from "../../src/server/application/reports/access";
import { createReportApi } from "../../src/server/application/reports/http";
import { ReportService } from "../../src/server/application/reports/service";
import {
  JPEG_BYTES,
  MemoryPhotoStorage,
  MemoryReportRepository,
  makeRecord,
  validPhoto,
} from "./report-test-helpers";

describe("core report review-schema independence", () => {
  it("executes list/detail/create/correction/retry/photo without a review delegate or join", async () => {
    const record = makeRecord({
      reporterId: "owner",
      classificationStatus: "failed",
    });
    const row = {
      ...record,
      classificationJob: {
        status: "failed",
        attempts: 1,
        result: null,
        lastErrorCode: null,
        lastErrorMessage: null,
        lastErrorRetryable: null,
      },
    };
    const findUnique = vi.fn(async (): Promise<typeof row | null> => row);
    const findFirst = vi.fn(async () => row);
    const findMany = vi.fn(async () => [row]);
    const create = vi.fn(async () => row);
    const jobCreate = vi.fn(async () => ({}));
    const tx = {
      report: { findUnique, findFirst, findMany, create },
      classificationJob: { findUnique, findFirst, findMany, create: jobCreate },
    };
    // No legacy/canonical review delegate exists. Assert arguments too: a Prisma
    // include would otherwise silently pass through a permissive delegate mock.
    const repository = new PrismaReportRepository(async () => ({
      ...tx,
      $transaction: async (action) => action(tx),
    }));
    const photos = new MemoryPhotoStorage();
    photos.files.set(record.photoStorageKey, validPhoto);
    const requeueFailed = vi.fn(async () => true);
    const jobs = { requeueFailed } as unknown as ConstructorParameters<
      typeof ReportService
    >[3];
    const service = new ReportService(repository, photos, undefined, jobs);
    expect((await service.list("owner", null, null)).records).toHaveLength(1);
    expect(
      toReportRepresentation(await service.detail("owner", record.id)),
    ).not.toHaveProperty("review");
    expect(await service.privatePhoto("owner", record.id)).toEqual(validPhoto);
    expect(await service.retryClassification("owner", record.id)).toMatchObject(
      { id: record.id },
    );
    // Missing replay row forces report + classification-job writes.
    findUnique.mockResolvedValueOnce(null);
    expect(
      (
        await service.submit("owner", {
          report: validReportInput,
          photo: validPhoto,
          idempotencyKey: randomUUID(),
        })
      ).report,
    ).not.toHaveProperty("review");
    findUnique.mockResolvedValueOnce(null);
    expect(
      (
        await service.correction("owner", record.id, {
          report: validReportInput,
          photo: validPhoto,
          idempotencyKey: randomUUID(),
        })
      ).report,
    ).not.toHaveProperty("review");
    expect(create).toHaveBeenCalledTimes(2);
    expect(jobCreate).toHaveBeenCalledTimes(2);
    for (const mock of [findUnique, findFirst, findMany, create, jobCreate]) {
      expect(JSON.stringify(mock.mock.calls)).not.toMatch(
        /reviews|reportReview|review_event|report_review|currentReview/,
      );
    }
    for (const file of ["repository", "service", "classification-jobs"]) {
      expect(
        readFileSync(`src/server/application/reports/${file}.ts`, "utf8"),
      ).not.toMatch(
        /review_event|report_review|currentReview|reportReview|reviews\s*:/,
      );
    }
  });
});

describe("legacy private report and photo reviewer access", () => {
  it("denies unverified reviewers before report or storage access; preserves verified reviewer and owner access", async () => {
    const reports = new MemoryReportRepository();
    const photos = new MemoryPhotoStorage();
    const report = makeRecord({ reporterId: "owner" });
    reports.records.push(report);
    photos.files.set(report.photoStorageKey, {
      bytes: validPhoto.bytes,
      mediaType: validPhoto.mediaType,
    });
    const service = new ReportService(reports, photos);
    const reportProbe = vi.spyOn(reports, "findById");
    const photoProbe = vi.spyOn(photos, "read");
    const api = createReportApi({
      identity: async () => {
        throw new Error("not used");
      },
      viewerIdentity: async (headers) => {
        const user = {
          id: headers.get("x-user") ?? "staff",
          email: "synthetic@example.test",
          role: headers.get("x-role") ?? "reviewer",
          emailVerified: headers.get("x-verified") === "true",
        };
        return toReportViewerIdentity(user);
      },
      service,
    });
    const request = (role: string, verified: boolean, id = "staff") =>
      new Request("https://mvuvi.test/api/v1/reports/id", {
        headers: {
          "x-user": id,
          "x-role": role,
          "x-verified": String(verified),
        },
      });

    for (const action of [api.detail, api.photo]) {
      const denied = await action(request("reviewer", false), report.id);
      expect(denied.status).toBe(403);
      expect((await denied.json()).error.code).toBe("REPORT_ACCESS_REQUIRED");
    }
    expect(reportProbe).not.toHaveBeenCalled();
    expect(photoProbe).not.toHaveBeenCalled();

    expect(
      (await api.detail(request("reviewer", true), report.id)).status,
    ).toBe(200);
    const reviewerPhoto = await api.photo(request("reviewer", true), report.id);
    expect(reviewerPhoto.status).toBe(200);
    expect(new Uint8Array(await reviewerPhoto.arrayBuffer())).toEqual(
      JPEG_BYTES,
    );
    expect(
      (await api.detail(request("reporter", false, "owner"), report.id)).status,
    ).toBe(200);
    expect(
      (await api.photo(request("reporter", false, "owner"), report.id)).status,
    ).toBe(200);
    expect(
      (await api.detail(request("reporter", true, "other"), report.id)).status,
    ).toBe(404);
    expect(
      (await api.photo(request("reporter", true, "other"), report.id)).status,
    ).toBe(404);
  });
});
