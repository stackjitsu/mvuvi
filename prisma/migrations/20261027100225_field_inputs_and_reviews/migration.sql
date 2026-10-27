-- CreateEnum
CREATE TYPE "ReviewDecision" AS ENUM ('verified', 'rejected');

-- CreateTable
CREATE TABLE "report_review" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "decision" "ReviewDecision" NOT NULL,
    "humanClassification" TEXT,
    "reason" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_observation" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "observedAt" TIMESTAMPTZ(3) NOT NULL,
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "description" TEXT,
    "speciesName" TEXT,
    "severity" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "locationSource" TEXT NOT NULL DEFAULT 'manual_entry',
    "locationAccuracyMeters" DOUBLE PRECISION,
    "photoStorageKey" TEXT,
    "photoMediaType" TEXT,
    "photoSha256" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,

    CONSTRAINT "field_observation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catch_record" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "speciesName" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "totalValueCents" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "fishingArea" TEXT,
    "notes" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "locationSource" TEXT,
    "locationAccuracyMeters" DOUBLE PRECISION,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,

    CONSTRAINT "catch_record_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_review_reportId_createdAt_idx" ON "report_review"("reportId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "report_review_reviewerId_createdAt_idx" ON "report_review"("reviewerId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "report_review_reviewerId_idempotencyKey_key" ON "report_review"("reviewerId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "field_observation_photoStorageKey_key" ON "field_observation"("photoStorageKey");

-- CreateIndex
CREATE INDEX "field_observation_reporterId_submittedAt_id_idx" ON "field_observation"("reporterId", "submittedAt" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "field_observation_reporterId_idempotencyKey_key" ON "field_observation"("reporterId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "catch_record_reporterId_occurredAt_id_idx" ON "catch_record"("reporterId", "occurredAt" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "catch_record_reporterId_idempotencyKey_key" ON "catch_record"("reporterId", "idempotencyKey");

-- AddForeignKey
ALTER TABLE "report_review" ADD CONSTRAINT "report_review_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_review" ADD CONSTRAINT "report_review_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_observation" ADD CONSTRAINT "field_observation_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catch_record" ADD CONSTRAINT "catch_record_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
