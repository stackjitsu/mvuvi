-- Local Wokwi bin events remain distinct from fisheries weighing records.
CREATE TABLE "waste_bin_telemetry" (
  "id" TEXT NOT NULL,
  "siteId" TEXT NOT NULL,
  "recordedById" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'wokwi_simulated',
  "deviceId" TEXT NOT NULL,
  "assetRef" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "sequence" INTEGER NOT NULL,
  "sensorType" TEXT NOT NULL,
  "distanceCm" DOUBLE PRECISION,
  "fillPercent" DOUBLE PRECISION,
  "quality" TEXT NOT NULL,
  "calibration" JSONB NOT NULL,
  "payload" JSONB NOT NULL,
  "payloadSha256" TEXT NOT NULL,
  "capturedAt" TIMESTAMPTZ(3),
  "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "waste_bin_telemetry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "waste_bin_telemetry_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "waste_bin_telemetry_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "waste_bin_telemetry_fillPercent_check" CHECK ("fillPercent" IS NULL OR ("fillPercent" >= 0 AND "fillPercent" <= 100)),
  CONSTRAINT "waste_bin_telemetry_distanceCm_check" CHECK ("distanceCm" IS NULL OR ("distanceCm" >= 2 AND "distanceCm" <= 400))
);
CREATE UNIQUE INDEX "waste_bin_telemetry_siteId_deviceId_eventId_key" ON "waste_bin_telemetry"("siteId", "deviceId", "eventId");
CREATE INDEX "waste_bin_telemetry_siteId_assetRef_receivedAt_idx" ON "waste_bin_telemetry"("siteId", "assetRef", "receivedAt" DESC);
