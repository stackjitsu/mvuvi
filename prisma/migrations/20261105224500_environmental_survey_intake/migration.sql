CREATE TABLE "environmental_survey" (
  "id" TEXT NOT NULL,
  "siteId" TEXT NOT NULL,
  "surveyReference" TEXT NOT NULL,
  "uploaderId" TEXT NOT NULL,
  "originalStorageKey" TEXT NOT NULL,
  "mediaType" TEXT NOT NULL,
  "sha256" TEXT NOT NULL,
  "capturedAt" TIMESTAMPTZ(3),
  "cameraLatitude" DOUBLE PRECISION,
  "cameraLongitude" DOUBLE PRECISION,
  "observationLatitude" DOUBLE PRECISION,
  "observationLongitude" DOUBLE PRECISION,
  "observationPositionStatus" TEXT NOT NULL DEFAULT 'unknown',
  "observationAccuracyMeters" DOUBLE PRECISION,
  "reviewStatus" TEXT NOT NULL DEFAULT 'pending',
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMPTZ(3),
  "reviewSummary" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "environmental_survey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "environmental_survey_originalStorageKey_key" ON "environmental_survey"("originalStorageKey");
CREATE INDEX "environmental_survey_siteId_createdAt_idx" ON "environmental_survey"("siteId", "createdAt" DESC);
CREATE INDEX "environmental_survey_uploaderId_createdAt_idx" ON "environmental_survey"("uploaderId", "createdAt" DESC);
ALTER TABLE "environmental_survey" ADD CONSTRAINT "environmental_survey_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "environmental_survey" ADD CONSTRAINT "environmental_survey_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "environmental_survey" ADD CONSTRAINT "environmental_survey_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
