import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type {
  ClaimedClassificationJob,
  ClassificationCompletion,
  ClassificationFailure,
  ClassificationJobStore,
} from "../../src/server/application/reports/classification-jobs";
import type { MlClassificationClient } from "../../src/server/ml-adapter/contract";
import { parseClassificationResponse } from "../../src/server/ml-adapter/contract";
import { MlServiceError } from "../../src/server/ml-adapter/errors";
import type { MlWorkerConfig } from "../../src/server/ml-adapter/config";
import {
  processNextClassificationJob,
  type ClassificationWorkerDependencies,
} from "../../src/workers/classification-loop";

const root = resolve(import.meta.dirname, "../..");
const completed = parseClassificationResponse(
  JSON.parse(
    readFileSync(
      resolve(root, "tests/fixtures/ml-classification/completed.json"),
      "utf8",
    ),
  ),
);

const config: MlWorkerConfig = {
  pollIntervalMs: 1_000,
  maxAttempts: 3,
  retryBaseDelayMs: 1_000,
  retryMaxDelayMs: 10_000,
  claimLeaseMs: 120_000,
};

const claimedJob: ClaimedClassificationJob = {
  jobId: "job-1",
  reportId: "report-1",
  attemptNumber: 1,
  attemptInBudget: 1,
  photoStorageKey: "photo-key",
  photoMediaType: "image/jpeg",
};

class RecordingStore implements ClassificationJobStore {
  claimed: ClaimedClassificationJob | null = { ...claimedJob };
  completions: Array<{
    jobId: string;
    attemptNumber: number;
    attemptInBudget: number;
    completion: ClassificationCompletion;
    finishedAt: Date;
  }> = [];
  failures: Array<{
    jobId: string;
    attemptNumber: number;
    attemptInBudget: number;
    failure: ClassificationFailure;
    finishedAt: Date;
  }> = [];

  async claimNext(): Promise<ClaimedClassificationJob | null> {
    const claimed = this.claimed;
    this.claimed = null;
    return claimed;
  }

  async complete(
    jobId: string,
    attemptNumber: number,
    attemptInBudget: number,
    completion: ClassificationCompletion,
    finishedAt: Date,
  ): Promise<void> {
    this.completions.push({
      jobId,
      attemptNumber,
      attemptInBudget,
      completion,
      finishedAt,
    });
  }

  async fail(
    jobId: string,
    attemptNumber: number,
    attemptInBudget: number,
    failure: ClassificationFailure,
    finishedAt: Date,
  ): Promise<void> {
    this.failures.push({
      jobId,
      attemptNumber,
      attemptInBudget,
      failure,
      finishedAt,
    });
  }

  async requeueFailed(): Promise<boolean> {
    return true;
  }
}

function dependencies(options?: {
  error?: unknown;
  photo?: { bytes: Uint8Array; mediaType: "image/jpeg" } | null;
  attemptNumber?: number;
  attemptInBudget?: number;
  onClassify?: () => void;
}): {
  deps: ClassificationWorkerDependencies;
  store: RecordingStore;
} {
  const store = new RecordingStore();
  store.claimed = {
    ...claimedJob,
    attemptNumber: options?.attemptNumber ?? claimedJob.attemptNumber,
    attemptInBudget: options?.attemptInBudget ?? claimedJob.attemptInBudget,
  };
  const client: MlClassificationClient = {
    mode: "live",
    async classify() {
      options?.onClassify?.();
      if (options?.error) throw options.error;
      return completed;
    },
  };
  return {
    store,
    deps: {
      client,
      store,
      photoStorage: {
        read: async () =>
          options?.photo === null
            ? null
            : {
                bytes: new Uint8Array([0xff, 0xd8, 0xff]),
                mediaType: "image/jpeg",
              },
      },
      config,
      logger: {
        info: () => undefined,
        warn: () => undefined,
        error: () => undefined,
      },
      now: () => new Date(currentTime),
    },
  };
}

let currentTime = new Date("2026-10-20T12:00:00.000Z");

describe("classification worker", () => {
  it("persists a successful AI suggestion with the model version", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({
      onClassify: () => {
        currentTime = new Date("2026-10-20T12:00:00.250Z");
      },
    });

    await expect(processNextClassificationJob(deps)).resolves.toBe(true);
    expect(store.completions).toHaveLength(1);
    expect(store.completions[0]).toMatchObject({
      jobId: "job-1",
      attemptNumber: 1,
      completion: {
        outcome: "completed",
        contractVersion: "1",
        modelId: "mvuvi-v3-waste-ft",
        modelVersion: "2026-10-19+18dd7cfb85bb",
        durationMs: 250,
      },
    });
  });

  it("requeues a retryable failure with backoff", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({
      error: new MlServiceError("SERVICE_OVERLOADED", "busy", {
        retryable: true,
      }),
    });

    await expect(processNextClassificationJob(deps)).resolves.toBe(true);
    expect(store.failures[0]?.failure).toMatchObject({
      code: "SERVICE_OVERLOADED",
      retryable: true,
      retryAt: new Date("2026-10-20T12:00:01.000Z"),
    });
  });

  it("fails permanently on a non-retryable service error", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({
      error: new MlServiceError("INVALID_IMAGE", "bad image", {
        retryable: false,
      }),
    });

    await processNextClassificationJob(deps);

    expect(store.failures[0]?.failure).toMatchObject({
      code: "INVALID_IMAGE",
      retryable: false,
      retryAt: null,
    });
  });

  it("stops retrying after the attempt budget is exhausted", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({
      attemptNumber: 7,
      attemptInBudget: 3,
      error: new MlServiceError("SERVICE_UNAVAILABLE", "down", {
        retryable: true,
      }),
    });

    await processNextClassificationJob(deps);

    expect(store.failures[0]?.failure.retryAt).toBeNull();
    expect(store.failures[0]?.attemptNumber).toBe(7);
  });

  it("uses the fresh retry budget after a manual retry", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({
      attemptNumber: 4,
      attemptInBudget: 1,
      error: new MlServiceError("SERVICE_UNAVAILABLE", "down", {
        retryable: true,
      }),
    });

    await processNextClassificationJob(deps);

    expect(store.failures[0]).toMatchObject({
      attemptNumber: 4,
      attemptInBudget: 1,
      failure: {
        retryAt: new Date("2026-10-20T12:00:01.000Z"),
      },
    });
  });

  it("treats an unknown failure as retryable internal error", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({ error: new Error("boom") });

    await processNextClassificationJob(deps);

    expect(store.failures[0]?.failure).toMatchObject({
      code: "INTERNAL_ERROR",
      retryable: true,
    });
  });

  it("fails without retry when the private photo is missing", async () => {
    currentTime = new Date("2026-10-20T12:00:00.000Z");
    const { deps, store } = dependencies({ photo: null });

    await processNextClassificationJob(deps);

    expect(store.failures[0]?.failure).toMatchObject({
      code: "PHOTO_UNAVAILABLE",
      retryable: false,
      retryAt: null,
    });
  });

  it("returns false when a poll claims nothing, including after stale-claim recovery requeued every expired job", async () => {
    const { deps, store } = dependencies();
    store.claimed = null;

    await expect(processNextClassificationJob(deps)).resolves.toBe(false);
    expect(store.completions).toHaveLength(0);
    expect(store.failures).toHaveLength(0);
  });
});
