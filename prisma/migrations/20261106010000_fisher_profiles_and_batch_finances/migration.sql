CREATE TABLE "fisher_profile" (
  "userId" TEXT NOT NULL,
  "bmuName" TEXT,
  "bmuMemberReference" TEXT,
  "kefsFisherReference" TEXT,
  "fishingLicenceReference" TEXT,
  "fishingLicenceValidUntil" DATE,
  "vesselRegistrationReference" TEXT,
  "vesselType" TEXT,
  "vesselLengthM" DECIMAL(8,2),
  "vesselOwnershipReference" TEXT,
  "defaultGearType" TEXT,
  "defaultGearCount" INTEGER,
  "source" TEXT NOT NULL DEFAULT 'self_reported',
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "fisher_profile_pkey" PRIMARY KEY ("userId")
);
ALTER TABLE "fisher_profile" ADD CONSTRAINT "fisher_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "landing_participant"
ADD COLUMN "bmuMemberReference" TEXT,
ADD COLUMN "kefsFisherReference" TEXT,
ADD COLUMN "fishingLicenceReference" TEXT,
ADD COLUMN "fishingLicenceState" TEXT NOT NULL DEFAULT 'unknown',
ADD COLUMN "fishingLicenceValidUntil" DATE,
ADD COLUMN "profileSource" TEXT NOT NULL DEFAULT 'local_entry',
ADD COLUMN "profileCheckedAt" TIMESTAMPTZ(3),
ADD COLUMN "defaultVesselType" TEXT,
ADD COLUMN "defaultVesselLengthM" DECIMAL(8,2),
ADD COLUMN "defaultVesselRegistrationRef" TEXT,
ADD COLUMN "defaultVesselOwnershipReference" TEXT;

ALTER TABLE "landing" ADD COLUMN "vesselOwnershipReference" TEXT;

ALTER TABLE "landing_batch"
ADD COLUMN "saleAmountCents" BIGINT,
ADD COLUMN "saleStatus" TEXT NOT NULL DEFAULT 'unknown',
ADD COLUMN "costsComplete" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "landing_batch_cost" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "amountCents" BIGINT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "note" TEXT,
  "recordedById" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "landing_batch_cost_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "landing_batch_cost_batchId_createdAt_idx" ON "landing_batch_cost"("batchId", "createdAt");
ALTER TABLE "landing_batch_cost" ADD CONSTRAINT "landing_batch_cost_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "landing_batch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "landing_batch_cost" ADD CONSTRAINT "landing_batch_cost_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
