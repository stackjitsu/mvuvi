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

/**
 * Stateful in-memory queue that implements exactly the Prisma delegate
 * shapes `PrismaClassificationJobStore` uses, so stale-claim recovery can be
 * exercised without a database.
 */
type FakeJob = {
  id: string;
  reportId: string;
  status: string;
  attempts: number;
  attemptStartedAt: Date | null;
  nextAttemptAt: Date | null;
  completedAt: Date | null;
  result: unknown;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  lastErrorRetryable: boolean | null;
  createdAt: Date;
};

type FakeAttempt = {
  jobId: string;
  attemptNumber: number;
  startedAt: Date;
  finishedAt: Date | null;
  outcome: string | null;
  errorCode: string | null;
  errorMessage: string | null;
};

function valueMatches(condition: unknown, value: unknown): boolean {
  if (condition === null) return value === null;
  if (typeof condition === "object") {
    return Object.entries(condition as Record<string, unknown>).every(
      ([operator, operand]) => {
        const measured =
          typeof value === "number"
            ? value
            : value instanceof Date
              ? value.getTime()
              : null;
        const target =
          typeof operand === "number"
            ? operand
            : operand instanceof Date
              ? operand.getTime()
              : null;
        switch (operator) {
          case "gt":
            return measured !== null && target !== null && measured > target;
          case "lt":
            return measured !== null && target !== null && measured < target;
          case "lte":
            return measured !== null && target !== null && measured <= target;
          default:
            throw new Error(
              `Stateful fake queue does not implement operator "${operator}".`,
            );
        }
      },
    );
  }
  return value === condition;
}

function fieldMatches(
  record: Record<string, unknown>,
  field: string,
  condition: unknown,
): boolean {
  if (field === "job") {
    throw new Error("Relation filters are resolved by their delegate.");
  }
  return valueMatches(condition, record[field]);
}

function statefulFakeQueue(options: {
  jobs: Array<Partial<FakeJob> & { id: string; reportId: string }>;
  attempts: Array<
    Partial<FakeAttempt> & { jobId: string; attemptNumber: number }
  >;
  report?: {
    id: string;
    photoStorageKey: string;
    photoMediaType: string;
  } | null;
}): {
  client: PrismaClassificationClient;
  jobs: FakeJob[];
  attempts: FakeAttempt[];
} {
  const jobs: FakeJob[] = options.jobs.map((job) => ({
    status: "queued",
    attempts: 0,
    attemptStartedAt: null,
    nextAttemptAt: null,
    completedAt: null,
    result: null,
    lastErrorCode: null,
    lastErrorMessage: null,
    lastErrorRetryable: null,
    createdAt: new Date("2026-10-20T11:00:00.000Z"),
    ...job,
  }));
  const attempts: FakeAttempt[] = options.attempts.map((attempt) => ({
    startedAt: new Date("2026-10-20T11:57:59.000Z"),
    finishedAt: null,
    outcome: null,
    errorCode: null,
    errorMessage: null,
    ...attempt,
  }));

  type FakePrismaTransaction = {
    classificationJob: {
      findMany(args: object): Promise<unknown[]>;
      updateMany(args: object): Promise<{ count: number }>;
    };
    classificationAttempt: {
      findFirst(args: object): Promise<unknown>;
      create(args: object): Promise<unknown>;
      updateMany(args: object): Promise<{ count: number }>;
    };
    report: {
      findUnique(args: object): Promise<unknown>;
    };
  };

  function applyAssignment(
    record: Record<string, unknown>,
    key: string,
    value: unknown,
  ): void {
    if (
      key === "attempts" &&
      typeof value === "object" &&
      value !== null &&
      "increment" in (value as Record<string, unknown>)
    ) {
      record.attempts =
        (record.attempts as number) +
        ((value as Record<string, unknown>).increment as number);
      return;
    }
    record[key] = value;
  }

  function matchedJobs(where: Record<string, unknown>): FakeJob[] {
    return jobs.filter((job) => {
      if (where.job !== undefined) {
        throw new Error("Job rows have no parent relation in this fake.");
      }
      return Object.entries(where).every(([field, condition]) =>
        fieldMatches(
          job as unknown as Record<string, unknown>,
          field,
          condition,
        ),
      );
    });
  }

  function matchedAttempts(where: Record<string, unknown>): FakeAttempt[] {
    return attempts.filter((attempt) => {
      const job = jobs.find((item) => item.id === attempt.jobId);
      return Object.entries(where).every(([field, condition]) =>
        field === "job"
          ? job !== undefined &&
            Object.entries(condition as Record<string, unknown>).every(
              ([jobField, jobCondition]) =>
                fieldMatches(
                  job as unknown as Record<string, unknown>,
                  jobField,
                  jobCondition,
                ),
            )
          : fieldMatches(
              attempt as unknown as Record<string, unknown>,
              field,
              condition,
            ),
      );
    });
  }

  const transaction: FakePrismaTransaction = {
    classificationJob: {
      async findMany(args: object) {
        const { where, take } = args as {
          where: { status?: string; OR?: Array<{ nextAttemptAt?: unknown }> };
          take?: number;
        };
        const rows = jobs
          .filter(
            (job) =>
              job.status === where.status &&
              (where.OR ?? [{ nextAttemptAt: null }]).some((branch) =>
                valueMatches(branch.nextAttemptAt, job.nextAttemptAt),
              ),
          )
          .sort((a, b) =>
            a.createdAt.getTime() !== b.createdAt.getTime()
              ? a.createdAt.getTime() - b.createdAt.getTime()
              : a.id.localeCompare(b.id),
          );
        return rows.slice(0, take ?? rows.length).map((row) => ({ ...row }));
      },
      async updateMany(args: object) {
        const { where, data } = args as {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        };
        const matched = matchedJobs(where);
        for (const job of matched) {
          for (const [key, value] of Object.entries(data)) {
            applyAssignment(
              job as unknown as Record<string, unknown>,
              key,
              value,
            );
          }
        }
        return { count: matched.length };
      },
    },
    classificationAttempt: {
      async findFirst(args: object) {
        const { jobId } = (args as { where: { jobId: string } }).where;
        const latest = attempts
          .filter((attempt) => attempt.jobId === jobId)
          .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
        return latest ? { ...latest } : null;
      },
      async create(args: object) {
        const { data } = args as {
          data: {
            jobId: string;
            attemptNumber: number;
            startedAt: Date;
          };
        };
        attempts.push({
          jobId: data.jobId,
          attemptNumber: data.attemptNumber,
          startedAt: data.startedAt,
          finishedAt: null,
          outcome: null,
          errorCode: null,
          errorMessage: null,
        });
        return {};
      },
      async updateMany(args: object) {
        const { where, data } = args as {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        };
        const matched = matchedAttempts(where);
        for (const attempt of matched) {
          for (const [key, value] of Object.entries(data)) {
            applyAssignment(
              attempt as unknown as Record<string, unknown>,
              key,
              value,
            );
          }
        }
        return { count: matched.length };
      },
    },
    report: {
      async findUnique(args: object) {
        const { id } = (args as { where: { id: string } }).where;
        const report = options.report ?? null;
        if (!report || report.id !== id) return null;
        return { ...report };
      },
    },
  };

  const client = {
    ...transaction,
    async $transaction<T>(
      callback: (transaction: FakePrismaTransaction) => Promise<T>,
    ): Promise<T> {
      return callback(transaction);
    },
  } as unknown as PrismaClassificationClient;

  return { client, jobs, attempts };
}

function storeOver(
  queue: ReturnType<typeof statefulFakeQueue>,
  claimLeaseMs = 120_000,
): PrismaClassificationJobStore {
  return new PrismaClassificationJobStore(
    async () => queue.client,
    claimLeaseMs,
  );
}

const now = new Date("2026-10-20T12:00:00.000Z");
/** 120,001 ms before `now`, so a 120 s lease has just expired. */
const expiredClaimStartedAt = new Date("2026-10-20T11:57:59.000Z");
/** 119,999 ms before `now`, so a 120 s lease has not expired yet. */
const liveClaimStartedAt = new Date(new Date(now).getTime() - 119_999);

describe("stale-claim recovery (ML_CLAIM_LEASE_MS)", () => {
  it("requeues an interrupted claim, preserves its attempt, and resumes on restart", async () => {
    const queue = statefulFakeQueue({
      jobs: [
        {
          id: "job-1",
          reportId: "report-1",
          status: "processing",
          attempts: 1,
          attemptStartedAt: expiredClaimStartedAt,
        },
      ],
      attempts: [
        { jobId: "job-1", attemptNumber: 1, startedAt: expiredClaimStartedAt },
      ],
      report: {
        id: "report-1",
        photoStorageKey: "photo-key",
        photoMediaType: "image/jpeg",
      },
    });

    const claimed = await storeOver(queue).claimNext(now);

    expect(claimed).toMatchObject({
      jobId: "job-1",
      reportId: "report-1",
      attemptNumber: 2,
      attemptInBudget: 2,
    });
    expect(queue.jobs[0]).toMatchObject({
      status: "processing",
      attempts: 2,
      attemptStartedAt: now,
      nextAttemptAt: null,
      result: null,
    });
    expect(queue.attempts).toHaveLength(2);
    expect(queue.attempts[0]).toMatchObject({
      attemptNumber: 1,
      startedAt: expiredClaimStartedAt,
      finishedAt: null,
      errorCode: "CLAIM_LEASE_EXPIRED",
    });
    expect(queue.attempts[1]).toMatchObject({
      attemptNumber: 2,
      finishedAt: null,
      errorCode: null,
      errorMessage: null,
    });
  });

  it("does not requeue a claim inside its lease and cannot claim a processing job", async () => {
    const queue = statefulFakeQueue({
      jobs: [
        {
          id: "job-1",
          reportId: "report-1",
          status: "processing",
          attempts: 1,
          attemptStartedAt: liveClaimStartedAt,
        },
      ],
      attempts: [
        { jobId: "job-1", attemptNumber: 1, startedAt: liveClaimStartedAt },
      ],
      report: {
        id: "report-1",
        photoStorageKey: "photo-key",
        photoMediaType: "image/jpeg",
      },
    });

    await expect(storeOver(queue).claimNext(now)).resolves.toBeNull();

    expect(queue.jobs[0]).toMatchObject({
      status: "processing",
      attempts: 1,
      attemptStartedAt: liveClaimStartedAt,
    });
    expect(queue.attempts[0]).toMatchObject({
      finishedAt: null,
      errorCode: null,
      errorMessage: null,
    });
  });

  it("treats a duplicate requeue as a no-op and claims the requeued job exactly once", async () => {
    const queue = statefulFakeQueue({
      jobs: [
        {
          // Already requeued (and its attempt marked) by a first recovery.
          id: "job-1",
          reportId: "report-1",
          status: "queued",
          attempts: 1,
          attemptStartedAt: null,
        },
      ],
      attempts: [
        {
          jobId: "job-1",
          attemptNumber: 1,
          startedAt: expiredClaimStartedAt,
          errorCode: "CLAIM_LEASE_EXPIRED",
          errorMessage: "The processing claim lease expired.",
        },
      ],
      report: {
        id: "report-1",
        photoStorageKey: "photo-key",
        photoMediaType: "image/jpeg",
      },
    });

    const first = await storeOver(queue).claimNext(now);
    expect(first).toMatchObject({ attemptNumber: 2, attemptInBudget: 2 });

    // A second racing worker re-queues nothing and cannot double-claim.
    const second = await storeOver(queue).claimNext(now);
    expect(second).toBeNull();
    expect(queue.jobs[0]).toMatchObject({ status: "processing", attempts: 2 });
    expect(queue.attempts).toHaveLength(2);
  });

  it("never requeues a claim that is younger than the lease, even across workers", async () => {
    const queue = statefulFakeQueue({
      jobs: [
        {
          id: "job-1",
          reportId: "report-1",
          status: "processing",
          attempts: 1,
          attemptStartedAt: liveClaimStartedAt,
        },
      ],
      attempts: [
        { jobId: "job-1", attemptNumber: 1, startedAt: liveClaimStartedAt },
      ],
      report: null,
    });

    await expect(storeOver(queue).claimNext(now)).resolves.toBeNull();

    // Shortening the lease via configuration must not resurrect work owned by
    // another live worker within the same claim window either.
    await expect(
      storeOver(queue, 119_999).claimNext(liveClaimStartedAt),
    ).resolves.toBeNull();
    expect(queue.jobs[0]).toMatchObject({
      status: "processing",
      attempts: 1,
    });
  });

  it("rejects completion and failure from the stale claim after recovery, then accepts the resumed claim", async () => {
    const queue = statefulFakeQueue({
      jobs: [
        {
          id: "job-1",
          reportId: "report-1",
          status: "queued",
          attempts: 1,
          attemptStartedAt: null,
        },
      ],
      attempts: [
        {
          jobId: "job-1",
          attemptNumber: 1,
          startedAt: expiredClaimStartedAt,
          errorCode: "CLAIM_LEASE_EXPIRED",
          errorMessage: "The processing claim lease expired.",
        },
      ],
      report: {
        id: "report-1",
        photoStorageKey: "photo-key",
        photoMediaType: "image/jpeg",
      },
    });
    const finishedAt = new Date("2026-10-20T12:00:00.500Z");

    // The interrupted worker returns and both of its terminal writes are
    // fenced out by the requeued status.
    await storeOver(queue).complete("job-1", 1, 1, completion, finishedAt);
    await storeOver(queue).fail("job-1", 1, 1, failure, finishedAt);
    expect(queue.jobs[0]).toMatchObject({
      status: "queued",
      attempts: 1,
      completedAt: null,
      result: null,
    });
    expect(queue.attempts[0]).toMatchObject({
      finishedAt: null,
      errorCode: "CLAIM_LEASE_EXPIRED",
    });

    await expect(storeOver(queue).claimNext(now)).resolves.toMatchObject({
      attemptNumber: 2,
      attemptInBudget: 2,
    });
    await storeOver(queue).complete("job-1", 2, 2, completion, finishedAt);
    expect(queue.jobs[0]).toMatchObject({
      status: "result_ready",
      attempts: 2,
      attemptStartedAt: null,
    });
    expect(queue.attempts[1]).toMatchObject({ outcome: "completed" });
  });

  it("never resurrects terminal jobs during recovery, and manual retries stay the only door back", async () => {
    const terminal = (
      id: string,
      reportId: string,
      status: string,
    ): Parameters<typeof statefulFakeQueue>[0]["jobs"][number] => ({
      id,
      reportId,
      status,
      attempts: 3,
      attemptStartedAt: null,
      completedAt: new Date("2026-10-20T11:55:00.000Z"),
    });
    const queue = statefulFakeQueue({
      jobs: [
        terminal("job-failed", "report-1", "failed"),
        terminal("job-ready", "report-2", "result_ready"),
        terminal("job-review", "report-3", "needs_review"),
      ],
      attempts: [1, 2, 3].flatMap((attemptNumber) =>
        ["job-failed", "job-ready", "job-review"].map((jobId) => ({
          jobId,
          attemptNumber,
          finishedAt: new Date("2026-10-20T11:55:00.000Z"),
          outcome: "failed",
        })),
      ),
      report: null,
    });

    for (let round = 0; round < 3; round += 1) {
      await expect(storeOver(queue).claimNext(now)).resolves.toBeNull();
    }
    expect(queue.jobs.map((job) => job.status)).toEqual([
      "failed",
      "result_ready",
      "needs_review",
    ]);
    expect(queue.attempts).toHaveLength(9);

    // The manual retry path is unchanged: only `failed` comes back, with a
    // fresh budget while attempt history is preserved.
    await expect(storeOver(queue).requeueFailed("report-2")).resolves.toBe(
      false,
    );
    await expect(storeOver(queue).requeueFailed("report-1")).resolves.toBe(
      true,
    );
    expect(queue.jobs[0]).toMatchObject({
      status: "queued",
      attempts: 0,
      attemptStartedAt: null,
      lastErrorCode: null,
    });
    expect(
      queue.attempts.filter((attempt) => attempt.jobId === "job-failed"),
    ).toHaveLength(3);
  });
});
