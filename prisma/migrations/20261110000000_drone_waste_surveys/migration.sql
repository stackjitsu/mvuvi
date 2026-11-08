-- Drone waste surveys v1 (docs/contracts/drone-waste-surveys-v1.md).
-- Additive, except that an environmental referral may now come from a drone
-- flight hotspot cell instead of a survey (exactly one source, CHECK below).
-- Existing referral rows keep their survey and are unchanged.

-- AlterTable
ALTER TABLE "environmental_referral" ADD COLUMN     "flightId" TEXT,
ADD COLUMN     "hotspotCellKey" TEXT,
ALTER COLUMN "surveyId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "drone_camera_preset" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sensorWidthMm" DOUBLE PRECISION NOT NULL,
    "sensorHeightMm" DOUBLE PRECISION NOT NULL,
    "focalLengthMm" DOUBLE PRECISION NOT NULL,
    "imageWidthPx" INTEGER NOT NULL,
    "imageHeightPx" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "sourceNote" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drone_camera_preset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drone_route" (
    "id" TEXT NOT NULL,
    "lineageId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "path" JSONB NOT NULL,
    "altitudeM" DOUBLE PRECISION NOT NULL,
    "frontOverlapPct" INTEGER NOT NULL,
    "sideOverlapPct" INTEGER NOT NULL,
    "cameraPresetId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drone_route_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drone_flight" (
    "id" TEXT NOT NULL,
    "recordNumber" SERIAL NOT NULL,
    "siteId" TEXT NOT NULL,
    "routeId" TEXT,
    "routeRevision" INTEGER,
    "cameraPresetId" TEXT NOT NULL,
    "flownAt" TIMESTAMPTZ(3) NOT NULL,
    "pilotName" TEXT NOT NULL,
    "permitReference" TEXT,
    "weatherNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'uploading',
    "uploadedById" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drone_flight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drone_image" (
    "id" TEXT NOT NULL,
    "flightId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "widthPx" INTEGER NOT NULL,
    "heightPx" INTEGER NOT NULL,
    "capturedAt" TIMESTAMPTZ(3),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "relativeAltitudeM" DOUBLE PRECISION,
    "gimbalPitchDeg" DOUBLE PRECISION,
    "yawDeg" DOUBLE PRECISION,
    "metadataSource" TEXT NOT NULL,
    "footprintSqm" DOUBLE PRECISION,
    "gsdCmPerPx" DOUBLE PRECISION,
    "uploadedById" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drone_image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drone_tile" (
    "id" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "row" INTEGER NOT NULL,
    "col" INTEGER NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "widthPx" INTEGER NOT NULL,
    "heightPx" INTEGER NOT NULL,
    "areaSqm" DOUBLE PRECISION,

    CONSTRAINT "drone_tile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tile_count" (
    "id" TEXT NOT NULL,
    "tileId" TEXT NOT NULL,
    "countedById" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "categories" JSONB NOT NULL,
    "points" JSONB NOT NULL,
    "noWaste" BOOLEAN NOT NULL DEFAULT false,
    "unusable" BOOLEAN NOT NULL DEFAULT false,
    "unusableReason" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tile_count_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "drone_route_siteId_active_idx" ON "drone_route"("siteId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "drone_route_lineageId_revision_key" ON "drone_route"("lineageId", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "drone_route_createdById_idempotencyKey_key" ON "drone_route"("createdById", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "drone_flight_recordNumber_key" ON "drone_flight"("recordNumber");

-- CreateIndex
CREATE INDEX "drone_flight_siteId_flownAt_idx" ON "drone_flight"("siteId", "flownAt" DESC);

-- CreateIndex
CREATE INDEX "drone_flight_routeId_idx" ON "drone_flight"("routeId");

-- CreateIndex
CREATE UNIQUE INDEX "drone_flight_uploadedById_idempotencyKey_key" ON "drone_flight"("uploadedById", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "drone_image_storageKey_key" ON "drone_image"("storageKey");

-- CreateIndex
CREATE INDEX "drone_image_flightId_createdAt_idx" ON "drone_image"("flightId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "drone_image_flightId_sha256_key" ON "drone_image"("flightId", "sha256");

-- CreateIndex
CREATE UNIQUE INDEX "drone_image_uploadedById_idempotencyKey_key" ON "drone_image"("uploadedById", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "drone_tile_imageId_row_col_key" ON "drone_tile"("imageId", "row", "col");

-- CreateIndex
CREATE INDEX "tile_count_tileId_round_createdAt_idx" ON "tile_count"("tileId", "round", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "tile_count_countedById_idempotencyKey_key" ON "tile_count"("countedById", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "environmental_referral_flightId_hotspotCellKey_key" ON "environmental_referral"("flightId", "hotspotCellKey");

-- AddForeignKey
ALTER TABLE "environmental_referral" ADD CONSTRAINT "environmental_referral_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "drone_flight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_camera_preset" ADD CONSTRAINT "drone_camera_preset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_route" ADD CONSTRAINT "drone_route_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_route" ADD CONSTRAINT "drone_route_cameraPresetId_fkey" FOREIGN KEY ("cameraPresetId") REFERENCES "drone_camera_preset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_route" ADD CONSTRAINT "drone_route_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_flight" ADD CONSTRAINT "drone_flight_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_flight" ADD CONSTRAINT "drone_flight_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "drone_route"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_flight" ADD CONSTRAINT "drone_flight_cameraPresetId_fkey" FOREIGN KEY ("cameraPresetId") REFERENCES "drone_camera_preset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_flight" ADD CONSTRAINT "drone_flight_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_image" ADD CONSTRAINT "drone_image_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "drone_flight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_image" ADD CONSTRAINT "drone_image_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_tile" ADD CONSTRAINT "drone_tile_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "drone_image"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tile_count" ADD CONSTRAINT "tile_count_tileId_fkey" FOREIGN KEY ("tileId") REFERENCES "drone_tile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tile_count" ADD CONSTRAINT "tile_count_countedById_fkey" FOREIGN KEY ("countedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Referral source: a survey, or a flight plus one hotspot cell. Never both.
ALTER TABLE "environmental_referral" ADD CONSTRAINT "environmental_referral_one_source_check" CHECK (
    ("surveyId" IS NOT NULL AND "flightId" IS NULL AND "hotspotCellKey" IS NULL)
    OR ("surveyId" IS NULL AND "flightId" IS NOT NULL AND "hotspotCellKey" IS NOT NULL)
);

-- Value checks
ALTER TABLE "drone_camera_preset" ADD CONSTRAINT "drone_camera_preset_source_check" CHECK ("source" IN ('manufacturer_spec', 'user_entered'));
ALTER TABLE "drone_camera_preset" ADD CONSTRAINT "drone_camera_preset_positive_check" CHECK ("sensorWidthMm" > 0 AND "sensorHeightMm" > 0 AND "focalLengthMm" > 0 AND "imageWidthPx" > 0 AND "imageHeightPx" > 0);
ALTER TABLE "drone_route" ADD CONSTRAINT "drone_route_values_check" CHECK ("altitudeM" > 0 AND "revision" >= 1 AND "frontOverlapPct" BETWEEN 0 AND 95 AND "sideOverlapPct" BETWEEN 0 AND 95);
ALTER TABLE "drone_flight" ADD CONSTRAINT "drone_flight_status_check" CHECK ("status" IN ('uploading', 'ready_for_counting', 'counting', 'counted'));
ALTER TABLE "drone_flight" ADD CONSTRAINT "drone_flight_route_revision_check" CHECK (("routeId" IS NULL) = ("routeRevision" IS NULL));
ALTER TABLE "drone_image" ADD CONSTRAINT "drone_image_metadata_source_check" CHECK ("metadataSource" IN ('exif_xmp', 'manual', 'none'));
ALTER TABLE "drone_image" ADD CONSTRAINT "drone_image_position_pair_check" CHECK (("latitude" IS NULL) = ("longitude" IS NULL));
ALTER TABLE "drone_tile" ADD CONSTRAINT "drone_tile_rect_check" CHECK ("row" >= 0 AND "col" >= 0 AND "x" >= 0 AND "y" >= 0 AND "widthPx" > 0 AND "heightPx" > 0);
ALTER TABLE "tile_count" ADD CONSTRAINT "tile_count_round_check" CHECK ("round" IN (1, 2));
ALTER TABLE "tile_count" ADD CONSTRAINT "tile_count_unusable_reason_check" CHECK ("unusable" = false OR "unusableReason" IS NOT NULL);

-- Seed camera presets from published manufacturer specifications. Sensor
-- sizes are the nominal sizes for the stated sensor format, as listed in
-- common photogrammetry camera databases; check them against your aircraft.
INSERT INTO "drone_camera_preset" ("id", "label", "sensorWidthMm", "sensorHeightMm", "focalLengthMm", "imageWidthPx", "imageHeightPx", "source", "sourceNote")
VALUES
    ('preset-dji-phantom-4-pro', 'DJI Phantom 4 Pro / Pro V2.0 (FC6310)', 13.2, 8.8, 8.8, 5472, 3648, 'manufacturer_spec',
     'DJI published camera spec: 1-inch 20 MP CMOS, 8.8 mm lens (24 mm equivalent), 5472 x 3648 at 3:2. Sensor 13.2 x 8.8 mm is the nominal 1-inch size.'),
    ('preset-dji-mavic-3e-wide', 'DJI Mavic 3 Enterprise wide camera (M3E)', 17.3, 13.0, 12.29, 5280, 3956, 'manufacturer_spec',
     'DJI published camera spec: 4/3 CMOS 20 MP, 24 mm equivalent, 5280 x 3956 at 4:3. Sensor 17.3 x 13.0 mm is the nominal 4/3 size; 12.29 mm is the real focal length reported in image EXIF.');
