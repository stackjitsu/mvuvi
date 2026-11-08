-- Official sequential record numbers shown to people instead of internal ids.
-- Existing rows are numbered in creation order, then each sequence continues
-- from the highest number.

-- AlterTable
ALTER TABLE "landing" ADD COLUMN "recordNumber" SERIAL NOT NULL;
ALTER TABLE "environmental_survey" ADD COLUMN "recordNumber" SERIAL NOT NULL;
ALTER TABLE "environmental_referral" ADD COLUMN "recordNumber" SERIAL NOT NULL;

-- Renumber existing rows by creation time
UPDATE "landing" AS t SET "recordNumber" = o.n
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS n FROM "landing") AS o
WHERE t."id" = o."id";
UPDATE "environmental_survey" AS t SET "recordNumber" = o.n
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS n FROM "environmental_survey") AS o
WHERE t."id" = o."id";
UPDATE "environmental_referral" AS t SET "recordNumber" = o.n
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS n FROM "environmental_referral") AS o
WHERE t."id" = o."id";

SELECT setval(pg_get_serial_sequence('"landing"', 'recordNumber'), COALESCE((SELECT MAX("recordNumber") FROM "landing"), 0) + 1, false);
SELECT setval(pg_get_serial_sequence('"environmental_survey"', 'recordNumber'), COALESCE((SELECT MAX("recordNumber") FROM "environmental_survey"), 0) + 1, false);
SELECT setval(pg_get_serial_sequence('"environmental_referral"', 'recordNumber'), COALESCE((SELECT MAX("recordNumber") FROM "environmental_referral"), 0) + 1, false);

-- CreateIndex
CREATE UNIQUE INDEX "landing_recordNumber_key" ON "landing"("recordNumber");
CREATE UNIQUE INDEX "environmental_survey_recordNumber_key" ON "environmental_survey"("recordNumber");
CREATE UNIQUE INDEX "environmental_referral_recordNumber_key" ON "environmental_referral"("recordNumber");

-- AlterTable: who last set a batch's sale status
ALTER TABLE "landing_batch" ADD COLUMN "saleStatusSetById" TEXT;
ALTER TABLE "landing_batch" ADD CONSTRAINT "landing_batch_saleStatusSetById_fkey" FOREIGN KEY ("saleStatusSetById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
