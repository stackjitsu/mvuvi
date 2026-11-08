-- CreateTable
CREATE TABLE "environmental_referral_event" (
  "id" TEXT NOT NULL,
  "referralId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "fromStatus" TEXT NOT NULL,
  "toStatus" TEXT NOT NULL,
  "note" TEXT,
  "actorId" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "environmental_referral_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "environmental_referral_event_referralId_createdAt_idx" ON "environmental_referral_event"("referralId", "createdAt");

-- AddForeignKey
ALTER TABLE "environmental_referral_event" ADD CONSTRAINT "environmental_referral_event_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "environmental_referral"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_referral_event" ADD CONSTRAINT "environmental_referral_event_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
