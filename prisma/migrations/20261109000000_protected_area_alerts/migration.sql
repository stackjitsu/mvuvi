-- Protected-area alerts v1 (docs/contracts/protected-area-alerts-v1.md).
-- Additive only. No PostGIS: GeoJSON geometry plus bbox columns.

-- CreateTable
CREATE TABLE "protected_area" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "wdpaId" TEXT,
    "wdpaParcelId" TEXT,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "designationType" TEXT,
    "iucnCategory" TEXT,
    "realm" TEXT,
    "iso3" TEXT NOT NULL,
    "status" TEXT,
    "sourceVersion" TEXT NOT NULL,
    "licence" TEXT NOT NULL,
    "attribution" TEXT NOT NULL,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "geometry" JSONB NOT NULL,
    "minLatitude" DOUBLE PRECISION NOT NULL,
    "maxLatitude" DOUBLE PRECISION NOT NULL,
    "minLongitude" DOUBLE PRECISION NOT NULL,
    "maxLongitude" DOUBLE PRECISION NOT NULL,
    "importedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "protected_area_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "protected_area_source_check" CHECK ("source" IN ('wdpa', 'synthetic_demo')),
    -- The synthetic demo zone is always flagged synthetic, and only it is.
    CONSTRAINT "protected_area_synthetic_check" CHECK ("synthetic" = ("source" = 'synthetic_demo')),
    CONSTRAINT "protected_area_realm_check" CHECK ("realm" IS NULL OR "realm" IN ('marine', 'coastal')),
    CONSTRAINT "protected_area_bbox_check" CHECK ("minLatitude" <= "maxLatitude" AND "minLongitude" <= "maxLongitude" AND "minLatitude" >= -90 AND "maxLatitude" <= 90 AND "minLongitude" >= -180 AND "maxLongitude" <= 180),
    CONSTRAINT "protected_area_geometry_check" CHECK (jsonb_typeof("geometry") = 'object' AND "geometry"->>'type' IN ('Polygon', 'MultiPolygon'))
);

-- CreateTable
CREATE TABLE "trip_zone_alert" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "protectedAreaId" TEXT NOT NULL,
    "firstEventId" TEXT NOT NULL,
    "firstCapturedAt" TIMESTAMPTZ(3) NOT NULL,
    "lastCapturedAt" TIMESTAMPTZ(3) NOT NULL,
    "pointCount" INTEGER NOT NULL,
    "simulated" BOOLEAN NOT NULL DEFAULT false,
    "state" TEXT NOT NULL DEFAULT 'open',
    "acknowledgedById" TEXT,
    "acknowledgedAt" TIMESTAMPTZ(3),
    "reason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_zone_alert_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "trip_zone_alert_state_check" CHECK ("state" IN ('open', 'acknowledged', 'dismissed_with_reason')),
    CONSTRAINT "trip_zone_alert_point_count_check" CHECK ("pointCount" >= 1),
    CONSTRAINT "trip_zone_alert_time_order_check" CHECK ("firstCapturedAt" <= "lastCapturedAt"),
    CONSTRAINT "trip_zone_alert_reviewed_check" CHECK ("state" = 'open' OR ("acknowledgedAt" IS NOT NULL AND "acknowledgedById" IS NOT NULL)),
    CONSTRAINT "trip_zone_alert_dismiss_reason_check" CHECK ("state" <> 'dismissed_with_reason' OR length(btrim("reason")) >= 3)
);

-- CreateIndex
CREATE INDEX "protected_area_active_minLatitude_maxLatitude_minLongitude__idx" ON "protected_area"("active", "minLatitude", "maxLatitude", "minLongitude", "maxLongitude");
CREATE UNIQUE INDEX "protected_area_source_sourceId_key" ON "protected_area"("source", "sourceId");
CREATE INDEX "trip_zone_alert_state_idx" ON "trip_zone_alert"("state");
CREATE INDEX "trip_zone_alert_protectedAreaId_idx" ON "trip_zone_alert"("protectedAreaId");
CREATE UNIQUE INDEX "trip_zone_alert_tripId_protectedAreaId_key" ON "trip_zone_alert"("tripId", "protectedAreaId");

-- AddForeignKey
ALTER TABLE "trip_zone_alert" ADD CONSTRAINT "trip_zone_alert_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip_zone_alert" ADD CONSTRAINT "trip_zone_alert_protectedAreaId_fkey" FOREIGN KEY ("protectedAreaId") REFERENCES "protected_area"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip_zone_alert" ADD CONSTRAINT "trip_zone_alert_firstEventId_fkey" FOREIGN KEY ("firstEventId") REFERENCES "tracker_event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "trip_zone_alert" ADD CONSTRAINT "trip_zone_alert_acknowledgedById_fkey" FOREIGN KEY ("acknowledgedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
