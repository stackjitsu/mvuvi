import { readMlWorkerConfig } from "@/server/ml-adapter/config";
import type { PhotoInput } from "./types";

export type ClaimedClassificationJob = {
  jobId: string;
  reportId: string;
  /** Monotonic number across the job's entire attempt history. */
  attemptNumber: number;
  /** Attempt number within the current retry budget, starting at 1 after a manual retry. */
  attemptInBudget: number;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
};

export type ClassificationOutcome = "completed" | "needs_review" | "no_match";

export type ClassificationCompletion = {
  outcome: ClassificationOutcome;
  /** Full v1 response persisted verbatim for later review. */
  result: unknown;
  contractVersion: string;
  modelId: string;
  modelVersion: string;
  durationMs: number;
};

export type ClassificationFailure = {
  code: string;
  message: string;
  retryable: boolean;
  durationMs: number;
  /** When set, the job returns to the queue instead of failing permanently. */
  retryAt: Date | null;
};

export interface ClassificationJobStore {
  claimNext(now: Date): Promise<ClaimedClassificationJob | null>;
  complete(
    jobId: string,
    attemptNumber: number,
    attemptInBudget: number,
    completion: ClassificationCompletion,
    finishedAt: Date,
  ): Promise<void>;
  fail(
    jobId: string,
    attemptNumber: number,
    attemptInBudget: number,
    failure: ClassificationFailure,
    finishedAt: Date,
  ): Promise<void>;
  requeueFailed(reportId: string): Promise<boolean>;
}

type JobDelegate = {
  findMany(args: object): Promise<unknown[]>;
  updateMany(args: object): Promise<{ count: number }>;
};

type AttemptDelegate = {
  create(args: object): Promise<unknown>;
  findFirst(args: object): Promise<unknown>;
  updateMany(args: object): Promise<{ count: number }>;
};

type ReportDelegate = {
  findUnique(args: object): Promise<unknown>;
};

type PrismaTransaction = {
  classificationJob: JobDelegate;
  classificationAttempt: AttemptDelegate;
  report: ReportDelegate;
};

export type PrismaClassificationClient = PrismaTransaction & {
  $transaction<T>(
    callback: (transaction: PrismaTransaction) => Promise<T>,
  ): Promise<T>;
};

type CandidateJob = {
  id: string;
  reportId: string;
  attempts: number;
};

/**
 * Marks the attempt row of a worker that died between claiming a job and
 * calling `complete` or `fail`. Its `finishedAt` stays null; the code records
 * why the attempt never finished.
 */
const INTERRUPTED_ATTEMPT_CODE = "CLAIM_LEASE_EXPIRED";
const INTERRUPTED_ATTEMPT_MESSAGE =
  "The processing claim lease expired before this attempt finished; the job was requeued.";

type ClaimedReport = {
  id: string;
  photoStorageKey: string;
  photoMediaType: PhotoInput["mediaType"];
};

export class PrismaClassificationJobStore implements ClassificationJobStore {
  constructor(
    private readonly clientProvider: () => Promise<PrismaClassificationClient> = loadPrismaClassificationClient,
    private readonly claimLeaseMs: number = readMlWorkerConfig().claimLeaseMs,
  ) {}

  private async database(): Promise<PrismaClassificationClient> {
    return this.clientProvider();
  }

  async claimNext(now: Date): Promise<ClaimedClassificationJob | null> {
    const database = await this.database();
    return database.$transaction(async (transaction) => {
      const cutoff = new Date(now.getTime() - this.claimLeaseMs);

      // A worker that dies after `claimNext` leaves its job on "processing"
      // with `attemptStartedAt` set at claim time, so no worker would ever
      // claim it again. Claims older than the lease are treated as
      // interrupted: the open attempt row is marked first (while its job
      // still reads as "processing"), then the job returns to "queued".
      // Both updates re-run the same stale-claim predicate instead of a
      // captured id list, so racing workers only double-write equivalent
      // values and a re-claim in between never matches. `attempts` stays as
      // it was, keeping the retry budget and the `attempts == attemptInBudget`
      // completion fence for the interrupted claim intact; job-level
      // `lastError*` fields keep describing the last persisted failure.
      await transaction.classificationAttempt.updateMany({
        where: {
          finishedAt: null,
          job: {
            status: "processing",
            attempts: { gt: 0 },
            attemptStartedAt: { lt: cutoff },
          },
        },
        data: {
          errorCode: INTERRUPTED_ATTEMPT_CODE,
          errorMessage: INTERRUPTED_ATTEMPT_MESSAGE,
        },
      });
      await transaction.classificationJob.updateMany({
        where: {
          status: "processing",
          attempts: { gt: 0 },
          attemptStartedAt: { lt: cutoff },
        },
        data: {
          status: "queued",
          attemptStartedAt: null,
          nextAttemptAt: null,
          completedAt: null,
        },
      });

      const candidates = (await transaction.classificationJob.findMany({
        where: {
          status: "queued",
          OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: 10,
        select: { id: true, reportId: true, attempts: true },
      })) as CandidateJob[];

      for (const candidate of candidates) {
        const claimed = await transaction.classificationJob.updateMany({
          where: { id: candidate.id, status: "queued" },
          data: {
            status: "processing",
            attempts: { increment: 1 },
            attemptStartedAt: now,
            nextAttemptAt: null,
          },
        });
        if (claimed.count !== 1) continue;

        // Attempt history survives manual retries, while `attempts` restarts as
        // the retry budget. Keep attempt numbers monotonic so preserved rows do
        // not collide on the (jobId, attemptNumber) unique constraint.
        const latestAttempt =
          (await transaction.classificationAttempt.findFirst({
            where: { jobId: candidate.id },
            orderBy: { attemptNumber: "desc" },
            select: { attemptNumber: true },
          })) as { attemptNumber: number } | null;
        const attemptNumber = (latestAttempt?.attemptNumber ?? 0) + 1;
        const attemptInBudget = candidate.attempts + 1;
        await transaction.classificationAttempt.create({
          data: {
            jobId: candidate.id,
            attemptNumber,
            startedAt: now,
          },
        });

        const report = (await transaction.report.findUnique({
          where: { id: candidate.reportId },
          select: {
            id: true,
            photoStorageKey: true,
            photoMediaType: true,
          },
        })) as ClaimedReport | null;
        if (!report) {
          throw new Error(
            `Classification job ${candidate.id} references a missing report.`,
          );
        }

        return {
          jobId: candidate.id,
          reportId: candidate.reportId,
          attemptNumber,
          attemptInBudget,
          photoStorageKey: report.photoStorageKey,
          photoMediaType: report.photoMediaType,
        };
      }

      return null;
    });
  }

  async complete(
    jobId: string,
    attemptNumber: number,
    attemptInBudget: number,
    completion: ClassificationCompletion,
    finishedAt: Date,
  ): Promise<void> {
    const database = await this.database();
    await database.$transaction(async (transaction) => {
      // Fencing: `attempts == attemptInBudget` rejects any other claim, and
      // `status == "processing"` rejects a claim whose lease expired and whose
      // job was requeued before it could finalize. A recovered job keeps its
      // `attempts` value, so both guards together mean a stale claim can never
      // overwrite a requeued or re-claimed job. The attempt row is stamped
      // only when the job fence matched, so a rejected claim leaves the
      // interrupted attempt marking intact.
      const finalized = await transaction.classificationJob.updateMany({
        where: { id: jobId, attempts: attemptInBudget, status: "processing" },
        data: {
          status:
            completion.outcome === "needs_review"
              ? "needs_review"
              : "result_ready",
          result: completion.result,
          completedAt: finishedAt,
          attemptStartedAt: null,
          nextAttemptAt: null,
          lastErrorCode: null,
          lastErrorMessage: null,
          lastErrorRetryable: null,
        },
      });
      if (finalized.count !== 1) return;
      await transaction.classificationAttempt.updateMany({
        where: { jobId, attemptNumber },
        data: {
          finishedAt,
          outcome: completion.outcome,
          durationMs: completion.durationMs,
          contractVersion: completion.contractVersion,
          modelId: completion.modelId,
          modelVersion: completion.modelVersion,
          result: completion.result,
          retryable: null,
          errorCode: null,
          errorMessage: null,
        },
      });
    });
  }

  async fail(
    jobId: string,
    attemptNumber: number,
    attemptInBudget: number,
    failure: ClassificationFailure,
    finishedAt: Date,
  ): Promise<void> {
    const database = await this.database();
    await database.$transaction(async (transaction) => {
      // Same fence as `complete`: only the claim that owns the current budget
      // counter and still holds the "processing" status may record its result.
      // The attempt row is stamped only when the job fence matched, so a
      // rejected stale claim leaves the interrupted attempt marking intact.
      const recorded = await transaction.classificationJob.updateMany({
        where: { id: jobId, attempts: attemptInBudget, status: "processing" },
        data: {
          status: failure.retryAt ? "queued" : "failed",
          attemptStartedAt: null,
          nextAttemptAt: failure.retryAt,
          completedAt: failure.retryAt ? null : finishedAt,
          lastErrorCode: failure.code,
          lastErrorMessage: failure.message,
          lastErrorRetryable: failure.retryable,
        },
      });
      if (recorded.count !== 1) return;
      await transaction.classificationAttempt.updateMany({
        where: { jobId, attemptNumber },
        data: {
          finishedAt,
          outcome: "failed",
          errorCode: failure.code,
          errorMessage: failure.message,
          retryable: failure.retryable,
          durationMs: failure.durationMs,
        },
      });
    });
  }

  async requeueFailed(reportId: string): Promise<boolean> {
    const database = await this.database();
    const updated = await database.classificationJob.updateMany({
      where: { reportId, status: "failed" },
      data: {
        status: "queued",
        attempts: 0,
        attemptStartedAt: null,
        nextAttemptAt: null,
        completedAt: null,
        lastErrorCode: null,
        lastErrorMessage: null,
        lastErrorRetryable: null,
      },
    });
    return updated.count === 1;
  }
}

async function loadPrismaClassificationClient(): Promise<PrismaClassificationClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaClassificationClient;
}
