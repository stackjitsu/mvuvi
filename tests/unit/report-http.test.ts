import { describe, expect, it } from "vitest";
import { ReporterAuthorizationError } from "../../src/server/auth/reporter-identity";
import { createReportApi } from "../../src/server/application/reports/http";
import { ReportService } from "../../src/server/application/reports/service";
import { MAX_MULTIPART_BYTES } from "../../src/server/application/reports/validation";
import { MemoryClassificationJobRepository } from "./classification-test-helpers";
import {
  IDEMPOTENCY_KEY,
  JPEG_BYTES,
  MemoryPhotoStorage,
  MemoryReportRepository,
  REPORTER_A,
  REPORTER_B,
  makeRecord,
  validPhoto,
} from "./report-test-helpers";

const reportPayload = {
  observedAt: "2026-10-17T10:20:30Z",
  location: { latitude: -6.1623, longitude: 39.1921, confirmed: true },
};

function createRequest(options?: {
  reporterId?: string;
  key?: string;
}): Request {
  const form = new FormData();
  form.set("report", JSON.stringify(reportPayload));
  form.set(
    "photo",
    new File([JPEG_BYTES], "shore.jpg", { type: "image/jpeg" }),
  );
  return new Request("https://mvuvi.test/api/v1/reports", {
    method: "POST",
    headers: {
      ...(options?.reporterId ? { "x-reporter": options.reporterId } : {}),
      ...(options?.key ? { "Idempotency-Key": options.key } : {}),
    },
    body: form,
  });
}

function makeApi() {
  const repository = new MemoryReportRepository();
  const storage = new MemoryPhotoStorage();
  const classificationRepository = new MemoryClassificationJobRepository(
    repository.records,
  );
  const service = new ReportService(
    repository,
    storage,
    undefined,
    classificationRepository,
  );
  const api = createReportApi({
    identity: async (headers) => {
      const reporterId = headers.get("x-reporter");
      if (!reporterId) {
        throw new ReporterAuthorizationError(
          401,
          "Authentication is required.",
        );
      }
      if (reporterId === "reviewer") {
        throw new ReporterAuthorizationError(
          403,
          "Reporter access is required.",
        );
      }
      return {
        userId: reporterId,
        email: `${reporterId}@example.test`,
        role: "reporter",
      };
    },
    viewerIdentity: async (headers) => {
      const reporterId = headers.get("x-reporter");
      if (!reporterId) {
        throw new ReporterAuthorizationError(
          401,
          "Authentication is required.",
        );
      }
      if (reporterId === "reviewer") {
        return { userId: reporterId, role: "reviewer" };
      }
      return { userId: reporterId, role: "reporter" };
    },
    service,
  });
  return { api, repository, storage, service, classificationRepository };
}

describe("report HTTP contract", () => {
  it("returns stable authentication and validation error envelopes", async () => {
    const { api } = makeApi();
    const anonymous = await api.list(
      new Request("https://mvuvi.test/api/v1/reports"),
    );
    const nonReporter = await api.list(
      new Request("https://mvuvi.test/api/v1/reports", {
        headers: { "x-reporter": "reviewer" },
      }),
    );
    const invalid = await api.create(createRequest({ reporterId: REPORTER_A }));

    expect(anonymous.status).toBe(401);
    expect(await anonymous.json()).toEqual({
      error: {
        code: "AUTHENTICATION_REQUIRED",
        message: "Authentication is required.",
      },
    });
    expect(nonReporter.status).toBe(403);
    expect((await nonReporter.json()).error.code).toBe("REPORTER_REQUIRED");
    expect(invalid.status).toBe(422);
    expect((await invalid.json()).error.fieldErrors).toHaveProperty(
      "Idempotency-Key",
    );
  });

  it("serializes an early oversized-body rejection as the documented 413 envelope", async () => {
    const { api } = makeApi();
    const response = await api.create(
      new Request("https://mvuvi.test/api/v1/reports", {
        method: "POST",
        headers: {
          "x-reporter": REPORTER_A,
          "Idempotency-Key": IDEMPOTENCY_KEY,
          "content-type": "multipart/form-data; boundary=test-boundary",
          "content-length": String(MAX_MULTIPART_BYTES + 1),
        },
      }),
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      error: {
        code: "PHOTO_TOO_LARGE",
        message: "Photo must be 10 MiB or smaller.",
        fieldErrors: { photo: ["Photo must be 10 MiB or smaller."] },
      },
    });
  });

  it("returns 201 for new submissions and 200 with replay header for retries", async () => {
    const { api, repository } = makeApi();
    const first = await api.create(
      createRequest({ reporterId: REPORTER_A, key: IDEMPOTENCY_KEY }),
    );
    const firstBody = await first.json();
    const replay = await api.create(
      createRequest({ reporterId: REPORTER_A, key: IDEMPOTENCY_KEY }),
    );

    expect(first.status).toBe(201);
    expect(first.headers.get("Location")).toBe(
      `/api/v1/reports/${firstBody.id}`,
    );
    expect(firstBody.classification).toEqual({
      status: "queued",
      attemptCount: 0,
      retry: { allowed: false },
    });
    expect(firstBody.submission).toEqual({ status: "submitted" });
    expect(replay.status).toBe(200);
    expect(replay.headers.get("Idempotent-Replay")).toBe("true");
    expect(repository.records).toHaveLength(1);
  });

  it("gives identical 404s for missing and non-owned reports", async () => {
    const { api, repository } = makeApi();
    const owned = makeRecord({ reporterId: REPORTER_A });
    repository.records.push(owned);
    const other = await api.detail(
      new Request("https://mvuvi.test/api/v1/reports/id", {
        headers: { "x-reporter": REPORTER_B },
      }),
      owned.id,
    );
    const missing = await api.detail(
      new Request("https://mvuvi.test/api/v1/reports/id", {
        headers: { "x-reporter": REPORTER_B },
      }),
      "65b546ba-1332-49df-8d85-4e3cfdc1a2e2",
    );

    expect(other.status).toBe(404);
    expect(await other.json()).toEqual(await missing.json());
  });

  it("lists only the authenticated reporter's reports", async () => {
    const { api, repository } = makeApi();
    repository.records.push(
      makeRecord({ reporterId: REPORTER_A }),
      makeRecord({ reporterId: REPORTER_B }),
    );
    const response = await api.list(
      new Request("https://mvuvi.test/api/v1/reports", {
        headers: { "x-reporter": REPORTER_A },
      }),
    );
    const body = await response.json();

    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(repository.records[0]?.id);
    expect(repository.events).toContain(`list:${REPORTER_A}`);
  });

  it("keeps photo access private and prevents another reporter's correction", async () => {
    const { api, repository, storage } = makeApi();
    const owned = makeRecord({ reporterId: REPORTER_A });
    repository.records.push(owned);
    storage.files.set(owned.photoStorageKey, {
      bytes: validPhoto.bytes,
      mediaType: validPhoto.mediaType,
    });

    const deniedPhoto = await api.photo(
      new Request("https://mvuvi.test/api/v1/reports/photo", {
        headers: { "x-reporter": REPORTER_B },
      }),
      owned.id,
    );
    const deniedCorrection = await api.correction(
      createRequest({
        reporterId: REPORTER_B,
        key: "a86be946-ea89-4b0c-9db0-bd78b7c7f72b",
      }),
      owned.id,
    );
    const allowedPhoto = await api.photo(
      new Request("https://mvuvi.test/api/v1/reports/photo", {
        headers: { "x-reporter": REPORTER_A },
      }),
      owned.id,
    );

    expect(deniedPhoto.status).toBe(404);
    expect(deniedPhoto.headers.get("Cache-Control")).toBe("private, no-store");
    expect(deniedPhoto.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(deniedCorrection.status).toBe(404);
    expect(storage.writes).toBe(0);
    expect(allowedPhoto.status).toBe(200);
    expect(allowedPhoto.headers.get("Content-Type")).toBe("image/jpeg");
    expect(allowedPhoto.headers.get("Cache-Control")).toBe("private, no-store");
    expect(allowedPhoto.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("allows a server-authorized reviewer to read a report and its private photo", async () => {
    const { api, repository, storage } = makeApi();
    const owned = makeRecord({ reporterId: REPORTER_A });
    repository.records.push(owned);
    storage.files.set(owned.photoStorageKey, {
      bytes: validPhoto.bytes,
      mediaType: validPhoto.mediaType,
    });
    const reviewerRequest = new Request(
      "https://mvuvi.test/api/v1/reports/id",
      {
        headers: { "x-reporter": "reviewer" },
      },
    );

    const detail = await api.detail(reviewerRequest, owned.id);
    const photo = await api.photo(reviewerRequest, owned.id);

    expect(detail.status).toBe(200);
    expect((await detail.json()).id).toBe(owned.id);
    expect(photo.status).toBe(200);
  });

  it("accepts an owner retry once and makes queued retry requests idempotent", async () => {
    const { api, repository, classificationRepository } = makeApi();
    const failed = makeRecord({
      reporterId: REPORTER_A,
      classificationStatus: "failed",
      classificationAttemptCount: 3,
      classificationFailureCode: "classification_transient_failure",
      classificationRetryAllowed: true,
    });
    repository.records.push(failed);
    classificationRepository.addReport(failed);

    const request = new Request(
      `https://mvuvi.test/api/v1/reports/${failed.id}/classification/retries`,
      { method: "POST", headers: { "x-reporter": REPORTER_A } },
    );
    const first = await api.retryClassification(request, failed.id);
    const firstBody = await first.json();
    const repeated = await api.retryClassification(request, failed.id);

    expect(first.status).toBe(202);
    expect(first.headers.get("Cache-Control")).toBe("private, no-store");
    expect(firstBody).toMatchObject({
      id: failed.id,
      submission: { status: "submitted" },
      classification: {
        status: "queued",
        attemptCount: 3,
        retry: { allowed: false },
      },
    });
    expect(repeated.status).toBe(202);
    expect(classificationRepository.jobs.get(failed.id)?.manualRetryCount).toBe(
      1,
    );
    expect(repository.records).toHaveLength(1);
  });

  it("hides other reporters' retry jobs and returns the same stable terminal conflict", async () => {
    const { api, repository, classificationRepository } = makeApi();
    const owned = makeRecord({
      reporterId: REPORTER_A,
      classificationStatus: "failed",
      classificationFailureCode: "classification_permanent_failure",
      classificationRetryAllowed: false,
    });
    repository.records.push(owned);
    classificationRepository.addReport(owned);
    const request = (reporterId: string) =>
      new Request(
        `https://mvuvi.test/api/v1/reports/${owned.id}/classification/retries`,
        { method: "POST", headers: { "x-reporter": reporterId } },
      );

    const deniedOwner = await api.retryClassification(
      request(REPORTER_A),
      owned.id,
    );
    const otherReporter = await api.retryClassification(
      request(REPORTER_B),
      owned.id,
    );

    expect(deniedOwner.status).toBe(409);
    expect(await deniedOwner.json()).toEqual({
      error: {
        code: "CLASSIFICATION_RETRY_NOT_ALLOWED",
        message: "Classification cannot be retried in its current state.",
      },
    });
    expect(otherReporter.status).toBe(404);
    expect(classificationRepository.jobs.get(owned.id)?.manualRetryCount).toBe(
      0,
    );
  });
});
