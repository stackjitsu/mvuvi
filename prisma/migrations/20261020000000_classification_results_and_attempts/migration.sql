-- Additive classification lifecycle fields and per-attempt evidence.
ALTER TABLE "classification_job"
    ADD COLUMN "attemptStartedAt" TIMESTAMP(3) WITH TIME ZONE,
    ADD COLUMN "nextAttemptAt" TIMESTAMP(3) WITH TIME ZONE,
    ADD COLUMN "completedAt" TIMESTAMP(3) WITH TIME ZONE,
    ADD COLUMN "result" JSONB,
    ADD COLUMN "lastErrorCode" TEXT,
    ADD COLUMN "lastErrorMessage" TEXT,
    ADD COLUMN "lastErrorRetryable" BOOLEAN;

CREATE INDEX "classification_job_status_nextAttemptAt_idx"
    ON "classification_job"("status", "nextAttemptAt");

CREATE TABLE "classification_attempt" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) WITH TIME ZONE NOT NULL,
    "finishedAt" TIMESTAMP(3) WITH TIME ZONE,
    "outcome" TEXT,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "retryable" BOOLEAN,
    "durationMs" INTEGER,
    "contractVersion" TEXT,
    "modelId" TEXT,
    "modelVersion" TEXT,
    "result" JSONB,

    CONSTRAINT "classification_attempt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "classification_attempt_jobId_attemptNumber_key"
    ON "classification_attempt"("jobId", "attemptNumber");

CREATE INDEX "classification_attempt_jobId_startedAt_idx"
    ON "classification_attempt"("jobId", "startedAt");

ALTER TABLE "classification_attempt"
    ADD CONSTRAINT "classification_attempt_jobId_fkey"
    FOREIGN KEY ("jobId") REFERENCES "classification_job"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
