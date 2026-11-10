-- The waste feature was dropped from the product: community waste reports and
-- their review, the Coastal waste workspace, waste-bin telemetry, referrals and
-- drone waste surveys. This removes their tables. CASCADE only removes foreign
-- keys between these tables; no remaining table references them.

-- DropTable
DROP TABLE IF EXISTS "tile_count" CASCADE;
DROP TABLE IF EXISTS "drone_tile" CASCADE;
DROP TABLE IF EXISTS "drone_image" CASCADE;
DROP TABLE IF EXISTS "drone_flight" CASCADE;
DROP TABLE IF EXISTS "drone_route" CASCADE;
DROP TABLE IF EXISTS "drone_camera_preset" CASCADE;
DROP TABLE IF EXISTS "environmental_referral_event" CASCADE;
DROP TABLE IF EXISTS "environmental_referral" CASCADE;
DROP TABLE IF EXISTS "environmental_analysis" CASCADE;
DROP TABLE IF EXISTS "environmental_survey" CASCADE;
DROP TABLE IF EXISTS "environmental_visit" CASCADE;
DROP TABLE IF EXISTS "environmental_fixed_point" CASCADE;
DROP TABLE IF EXISTS "waste_bin_telemetry" CASCADE;
DROP TABLE IF EXISTS "review_event" CASCADE;
DROP TABLE IF EXISTS "report_review_state" CASCADE;
DROP TABLE IF EXISTS "report_review" CASCADE;
DROP TABLE IF EXISTS "classification_attempt" CASCADE;
DROP TABLE IF EXISTS "classification_job" CASCADE;
DROP TABLE IF EXISTS "report" CASCADE;

-- DropEnum
-- 20261028000000 creates a session temp table typed with "ReviewDecision".
-- When every migration runs in one session (a fresh database), it still exists.
DROP TABLE IF EXISTS pg_temp.review_import_expected;
DROP TYPE IF EXISTS "ClassificationJobStatus";
DROP TYPE IF EXISTS "ReviewDecision";

-- DropFunction
-- The reviewer audit table still uses review_text_valid, review_instant_valid
-- and reject_review_history_mutation, so only the review-event helpers go.
DROP FUNCTION IF EXISTS enforce_review_event_consistency();
DROP FUNCTION IF EXISTS review_wire_instant(TIMESTAMPTZ);
