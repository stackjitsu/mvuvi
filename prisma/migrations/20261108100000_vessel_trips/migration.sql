-- Vessel trips v1 (docs/contracts/vessel-trips-v1.md). Additive only.

-- CreateTable
CREATE TABLE "vessel" (
    "id" TEXT NOT NULL,
    "homeSiteId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "registrationRef" TEXT NOT NULL,
    "vesselType" TEXT,
    "ownerParticipantId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "registeredById" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vessel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracker_device" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "vesselId" TEXT,
    "credentialHash" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'wokwi_simulated',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "pairedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pairedById" TEXT NOT NULL,
    "unpairedAt" TIMESTAMPTZ(3),

    CONSTRAINT "tracker_device_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tracker_device_source_check" CHECK ("source" IN ('wokwi_simulated', 'device'))
);

-- CreateTable
CREATE TABLE "trip" (
    "id" TEXT NOT NULL,
    "recordNumber" SERIAL NOT NULL,
    "vesselId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'dispatched',
    "dispatchedAt" TIMESTAMPTZ(3) NOT NULL,
    "expectedReturnAt" TIMESTAMPTZ(3) NOT NULL,
    "returnedAt" TIMESTAMPTZ(3),
    "closedAt" TIMESTAMPTZ(3),
    "closeReason" TEXT,
    "landingId" TEXT,
    "crewSize" INTEGER,
    "gearType" TEXT,
    "gearCount" INTEGER,
    "dispatchedById" TEXT NOT NULL,
    "closedById" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "trip_status_check" CHECK ("status" IN ('dispatched', 'returned', 'closed_without_landing')),
    CONSTRAINT "trip_returned_has_landing_check" CHECK ("status" <> 'returned' OR ("landingId" IS NOT NULL AND "returnedAt" IS NOT NULL)),
    CONSTRAINT "trip_closed_has_reason_check" CHECK ("status" <> 'closed_without_landing' OR "closeReason" IS NOT NULL),
    CONSTRAINT "trip_expected_return_check" CHECK ("expectedReturnAt" > "dispatchedAt")
);

-- CreateTable
CREATE TABLE "tracker_event" (
    "id" TEXT NOT NULL,
    "tripId" TEXT,
    "deviceId" TEXT NOT NULL,
    "vesselId" TEXT,
    "eventId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "simulated" BOOLEAN NOT NULL,
    "capturedAt" TIMESTAMPTZ(3),
    "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "fixCapturedAt" TIMESTAMPTZ(3),
    "positionAgeAtReceiptMs" INTEGER,
    "currentFix" BOOLEAN NOT NULL,
    "sosActive" BOOLEAN NOT NULL,
    "incidentId" TEXT,
    "payload" JSONB NOT NULL,
    "payloadSha256" TEXT NOT NULL,

    CONSTRAINT "tracker_event_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tracker_event_kind_check" CHECK ("kind" IN ('position', 'sos', 'sos_cancelled')),
    CONSTRAINT "tracker_event_position_check" CHECK (("latitude" IS NULL) = ("longitude" IS NULL) AND ("latitude" IS NULL OR ("latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)))
);

-- CreateTable
CREATE TABLE "trip_sos_incident" (
    "id" TEXT NOT NULL,
    "tripId" TEXT,
    "vesselId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'open',
    "simulated" BOOLEAN NOT NULL,
    "openedAt" TIMESTAMPTZ(3) NOT NULL,
    "lastEventAt" TIMESTAMPTZ(3) NOT NULL,
    "lastLatitude" DOUBLE PRECISION,
    "lastLongitude" DOUBLE PRECISION,
    "lastFixCapturedAt" TIMESTAMPTZ(3),
    "lastPositionAgeMs" INTEGER,
    "acknowledgedAt" TIMESTAMPTZ(3),
    "acknowledgedById" TEXT,
    "cancelledAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_sos_incident_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "trip_sos_incident_state_check" CHECK ("state" IN ('open', 'acknowledged', 'cancelled'))
);

-- CreateTable
CREATE TABLE "bmu_mutation_receipt" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "status" INTEGER NOT NULL,
    "response" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bmu_mutation_receipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vessel_homeSiteId_label_idx" ON "vessel"("homeSiteId", "label");
CREATE UNIQUE INDEX "vessel_homeSiteId_registrationRef_key" ON "vessel"("homeSiteId", "registrationRef");
CREATE UNIQUE INDEX "tracker_device_deviceId_key" ON "tracker_device"("deviceId");
CREATE UNIQUE INDEX "tracker_device_credentialHash_key" ON "tracker_device"("credentialHash");
CREATE INDEX "tracker_device_vesselId_active_idx" ON "tracker_device"("vesselId", "active");
CREATE UNIQUE INDEX "trip_recordNumber_key" ON "trip"("recordNumber");
CREATE UNIQUE INDEX "trip_landingId_key" ON "trip"("landingId");
CREATE INDEX "trip_siteId_dispatchedAt_idx" ON "trip"("siteId", "dispatchedAt" DESC);
CREATE INDEX "trip_vesselId_status_idx" ON "trip"("vesselId", "status");
CREATE UNIQUE INDEX "trip_dispatchedById_idempotencyKey_key" ON "trip"("dispatchedById", "idempotencyKey");
CREATE INDEX "tracker_event_tripId_capturedAt_idx" ON "tracker_event"("tripId", "capturedAt");
CREATE INDEX "tracker_event_vesselId_tripId_receivedAt_idx" ON "tracker_event"("vesselId", "tripId", "receivedAt" DESC);
CREATE UNIQUE INDEX "tracker_event_deviceId_eventId_key" ON "tracker_event"("deviceId", "eventId");
CREATE INDEX "trip_sos_incident_vesselId_state_idx" ON "trip_sos_incident"("vesselId", "state");
CREATE UNIQUE INDEX "trip_sos_incident_deviceId_incidentId_key" ON "trip_sos_incident"("deviceId", "incidentId");
CREATE UNIQUE INDEX "bmu_mutation_receipt_actorId_idempotencyKey_key" ON "bmu_mutation_receipt"("actorId", "idempotencyKey");

-- One open trip per vessel and one active tracker per vessel (not expressible
-- in the Prisma schema; enforced here and checked in the application).
CREATE UNIQUE INDEX "trip_one_open_per_vessel" ON "trip"("vesselId") WHERE "status" = 'dispatched';
CREATE UNIQUE INDEX "tracker_device_one_active_per_vessel" ON "tracker_device"("vesselId") WHERE "active" AND "vesselId" IS NOT NULL;

-- AddForeignKey
ALTER TABLE "vessel" ADD CONSTRAINT "vessel_homeSiteId_fkey" FOREIGN KEY ("homeSiteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vessel" ADD CONSTRAINT "vessel_ownerParticipantId_fkey" FOREIGN KEY ("ownerParticipantId") REFERENCES "landing_participant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vessel" ADD CONSTRAINT "vessel_registeredById_fkey" FOREIGN KEY ("registeredById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tracker_device" ADD CONSTRAINT "tracker_device_vesselId_fkey" FOREIGN KEY ("vesselId") REFERENCES "vessel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tracker_device" ADD CONSTRAINT "tracker_device_pairedById_fkey" FOREIGN KEY ("pairedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip" ADD CONSTRAINT "trip_vesselId_fkey" FOREIGN KEY ("vesselId") REFERENCES "vessel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip" ADD CONSTRAINT "trip_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip" ADD CONSTRAINT "trip_landingId_fkey" FOREIGN KEY ("landingId") REFERENCES "landing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip" ADD CONSTRAINT "trip_dispatchedById_fkey" FOREIGN KEY ("dispatchedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip" ADD CONSTRAINT "trip_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tracker_event" ADD CONSTRAINT "tracker_event_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tracker_event" ADD CONSTRAINT "tracker_event_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "tracker_device"("deviceId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip_sos_incident" ADD CONSTRAINT "trip_sos_incident_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip_sos_incident" ADD CONSTRAINT "trip_sos_incident_vesselId_fkey" FOREIGN KEY ("vesselId") REFERENCES "vessel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip_sos_incident" ADD CONSTRAINT "trip_sos_incident_acknowledgedById_fkey" FOREIGN KEY ("acknowledgedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "bmu_mutation_receipt" ADD CONSTRAINT "bmu_mutation_receipt_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
