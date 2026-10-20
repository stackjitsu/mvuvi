import { describe, expect, it } from "vitest";
import {
  PrismaClassificationJobStore,
  type ClassificationCompletion,
  type ClassificationFailure,
  type PrismaClassificationClient,
} from "../../src/server/application/reports/classification-jobs";

type RecordedCall = { method: string; args: unknown };

function fakeClient(options: {
  attempts: number;
  latestAttemptNumber: number | null;
  calls: RecordedCall[];
}): PrismaClassificationClient {
  const transaction = {
    classificationJob: {
      async findMany() {
        return [
          {
            id: "job-1",
            reportId: "report-1",
            attempts: options.attempts,
          },
        ];
      },
      async updateMany(args: unknown) {
        options.calls.push({ method: "job.updateMany", args });
        return { count: 1 };
      },
    },
    classificationAttempt: {
      async findFirst(args: unknown) {
        options.calls.push({ method: "attempt.findFirst", args });
        return options.latestAttemptNumber === null
          ? null
          : { attemptNumber: options.latestAttemptNumber };
      },
      async create(args: unknown) {
        options.calls.push({ method: "attempt.create", args });
        return {};
      },
      async updateMany(args: unknown) {
        options.calls.push({ method: "attempt.updateMany", args });
        return { count: 1 };
      },
    },
    report: {
      async findUnique() {
        return {
          id: "report-1",
          photoStorageKey: "photo-key",
          photoMediaType: "image/jpeg",
        };
      },
    },
  };

  return {
    ...transaction,
    async $transaction<T>(
      callback: (client: typeof transaction) => Promise<T>,
    ): Promise<T> {
      return callback(transaction);
    },
  } as unknown as PrismaClassificationClient;
}

const completion: ClassificationCompletion = {
  outcome: "completed",
  result: {},
  contractVersion: "1",
  modelId: "mvuvi-v3-waste-ft",
  modelVersion: "v1",
  durationMs: 25,
};

const failure: ClassificationFailure = {
  code: "SERVICE_UNAVAILABLE",
  message: "down",
  retryable: true,
  durationMs: 10,
  retryAt: new Date("2026-10-20T12:00:01.000Z"),
};

describe("Prisma classification job store", () => {
  it("numbers the first attempt 1", async () => {
    const calls: RecordedCall[] = [];
    const store = new PrismaClassificationJobStore(async () =>
      fakeClient({ attempts: 0, latestAttemptNumber: null, calls }),
    );

    const claimed = await store.claimNext(new Date("2026-10-20T12:00:00.000Z"));

    expect(claimed).toMatchObject({ attemptNumber: 1, attemptInBudget: 1 });
    expect(
      calls.find((call) => call.method === "attempt.create")?.args,
    ).toMatchObject({ data: { attemptNumber: 1 } });
  });

  it("continues attempt numbering after a manual retry resets the budget", async () => {
    const calls: RecordedCall[] = [];
    const store = new PrismaClassificationJobStore(async () =>
      fakeClient({ attempts: 0, latestAttemptNumber: 1, calls }),
    );

    const claimed = await store.claimNext(new Date("2026-10-20T12:00:00.000Z"));

    expect(claimed).toMatchObject({ attemptNumber: 2, attemptInBudget: 1 });
    expect(
      calls.find((call) => call.method === "attempt.create")?.args,
    ).toMatchObject({ data: { attemptNumber: 2 } });
  });

  it("guards completion by the retry-budget attempt while addressing history separately", async () => {
    const calls: RecordedCall[] = [];
    const store = new PrismaClassificationJobStore(async () =>
      fakeClient({ attempts: 1, latestAttemptNumber: 4, calls }),
    );

    await store.complete(
      "job-1",
      4,
      1,
      completion,
      new Date("2026-10-20T12:00:00.500Z"),
    );

    expect(
      calls.find((call) => call.method === "job.updateMany")?.args,
    ).toMatchObject({ where: { id: "job-1", attempts: 1 } });
    expect(
      calls.find((call) => call.method === "attempt.updateMany")?.args,
    ).toMatchObject({ where: { jobId: "job-1", attemptNumber: 4 } });
  });

  it("guards failure by the retry-budget attempt while addressing history separately", async () => {
    const calls: RecordedCall[] = [];
    const store = new PrismaClassificationJobStore(async () =>
      fakeClient({ attempts: 1, latestAttemptNumber: 4, calls }),
    );

    await store.fail(
      "job-1",
      4,
      1,
      failure,
      new Date("2026-10-20T12:00:00.500Z"),
    );

    expect(
      calls.find((call) => call.method === "job.updateMany")?.args,
    ).toMatchObject({ where: { id: "job-1", attempts: 1 } });
    expect(
      calls.find((call) => call.method === "attempt.updateMany")?.args,
    ).toMatchObject({ where: { jobId: "job-1", attemptNumber: 4 } });
  });
});
