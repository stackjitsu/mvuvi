import type {
  ClassificationJobStore,
  ClaimedClassificationJob,
} from "@/server/application/reports/classification-jobs";
import type { PhotoStorage } from "@/server/application/reports/photo-storage";
import type { MlClassificationClient } from "@/server/ml-adapter/contract";
import { MlServiceError, isMlServiceError } from "@/server/ml-adapter/errors";
import { decideFailure } from "@/server/ml-adapter/retry";
import type { MlWorkerConfig } from "@/server/ml-adapter/config";

export type WorkerLogger = {
  info(message: string): void;
  warn(message: string): void;
  error(message: string, error?: unknown): void;
};

export type ClassificationWorkerDependencies = {
  client: MlClassificationClient;
  store: ClassificationJobStore;
  photoStorage: Pick<PhotoStorage, "read">;
  config: MlWorkerConfig;
  logger?: WorkerLogger;
  now?: () => Date;
};

const consoleLogger: WorkerLogger = {
  info: (message) => console.info(message),
  warn: (message) => console.warn(message),
  error: (message, error) => console.error(message, error),
};

/**
 * Claims and processes at most one durable classification job.
 * Returns false when the queue is empty.
 */
export async function processNextClassificationJob(
  dependencies: ClassificationWorkerDependencies,
): Promise<boolean> {
  const now = dependencies.now ?? (() => new Date());
  const logger = dependencies.logger ?? consoleLogger;
  const claimed = await dependencies.store.claimNext(now());
  if (!claimed) return false;

  const startedAt = now();
  logger.info(
    `classification.start job=${claimed.jobId} report=${claimed.reportId} attempt=${claimed.attemptNumber}`,
  );

  try {
    let photo;
    try {
      photo = await dependencies.photoStorage.read(claimed.photoStorageKey);
    } catch (error) {
      throw new MlServiceError(
        "PHOTO_UNAVAILABLE",
        "The stored report photo could not be read.",
        { retryable: false, cause: error },
      );
    }
    if (!photo) {
      throw new MlServiceError(
        "PHOTO_UNAVAILABLE",
        "The stored report photo is missing.",
        { retryable: false },
      );
    }
    if (photo.mediaType !== claimed.photoMediaType) {
      throw new MlServiceError(
        "PHOTO_UNAVAILABLE",
        "The stored report photo media type does not match its record.",
        { retryable: false },
      );
    }

    const result = await dependencies.client.classify({
      requestId: claimed.jobId,
      reportId: claimed.reportId,
      image: {
        bytes: photo.bytes,
        mediaType: photo.mediaType,
      },
    });

    const finishedAt = now();
    await dependencies.store.complete(
      claimed.jobId,
      claimed.attemptNumber,
      claimed.attemptInBudget,
      {
        outcome: result.outcome,
        result,
        contractVersion: result.contractVersion,
        modelId: result.model.id,
        modelVersion: result.model.version,
        durationMs: elapsedMs(startedAt, finishedAt),
      },
      finishedAt,
    );
    logger.info(
      `classification.complete job=${claimed.jobId} outcome=${result.outcome} model=${result.model.id}@${result.model.version}`,
    );
    return true;
  } catch (error) {
    await recordFailure(dependencies, claimed, startedAt, error, logger, now);
    return true;
  }
}

async function recordFailure(
  dependencies: ClassificationWorkerDependencies,
  claimed: ClaimedClassificationJob,
  startedAt: Date,
  error: unknown,
  logger: WorkerLogger,
  now: () => Date,
): Promise<void> {
  const failure = toMlServiceError(error);
  const finishedAt = now();
  const decision = decideFailure({
    attempts: claimed.attemptInBudget,
    maxAttempts: dependencies.config.maxAttempts,
    retryable: failure.retryable,
    now: finishedAt,
    retryBaseDelayMs: dependencies.config.retryBaseDelayMs,
    retryMaxDelayMs: dependencies.config.retryMaxDelayMs,
  });

  try {
    await dependencies.store.fail(
      claimed.jobId,
      claimed.attemptNumber,
      claimed.attemptInBudget,
      {
        code: failure.code,
        message: failure.message,
        retryable: failure.retryable,
        durationMs: elapsedMs(startedAt, finishedAt),
        retryAt: decision.retryAt,
      },
      finishedAt,
    );
  } catch (persistenceError) {
    logger.error(
      `classification.persist_failure_failed job=${claimed.jobId}`,
      persistenceError,
    );
    throw persistenceError;
  }

  logger.warn(
    `classification.failed job=${claimed.jobId} attempt=${claimed.attemptNumber} code=${failure.code} retryable=${failure.retryable} retry=${decision.retryAt?.toISOString() ?? "none"}`,
  );
}

function toMlServiceError(error: unknown): MlServiceError {
  if (isMlServiceError(error)) return error;
  return new MlServiceError(
    "INTERNAL_ERROR",
    error instanceof Error ? error.message : "Unknown classification failure.",
    { retryable: true, cause: error },
  );
}

function elapsedMs(startedAt: Date, finishedAt: Date): number {
  return Math.max(0, finishedAt.getTime() - startedAt.getTime());
}

export function delay(
  milliseconds: number,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener("abort", finish, { once: true });

    function finish(): void {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    }
  });
}

export async function runClassificationWorker(
  dependencies: ClassificationWorkerDependencies,
  signal: AbortSignal,
): Promise<void> {
  const logger = dependencies.logger ?? consoleLogger;
  logger.info(
    `classification.worker.started mode=${dependencies.client.mode} pollMs=${dependencies.config.pollIntervalMs}`,
  );
  while (!signal.aborted) {
    let processed = false;
    try {
      processed = await processNextClassificationJob(dependencies);
    } catch (error) {
      logger.error("classification.worker.iteration_failed", error);
    }
    if (!processed) {
      await delay(dependencies.config.pollIntervalMs, signal);
    }
  }
  logger.info("classification.worker.stopped");
}
