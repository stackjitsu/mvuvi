ALTER TABLE "report"
ADD COLUMN "locationSource" TEXT NOT NULL DEFAULT 'manual_entry',
ADD COLUMN "locationAccuracyMeters" DOUBLE PRECISION;

ALTER TABLE "report"
ADD CONSTRAINT "report_location_source_accuracy_check"
CHECK (
    ("locationSource" = 'manual_entry' AND "locationAccuracyMeters" IS NULL)
    OR
    ("locationSource" = 'browser_geolocation' AND "locationAccuracyMeters" IS NOT NULL AND "locationAccuracyMeters" >= 0 AND "locationAccuracyMeters" < 'Infinity'::DOUBLE PRECISION)
);
