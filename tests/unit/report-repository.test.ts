import { describe, expect, it, vi } from "vitest";
import {
  PrismaReportRepository,
  type PrismaReportsClient,
} from "../../src/server/application/reports/repository";
import { IDEMPOTENCY_KEY, REPORTER_A } from "./report-test-helpers";

const newReport = {
  reporterId: REPORTER_A,
  idempotencyKey: IDEMPOTENCY_KEY,
  requestHash: "a".repeat(64),
  observedAt: new Date("2026-10-17T10:20:30.000Z"),
  latitude: -6.1623,
  longitude: 39.1921,
  description: "shoreline waste",
  correctionOfId: null,
  photoStorageKey: "c8642b9e-fce1-4a9d-a7d8-3291b35fb65c",
  photoMediaType: "image/jpeg" as const,
  photoSha256: "b".repeat(64),
};

function fakeDatabase(options?: { failJob?: boolean }) {
  const events: string[] = [];
  const reportData = vi.fn(
    async ({ data }: { data: Record<string, unknown> }) => {
      events.push("insert-report");
      return {
        ...data,
        id: "65b546ba-1332-49df-8d85-4e3cfdc1a2e2",
        submittedAt: new Date("2026-10-17T10:30:00.000Z"),
      };
    },
  );
  const jobData = vi.fn(async () => {
    events.push("insert-queued-job");
    if (options?.failJob) throw new Error("job insert failed");
    return {};
  });
  const transaction = {
    report: { create: reportData },
    classificationJob: { create: jobData },
  };
  const client = {
    ...transaction,
    $transaction: async <T>(
      callback: (tx: typeof transaction) => Promise<T>,
    ) => {
      events.push("begin-transaction");
      try {
        const result = await callback(transaction);
        events.push("commit-transaction");
        return result;
      } catch (error) {
        events.push("rollback-transaction");
        throw error;
      }
    },
  };
  return {
    events,
    reportData,
    jobData,
    client: client as unknown as PrismaReportsClient,
  };
}

describe("Prisma report persistence boundary", () => {
  it("inserts the report and queued job inside one transaction", async () => {
    const database = fakeDatabase();
    const repository = new PrismaReportRepository(async () => database.client);

    const record = await repository.createWithQueuedJob(newReport);

    expect(database.events).toEqual([
      "begin-transaction",
      "insert-report",
      "insert-queued-job",
      "commit-transaction",
    ]);
    expect(database.jobData).toHaveBeenCalledWith({
      data: { reportId: record.id, status: "queued" },
    });
    expect(record.classificationStatus).toBe("queued");
    expect(database.reportData.mock.calls[0]?.[0].data).not.toHaveProperty(
      "photoBytes",
    );
  });

  it("rolls the transaction back if durable queue insertion fails", async () => {
    const database = fakeDatabase({ failJob: true });
    const repository = new PrismaReportRepository(async () => database.client);

    await expect(repository.createWithQueuedJob(newReport)).rejects.toThrow(
      "job insert failed",
    );
    expect(database.events).toEqual([
      "begin-transaction",
      "insert-report",
      "insert-queued-job",
      "rollback-transaction",
    ]);
  });

  it("scopes list and detail repository predicates to the reporter", async () => {
    const findMany = vi.fn(async (args: object) => {
      void args;
      return [];
    });
    const findFirst = vi.fn(async (args: object) => {
      void args;
      return null;
    });
    const client = {
      report: {
        findMany,
        findFirst,
        findUnique: vi.fn(async () => null),
      },
      classificationJob: {},
      $transaction: vi.fn(),
    } as unknown as PrismaReportsClient;
    const repository = new PrismaReportRepository(async () => client);

    await repository.listOwned(REPORTER_A, 21, null);
    await repository.findOwned(
      REPORTER_A,
      "65b546ba-1332-49df-8d85-4e3cfdc1a2e2",
    );

    expect(findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { reporterId: REPORTER_A },
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: 21,
    });
    expect(findFirst.mock.calls[0]?.[0]).toMatchObject({
      where: {
        id: "65b546ba-1332-49df-8d85-4e3cfdc1a2e2",
        reporterId: REPORTER_A,
      },
    });
  });
});
