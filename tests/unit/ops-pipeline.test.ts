import { describe, expect, it, afterEach } from "vitest";
import {
  isOpsConsoleAuthorized,
  opsConsoleToken,
  readOpsConsoleToken,
} from "../../src/server/application/ops/access";
import {
  createOpsApi,
  type OpsPhoto,
} from "../../src/server/application/ops/http";
import {
  readOpsPipeline,
  type OpsPipelineDelegate,
} from "../../src/server/application/ops/pipeline";

function fakeDelegate(options: {
  jobs: unknown[];
  counts?: Record<string, number>;
  oldestQueuedAt?: Date | null;
}): OpsPipelineDelegate {
  return {
    classificationJob: {
      async findMany() {
        return options.jobs;
      },
      async findFirst() {
        return options.oldestQueuedAt
          ? { createdAt: options.oldestQueuedAt }
          : null;
      },
      async count(args: unknown) {
        const where = (args as { where: { status: string } }).where;
        return options.counts?.[where.status] ?? 0;
      },
    },
  };
}

const completedJob = {
  id: "job-1",
  reportId: "report-1",
  status: "result_ready",
  attempts: 1,
  attemptStartedAt: new Date("2026-10-21T10:00:00.000Z"),
  nextAttemptAt: null,
  completedAt: new Date("2026-10-21T10:00:01.000Z"),
  result: {
    contractVersion: "1",
    outcome: "completed",
    labels: [
      {
        label: "waste",
        score: 0.83,
        scoreSemantics: "max_detection_confidence",
        detectionCount: 2,
      },
    ],
    detections: [
      {
        label: "waste",
        score: 0.83,
        box: { x1: 0.12, y1: 0.31, x2: 0.44, y2: 0.78 },
      },
      {
        label: "waste",
        score: 0.42,
        box: { x1: 0.6, y1: 0.1, x2: 0.8, y2: 0.3 },
      },
    ],
    model: { id: "mvuvi-v3-waste-ft", version: "2026-10-19+abc" },
    durationMs: 37,
  },
  lastErrorCode: null,
  lastErrorMessage: null,
  lastErrorRetryable: null,
  createdAt: new Date("2026-10-21T09:59:59.000Z"),
  updatedAt: new Date("2026-10-21T10:00:01.000Z"),
  attemptHistory: [
    {
      attemptNumber: 1,
      startedAt: new Date("2026-10-21T10:00:00.000Z"),
      finishedAt: new Date("2026-10-21T10:00:01.000Z"),
      outcome: "completed",
      errorCode: null,
      errorMessage: null,
      retryable: null,
      durationMs: 37,
      modelId: "mvuvi-v3-waste-ft",
      modelVersion: "2026-10-19+abc",
    },
  ],
};

const failedJob = {
  id: "job-2",
  reportId: "report-2",
  status: "failed",
  attempts: 3,
  attemptStartedAt: new Date("2026-10-21T10:05:00.000Z"),
  nextAttemptAt: null,
  completedAt: null,
  result: null,
  lastErrorCode: "SERVICE_UNAVAILABLE",
  lastErrorMessage: "The ML service could not be reached.",
  lastErrorRetryable: true,
  createdAt: new Date("2026-10-21T10:04:00.000Z"),
  updatedAt: new Date("2026-10-21T10:05:30.000Z"),
  attemptHistory: [
    {
      attemptNumber: 1,
      startedAt: new Date("2026-10-21T10:04:01.000Z"),
      finishedAt: new Date("2026-10-21T10:04:02.000Z"),
      outcome: "failed",
      errorCode: "SERVICE_UNAVAILABLE",
      errorMessage: "The ML service could not be reached.",
      retryable: true,
      durationMs: 12,
      modelId: null,
      modelVersion: null,
    },
  ],
};

describe("ops pipeline read model", () => {
  it("maps jobs, counts, and attempt history without reporter content", async () => {
    const snapshot = await readOpsPipeline(
      fakeDelegate({
        jobs: [completedJob, failedJob],
        counts: {
          queued: 1,
          processing: 0,
          result_ready: 1,
          needs_review: 0,
          failed: 1,
        },
        oldestQueuedAt: new Date("2026-10-21T10:03:00.000Z"),
      }),
      { now: new Date("2026-10-21T10:06:00.000Z") },
    );

    expect(snapshot.generatedAt).toBe("2026-10-21T10:06:00.000Z");
    expect(snapshot.total).toBe(3);
    expect(snapshot.counts.queued).toBe(1);
    expect(snapshot.oldestQueuedAt).toBe("2026-10-21T10:03:00.000Z");
    expect(snapshot.lastActivityAt).toBe("2026-10-21T10:05:30.000Z");

    const [completed, failed] = snapshot.jobs;
    expect(completed?.status).toBe("result_ready");
    expect(completed?.outcome).toBe("completed");
    expect(completed?.label).toBe("waste");
    expect(completed?.score).toBe(0.83);
    expect(completed?.detectionCount).toBe(2);
    expect(completed?.modelId).toBe("mvuvi-v3-waste-ft");
    expect(completed?.durationMs).toBe(37);
    expect(completed?.attemptCount).toBe(1);
    expect(completed?.lastError).toBeNull();
    expect(completed?.detections).toHaveLength(2);
    expect(completed?.detections[0]).toEqual({
      label: "waste",
      score: 0.83,
      box: { x1: 0.12, y1: 0.31, x2: 0.44, y2: 0.78 },
    });

    expect(failed?.status).toBe("failed");
    expect(failed?.lastError).toEqual({
      code: "SERVICE_UNAVAILABLE",
      message: "The ML service could not be reached.",
      retryable: true,
    });
    expect(failed?.attemptHistory[0]?.errorCode).toBe("SERVICE_UNAVAILABLE");
  });

  it("keeps jobs readable when the stored result is not a v1 payload", async () => {
    const snapshot = await readOpsPipeline(
      fakeDelegate({
        jobs: [{ ...failedJob, result: { unexpected: true } }],
      }),
    );

    const [job] = snapshot.jobs;
    expect(job?.outcome).toBeNull();
    expect(job?.label).toBeNull();
    expect(job?.score).toBeNull();
    expect(job?.detections).toEqual([]);
    expect(job?.lastError?.code).toBe("SERVICE_UNAVAILABLE");
  });
});

describe("ops console photo access", () => {
  const originalToken = process.env.OPS_CONSOLE_TOKEN;

  afterEach(() => {
    if (originalToken === undefined) delete process.env.OPS_CONSOLE_TOKEN;
    else process.env.OPS_CONSOLE_TOKEN = originalToken;
  });

  function api(readPhoto: (reportId: string) => Promise<OpsPhoto | null>) {
    return createOpsApi({
      readPipeline: async () => ({
        generatedAt: "2026-10-21T10:00:00.000Z",
        total: 0,
        counts: {},
        oldestQueuedAt: null,
        lastActivityAt: null,
        jobs: [],
      }),
      readPhoto,
    });
  }

  it("is disabled without a configured token", async () => {
    delete process.env.OPS_CONSOLE_TOKEN;
    const response = await api(async () => null).photo(
      new Request("http://localhost/api/v1/ops/reports/report-1/photo"),
      "report-1",
    );

    expect(response.status).toBe(404);
  });

  it("rejects a request without a valid token", async () => {
    process.env.OPS_CONSOLE_TOKEN = "secret";
    const response = await api(async () => null).photo(
      new Request("http://localhost/api/v1/ops/reports/report-1/photo"),
      "report-1",
    );

    expect(response.status).toBe(401);
  });

  it("returns the stored photo bytes for an authorized request", async () => {
    process.env.OPS_CONSOLE_TOKEN = "secret";
    const response = await api(async () => ({
      bytes: new Uint8Array([1, 2, 3]),
      mediaType: "image/jpeg",
    })).photo(
      new Request("http://localhost/api/v1/ops/reports/report-1/photo", {
        headers: { "x-ops-console-token": "secret" },
      }),
      "report-1",
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([1, 2, 3]),
    );
  });

  it("reports a missing photo without leaking storage details", async () => {
    process.env.OPS_CONSOLE_TOKEN = "secret";
    const response = await api(async () => null).photo(
      new Request("http://localhost/api/v1/ops/reports/report-1/photo", {
        headers: { "x-ops-console-token": "secret" },
      }),
      "report-1",
    );

    expect(response.status).toBe(404);
    expect(await response.text()).not.toContain("photoStorageKey");
  });
});

describe("ops console access", () => {
  it("is disabled without a configured token", () => {
    expect(opsConsoleToken({})).toBeNull();
    expect(opsConsoleToken({ OPS_CONSOLE_TOKEN: "   " })).toBeNull();
    expect(opsConsoleToken({ OPS_CONSOLE_TOKEN: "secret" })).toBe("secret");
  });

  it("accepts the token from the console header or a bearer header", () => {
    const header = new Headers({ "x-ops-console-token": "secret" });
    const bearer = new Headers({ authorization: "Bearer secret" });

    expect(readOpsConsoleToken(header)).toBe("secret");
    expect(readOpsConsoleToken(bearer)).toBe("secret");
    expect(isOpsConsoleAuthorized(header, "secret")).toBe(true);
    expect(isOpsConsoleAuthorized(bearer, "secret")).toBe(true);
  });

  it("rejects a missing or incorrect token", () => {
    expect(isOpsConsoleAuthorized(new Headers(), "secret")).toBe(false);
    expect(
      isOpsConsoleAuthorized(
        new Headers({ "x-ops-console-token": "wrong" }),
        "secret",
      ),
    ).toBe(false);
  });
});
