ALTER TABLE "landing"
ADD COLUMN "idempotencyKey" TEXT NOT NULL,
ADD COLUMN "requestHash" TEXT NOT NULL;

CREATE UNIQUE INDEX "landing_recorderId_idempotencyKey_key"
ON "landing"("recorderId", "idempotencyKey");
