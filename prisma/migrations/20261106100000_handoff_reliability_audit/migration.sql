ALTER TABLE "environmental_survey"
  ADD COLUMN "idempotencyKey" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  ADD COLUMN "requestHash" TEXT NOT NULL DEFAULT '';

UPDATE "environmental_survey"
SET "requestHash" = 'legacy:' || "id"
WHERE "requestHash" = '';

ALTER TABLE "environmental_survey"
  ALTER COLUMN "idempotencyKey" DROP DEFAULT,
  ALTER COLUMN "requestHash" DROP DEFAULT;

CREATE UNIQUE INDEX "environmental_survey_uploaderId_idempotencyKey_key"
  ON "environmental_survey"("uploaderId", "idempotencyKey");

ALTER TABLE "landing_batch"
  ADD COLUMN "isCurrent" BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE "landing_review_event" (
  "id" TEXT NOT NULL,
  "landingId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "fromStatus" TEXT NOT NULL,
  "toStatus" TEXT NOT NULL,
  "revision" INTEGER NOT NULL,
  "reason" TEXT,
  "beforeSnapshot" JSONB,
  "afterSnapshot" JSONB,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "landing_review_event_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "landing_review_event_landingId_fkey"
    FOREIGN KEY ("landingId") REFERENCES "landing"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "landing_review_event_actorId_fkey"
    FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "landing_review_event_landingId_createdAt_idx"
  ON "landing_review_event"("landingId", "createdAt" DESC);
