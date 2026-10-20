import type { ClassificationSuggestion, PhotoInput } from "../reports/types";
import {
  MAX_AUTOMATIC_ATTEMPTS,
  MAX_MANUAL_RETRIES,
  type ClassificationFailureCode,
} from "./policy";

export type ClassificationClaim = {
  jobId: string;
  reportId: string;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
  photoSha256: string;
  attemptNumber: number;
  cycleAttempt: number;
  leaseToken: string;
  requestId: string;
};

export type ClassificationCompletion =
  | { kind: "result_ready"; suggestion: ClassificationSuggestion }
  | { kind: "needs_review"; suggestion: ClassificationSuggestion }
  | { kind: "invalid_input"; failureCode: ClassificationFailureCode }
  | { kind: "permanent_error"; failureCode: ClassificationFailureCode }
  | {
      kind: "transient_error";
      failureCode: ClassificationFailureCode;
      retryAt: Date | null;
    };

export interface ClassificationJobRepository {
  claimNext(input: {
    now: Date;
    leaseExpiresAt: Date;
    leaseToken: string;
    requestId: string;
  }): Promise<ClassificationClaim | null>;
  completeAttempt(input: {
    claim: ClassificationClaim;
    completion: ClassificationCompletion;
    now: Date;
  }): Promise<boolean>;
  requestManualRetry(reportId: string, now: Date): Promise<boolean>;
}

type Delegate = {
  create(args: object): Promise<unknown>;
  findFirst(args: object): Promise<unknown>;
  findUnique(args: object): Promise<unknown>;
  updateMany(args: object): Promise<{ count: number }>;
};

type ClassificationTransaction = {
  classificationJob: Delegate;
  classificationAttemptEvent: Pick<Delegate, "create">;
  report: Pick<Delegate, "findUnique">;
};

export type PrismaClassificationClient = ClassificationTransaction & {
  $transaction<T>(
    callback: (transaction: ClassificationTransaction) => Promise<T>,
  ): Promise<T>;
};

type DatabaseJob = {
  id: string;
  reportId: string;
  status: "queued" | "processing" | "result_ready" | "needs_review" | "failed";
  attempts: number;
  cycleAttempts: number;
  manualRetryCount: number;
  leaseToken: string | null;
};

type DatabaseReportPhoto = {
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
  photoSha256: string;
};

export class PrismaClassificationJobRepository implements ClassificationJobRepository {
  constructor(
    private readonly clientProvider: () => Promise<PrismaClassificationClient> = loadPrismaClassificationClient,
  ) {}

  async claimNext(input: {
    now: Date;
    leaseExpiresAt: Date;
    leaseToken: string;
    requestId: string;
  }): Promise<ClassificationClaim | null> {
    const database = await this.clientProvider();
    const result = await database.$transaction(async (transaction) => {
      const candidate = (await transaction.classificationJob.findFirst({
        where: {
          OR: [
            {
              status: "queued",
              OR: [
                { nextAttemptAt: null },
                { nextAttemptAt: { lte: input.now } },
              ],
            },
            {
              status: "processing",
              leaseExpiresAt: { lte: input.now },
            },
          ],
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })) as DatabaseJob | null;
      if (!candidate) return { claim: null, collision: false };

      if (
        candidate.status === "processing" &&
        candidate.cycleAttempts >= MAX_AUTOMATIC_ATTEMPTS
      ) {
        const expired = await transaction.classificationJob.updateMany({
          where: {
            id: candidate.id,
            status: "processing",
            attempts: candidate.attempts,
            cycleAttempts: candidate.cycleAttempts,
            leaseToken: candidate.leaseToken,
            leaseExpiresAt: { lte: input.now },
          },
          data: {
            status: "failed",
            failureCode: "classification_transient_failure",
            lastFailureRetryable: true,
            leaseToken: null,
            leaseExpiresAt: null,
            nextAttemptAt: null,
            updatedAt: input.now,
          },
        });
        if (expired.count !== 1) return { claim: null, collision: true };
        await transaction.classificationAttemptEvent.create({
          data: {
            classificationJobId: candidate.id,
            attemptNumber: candidate.attempts,
            leaseToken: candidate.leaseToken,
            kind: "lease_expired",
            occurredAt: input.now,
          },
        });
        await transaction.classificationAttemptEvent.create({
          data: {
            classificationJobId: candidate.id,
            attemptNumber: candidate.attempts,
            leaseToken: candidate.leaseToken,
            kind: "transient_error",
            failureCode: "classification_transient_failure",
            occurredAt: input.now,
          },
        });
        return { claim: null, collision: false };
      }

      const claimWhere = {
        id: candidate.id,
        status: candidate.status,
        attempts: candidate.attempts,
        ...(candidate.status === "processing"
          ? {
              leaseToken: candidate.leaseToken,
              leaseExpiresAt: { lte: input.now },
            }
          : {
              OR: [
                { nextAttemptAt: null },
                { nextAttemptAt: { lte: input.now } },
              ],
            }),
      };
      const updated = await transaction.classificationJob.updateMany({
        where: claimWhere,
        data: {
          status: "processing",
          attempts: { increment: 1 },
          cycleAttempts: { increment: 1 },
          leaseToken: input.leaseToken,
          leaseExpiresAt: input.leaseExpiresAt,
          nextAttemptAt: null,
          failureCode: null,
          lastFailureRetryable: false,
          updatedAt: input.now,
        },
      });
      if (updated.count !== 1) return { claim: null, collision: true };

      if (candidate.status === "processing") {
        await transaction.classificationAttemptEvent.create({
          data: {
            classificationJobId: candidate.id,
            attemptNumber: candidate.attempts,
            leaseToken: candidate.leaseToken,
            kind: "lease_expired",
            occurredAt: input.now,
          },
        });
      }
      const attemptNumber = candidate.attempts + 1;
      await transaction.classificationAttemptEvent.create({
        data: {
          classificationJobId: candidate.id,
          attemptNumber,
          leaseToken: input.leaseToken,
          requestId: input.requestId,
          kind: "started",
          occurredAt: input.now,
        },
      });

      const photo = (await transaction.report.findUnique({
        where: { id: candidate.reportId },
        select: {
          photoStorageKey: true,
          photoMediaType: true,
          photoSha256: true,
        },
      })) as DatabaseReportPhoto | null;
      if (!photo) throw new Error("Classification job report is missing.");

      return {
        collision: false,
        claim: {
          jobId: candidate.id,
          reportId: candidate.reportId,
          ...photo,
          attemptNumber,
          cycleAttempt: candidate.cycleAttempts + 1,
          leaseToken: input.leaseToken,
          requestId: input.requestId,
        } satisfies ClassificationClaim,
      };
    });
    // A lost compare-and-set means another worker won the candidate. Yield
    // instead of spinning in interactive transactions; the next poll can
    // safely claim another eligible row.
    if (result.collision) return null;
    return result.claim;
  }

  async completeAttempt(input: {
    claim: ClassificationClaim;
    completion: ClassificationCompletion;
    now: Date;
  }): Promise<boolean> {
    const database = await this.clientProvider();
    return database.$transaction(async (transaction) => {
      const { claim, completion, now } = input;
      const data = completionData(completion);
      const updated = await transaction.classificationJob.updateMany({
        where: {
          id: claim.jobId,
          status: "processing",
          leaseToken: claim.leaseToken,
          leaseExpiresAt: { gt: now },
        },
        data: { ...data.update, updatedAt: now },
      });
      await transaction.classificationAttemptEvent.create({
        data: {
          classificationJobId: claim.jobId,
          attemptNumber: claim.attemptNumber,
          leaseToken: claim.leaseToken,
          requestId: claim.requestId,
          kind:
            updated.count === 1 ? data.eventKind : "stale_completion_ignored",
          ...(updated.count === 1 && data.failureCode
            ? { failureCode: data.failureCode }
            : {}),
          ...(updated.count === 1 && data.suggestion
            ? { suggestion: data.suggestion }
            : {}),
          occurredAt: now,
        },
      });
      return updated.count === 1;
    });
  }

  async requestManualRetry(reportId: string, now: Date): Promise<boolean> {
    const database = await this.clientProvider();
    return database.$transaction(async (transaction) => {
      const job = (await transaction.classificationJob.findFirst({
        where: { reportId },
        select: {
          id: true,
          status: true,
          lastFailureRetryable: true,
          manualRetryCount: true,
        },
      })) as {
        id: string;
        status: DatabaseJob["status"];
        lastFailureRetryable: boolean;
        manualRetryCount: number;
      } | null;
      if (!job) return false;
      if (job.status === "queued" || job.status === "processing") return true;
      if (
        job.status !== "failed" ||
        !job.lastFailureRetryable ||
        job.manualRetryCount >= MAX_MANUAL_RETRIES
      ) {
        return false;
      }

      const updated = await transaction.classificationJob.updateMany({
        where: {
          id: job.id,
          status: "failed",
          lastFailureRetryable: true,
          manualRetryCount: job.manualRetryCount,
        },
        data: {
          status: "queued",
          cycleAttempts: 0,
          manualRetryCount: { increment: 1 },
          leaseToken: null,
          leaseExpiresAt: null,
          nextAttemptAt: now,
          failureCode: null,
          lastFailureRetryable: false,
          updatedAt: now,
        },
      });
      if (updated.count === 1) return true;

      const current = (await transaction.classificationJob.findUnique({
        where: { id: job.id },
        select: { status: true },
      })) as { status: DatabaseJob["status"] } | null;
      return current?.status === "queued" || current?.status === "processing";
    });
  }
}

function completionData(completion: ClassificationCompletion) {
  if (
    completion.kind === "result_ready" ||
    completion.kind === "needs_review"
  ) {
    return {
      eventKind: completion.kind,
      suggestion: completion.suggestion,
      update: {
        status: completion.kind,
        suggestion: completion.suggestion,
        failureCode: null,
        lastFailureRetryable: false,
        leaseToken: null,
        leaseExpiresAt: null,
        nextAttemptAt: null,
      },
    };
  }
  if (completion.kind === "transient_error") {
    return {
      eventKind: completion.kind,
      failureCode: completion.failureCode,
      update: {
        status: completion.retryAt ? "queued" : "failed",
        failureCode: completion.failureCode,
        lastFailureRetryable: true,
        leaseToken: null,
        leaseExpiresAt: null,
        nextAttemptAt: completion.retryAt ?? null,
      },
    };
  }
  return {
    eventKind: completion.kind,
    failureCode: completion.failureCode,
    update: {
      status: "failed",
      failureCode: completion.failureCode,
      lastFailureRetryable: false,
      leaseToken: null,
      leaseExpiresAt: null,
      nextAttemptAt: null,
    },
  };
}

async function loadPrismaClassificationClient(): Promise<PrismaClassificationClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaClassificationClient;
}
