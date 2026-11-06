CREATE TABLE "environmental_referral" (
  "id" TEXT NOT NULL,
  "surveyId" TEXT NOT NULL,
  "preparedById" TEXT NOT NULL,
  "recipientCategory" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'prepared',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "environmental_referral_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "environmental_referral_surveyId_key" ON "environmental_referral"("surveyId");
CREATE INDEX "environmental_referral_preparedById_createdAt_idx" ON "environmental_referral"("preparedById", "createdAt" DESC);
ALTER TABLE "environmental_referral" ADD CONSTRAINT "environmental_referral_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "environmental_survey"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "environmental_referral" ADD CONSTRAINT "environmental_referral_preparedById_fkey" FOREIGN KEY ("preparedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
