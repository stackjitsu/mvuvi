-- DropForeignKey
ALTER TABLE "report_review_state" DROP CONSTRAINT "report_review_state_reportId_currentClassificationEventId_fkey";

-- DropForeignKey
ALTER TABLE "report_review_state" DROP CONSTRAINT "report_review_state_reportId_currentDecisionEventId_fkey";

-- DropForeignKey
ALTER TABLE "review_event" DROP CONSTRAINT "review_event_legacyReviewId_fkey";

-- DropForeignKey
ALTER TABLE "review_event" DROP CONSTRAINT "review_event_reportId_assessedClassificationEventId_assess_fkey";

-- DropForeignKey
ALTER TABLE "review_event" DROP CONSTRAINT "review_event_reportId_supersedesDecisionEventId_fkey";

-- CreateTable
CREATE TABLE "landing_site" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "landing_site_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_assignment" (
    "siteId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "capabilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_assignment_pkey" PRIMARY KEY ("siteId","userId")
);

-- CreateTable
CREATE TABLE "landing_participant" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "userId" TEXT,
    "displayName" TEXT NOT NULL,
    "externalReference" TEXT,
    "membershipState" TEXT NOT NULL DEFAULT 'unverified',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "landing_participant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "landing" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reportedLate" BOOLEAN NOT NULL DEFAULT false,
    "vesselType" TEXT,
    "vesselLengthM" DECIMAL(8,2),
    "registrationRef" TEXT,
    "crewSize" INTEGER,
    "gearType" TEXT,
    "gearCount" INTEGER,
    "fishingGround" TEXT,
    "durationHours" DECIMAL(8,2),
    "recorderId" TEXT NOT NULL,
    "verifierId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "landing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "landing_batch" (
    "id" TEXT NOT NULL,
    "landingId" TEXT NOT NULL,
    "speciesName" TEXT NOT NULL,
    "grossKg" DECIMAL(12,3),
    "tareKg" DECIMAL(12,3),
    "netKg" DECIMAL(12,3) NOT NULL,
    "measurementSource" TEXT NOT NULL DEFAULT 'manual',
    "eventId" TEXT,
    "recordedById" TEXT NOT NULL,
    "pricePerKgCents" BIGINT,
    "currency" TEXT,
    "priceSource" TEXT,
    "priceObservedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "landing_batch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "site_assignment_userId_idx" ON "site_assignment"("userId");

-- CreateIndex
CREATE INDEX "landing_participant_siteId_displayName_idx" ON "landing_participant"("siteId", "displayName");

-- CreateIndex
CREATE UNIQUE INDEX "landing_participant_siteId_userId_key" ON "landing_participant"("siteId", "userId");

-- CreateIndex
CREATE INDEX "landing_participantId_occurredAt_idx" ON "landing"("participantId", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "landing_siteId_occurredAt_idx" ON "landing"("siteId", "occurredAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "landing_batch_eventId_key" ON "landing_batch"("eventId");

-- CreateIndex
CREATE INDEX "landing_batch_landingId_idx" ON "landing_batch"("landingId");

-- AddForeignKey
ALTER TABLE "review_event" ADD CONSTRAINT "review_event_legacyReviewId_fkey" FOREIGN KEY ("legacyReviewId") REFERENCES "report_review"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_assignment" ADD CONSTRAINT "site_assignment_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_assignment" ADD CONSTRAINT "site_assignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing_participant" ADD CONSTRAINT "landing_participant_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing_participant" ADD CONSTRAINT "landing_participant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing" ADD CONSTRAINT "landing_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing" ADD CONSTRAINT "landing_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "landing_participant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing" ADD CONSTRAINT "landing_recorderId_fkey" FOREIGN KEY ("recorderId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing" ADD CONSTRAINT "landing_verifierId_fkey" FOREIGN KEY ("verifierId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing_batch" ADD CONSTRAINT "landing_batch_landingId_fkey" FOREIGN KEY ("landingId") REFERENCES "landing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing_batch" ADD CONSTRAINT "landing_batch_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
