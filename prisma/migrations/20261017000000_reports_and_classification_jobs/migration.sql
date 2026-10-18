CREATE TYPE "ClassificationJobStatus" AS ENUM (
    'queued',
    'processing',
    'result_ready',
    'needs_review',
    'failed'
);

CREATE TABLE "report" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "observedAt" TIMESTAMPTZ(3) NOT NULL,
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "description" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "correctionOfId" TEXT,
    "photoStorageKey" TEXT NOT NULL,
    "photoMediaType" TEXT NOT NULL,
    "photoSha256" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "classification_job" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "status" "ClassificationJobStatus" NOT NULL DEFAULT 'queued',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "classification_job_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "report_photoStorageKey_key" ON "report"("photoStorageKey");
CREATE UNIQUE INDEX "report_reporterId_idempotencyKey_key" ON "report"("reporterId", "idempotencyKey");
CREATE INDEX "report_reporterId_submittedAt_id_idx" ON "report"("reporterId", "submittedAt" DESC, "id" DESC);
CREATE INDEX "report_correctionOfId_idx" ON "report"("correctionOfId");
CREATE UNIQUE INDEX "classification_job_reportId_key" ON "classification_job"("reportId");
CREATE INDEX "classification_job_status_createdAt_idx" ON "classification_job"("status", "createdAt");

ALTER TABLE "report"
ADD CONSTRAINT "report_reporterId_fkey"
FOREIGN KEY ("reporterId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "report"
ADD CONSTRAINT "report_correctionOfId_fkey"
FOREIGN KEY ("correctionOfId") REFERENCES "report"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "classification_job"
ADD CONSTRAINT "classification_job_reportId_fkey"
FOREIGN KEY ("reportId") REFERENCES "report"("id") ON DELETE CASCADE ON UPDATE CASCADE;
