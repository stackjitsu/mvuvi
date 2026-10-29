-- Cutover requires a maintenance/write-stop window. Never roll back to the legacy writer.
-- This adopts only the upstream archive shape. An installed local projection requires
-- a different, explicitly approved adoption; deliberately no IF NOT EXISTS fallbacks.
BEGIN;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
SET LOCAL lock_timeout = '10s';
-- Acquire BEFORE any source read; READ COMMITTED then sees writers that finished waiting.
LOCK TABLE report_review IN ACCESS EXCLUSIVE MODE;

-- ECMAScript String.trim, not PostgreSQL POSIX whitespace. Compare originals; never normalize.
CREATE FUNCTION review_text_valid(value TEXT, maximum INTEGER) RETURNS BOOLEAN
LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT char_length(value) BETWEEN 1 AND maximum
    AND value COLLATE "C" = btrim(value, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF');
$$;
CREATE FUNCTION review_instant_valid(value TIMESTAMPTZ) RETURNS BOOLEAN
LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT isfinite(value)
    AND value >= TIMESTAMPTZ '0001-01-01 00:00:00+00'
    AND value < TIMESTAMPTZ '10000-01-01 00:00:00+00'
    AND value AT TIME ZONE 'UTC' = date_trunc('milliseconds', value AT TIME ZONE 'UTC');
$$;
CREATE FUNCTION review_wire_instant(value TIMESTAMPTZ) RETURNS TEXT
LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT to_char(value AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$$;

DO $$
DECLARE invalid_count BIGINT;
BEGIN
  SELECT count(*) INTO invalid_count FROM report_review l
  WHERE l.id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     OR l."reportId" !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     OR NOT review_text_valid(l."reviewerId", 200)
     OR l."idempotencyKey" !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     OR l."requestHash" !~ '^[0-9a-f]{64}$'
     OR NOT review_instant_valid(l."createdAt")
     OR NOT review_text_valid(l.reason, 2000)
     OR (l."humanClassification" IS NOT NULL AND NOT review_text_valid(l."humanClassification", 200))
     OR l.decision::text NOT IN ('verified','rejected')
     OR NOT EXISTS (SELECT 1 FROM report r WHERE r.id=l."reportId")
     OR NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id=l."reviewerId");
  -- Historical actors are NOT requalified against current role or emailVerified.
  IF invalid_count <> 0 THEN
    RAISE EXCEPTION 'Legacy review preflight: % invalid rows', invalid_count USING ERRCODE='23514';
  END IF;
  IF EXISTS (SELECT 1 FROM report_review GROUP BY "reportId" HAVING count(*) > 2147483647) THEN
    RAISE EXCEPTION 'Legacy review revision capacity exceeded' USING ERRCODE='23514';
  END IF;
  -- A null after a label cannot faithfully express canonical carry-forward/assessment.
  -- Fail closed rather than invent assessment, erase a label or skip historical rows.
  IF EXISTS (
    SELECT 1 FROM (
      SELECT "humanClassification", count("humanClassification") OVER (
        PARTITION BY "reportId" ORDER BY "createdAt", id COLLATE "C"
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS prior_labels
      FROM report_review
    ) ordered WHERE "humanClassification" IS NULL AND prior_labels > 0
  ) THEN
    RAISE EXCEPTION 'Legacy review ambiguous null-after-label; separate adoption policy required' USING ERRCODE='23514';
  END IF;
END;
$$;

CREATE TABLE review_event (
  id TEXT PRIMARY KEY CHECK (id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
  "reportId" TEXT NOT NULL REFERENCES report(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  "actorUserId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT ON UPDATE CASCADE CHECK (review_text_valid("actorUserId",200)),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  "schemaVersion" INTEGER NOT NULL DEFAULT 1 CHECK ("schemaVersion"=1),
  "recordedAt" TIMESTAMPTZ(3) NOT NULL CHECK (review_instant_valid("recordedAt")),
  "humanClassification" TEXT CHECK ("humanClassification" IS NULL OR review_text_valid("humanClassification",200)),
  "decisionOutcome" TEXT,
  "decisionReason" TEXT,
  "supersedesDecisionEventId" TEXT,
  "assessedClassificationEventId" TEXT,
  "assessedClassificationRevision" INTEGER,
  source TEXT NOT NULL DEFAULT 'canonical' CHECK (source IN ('canonical','legacy')),
  "legacyReviewId" TEXT UNIQUE REFERENCES report_review(id) ON DELETE RESTRICT,
  "idempotencyKey" TEXT,
  "requestHash" TEXT,
  event JSONB NOT NULL CHECK (jsonb_typeof(event)='object'),
  CONSTRAINT "review_event_provenance_check" CHECK (
    (source='canonical' AND "legacyReviewId" IS NULL AND "idempotencyKey" IS NOT NULL AND "requestHash" IS NOT NULL
      AND "idempotencyKey" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      AND "requestHash" ~ '^[0-9a-f]{64}$')
    OR (source='legacy' AND "legacyReviewId" IS NOT NULL AND "legacyReviewId"=id AND "idempotencyKey" IS NULL AND "requestHash" IS NULL)),
  CONSTRAINT "review_event_reportId_revision_key" UNIQUE ("reportId",revision),
  CONSTRAINT "review_event_reportId_actorUserId_idempotencyKey_key" UNIQUE ("reportId","actorUserId","idempotencyKey"),
  CONSTRAINT "review_event_reportId_id_key" UNIQUE ("reportId",id),
  CONSTRAINT "review_event_reportId_id_revision_key" UNIQUE ("reportId",id,revision),
  CHECK ("humanClassification" IS NOT NULL OR "decisionOutcome" IS NOT NULL),
  CHECK (("decisionOutcome" IS NULL AND "decisionReason" IS NULL AND "supersedesDecisionEventId" IS NULL AND "assessedClassificationEventId" IS NULL AND "assessedClassificationRevision" IS NULL)
    OR ("decisionOutcome" IS NOT NULL AND "decisionOutcome" IN ('verified','rejected') AND "decisionReason" IS NOT NULL AND review_text_valid("decisionReason",2000))),
  CHECK (("assessedClassificationEventId" IS NULL) = ("assessedClassificationRevision" IS NULL)),
  CHECK ("assessedClassificationRevision" IS NULL OR "assessedClassificationRevision" BETWEEN 1 AND revision),
  FOREIGN KEY ("reportId","supersedesDecisionEventId") REFERENCES review_event("reportId",id) ON DELETE RESTRICT,
  FOREIGN KEY ("reportId","assessedClassificationEventId","assessedClassificationRevision") REFERENCES review_event("reportId",id,revision) ON DELETE RESTRICT
);
CREATE TABLE report_review_state (
  "reportId" TEXT PRIMARY KEY REFERENCES report(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  state TEXT NOT NULL DEFAULT 'not_reviewed' CHECK (state IN ('not_reviewed','verified','rejected')),
  "currentClassificationEventId" TEXT,
  "currentDecisionEventId" TEXT,
  summary JSONB NOT NULL CHECK (jsonb_typeof(summary)='object'),
  FOREIGN KEY ("reportId","currentClassificationEventId") REFERENCES review_event("reportId",id) ON DELETE RESTRICT,
  FOREIGN KEY ("reportId","currentDecisionEventId") REFERENCES review_event("reportId",id) ON DELETE RESTRICT
);
CREATE INDEX "report_review_state_state_reportId_idx" ON report_review_state(state,"reportId");
CREATE INDEX "report_submittedAt_id_idx" ON report("submittedAt",id);
CREATE TABLE reviewer_provision_audit (
  id TEXT PRIMARY KEY,
  "targetUserId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  operator TEXT NOT NULL CHECK (review_text_valid(operator,200)),
  reason TEXT NOT NULL CHECK (review_text_valid(reason,2000)),
  "previousRole" TEXT NOT NULL CHECK ("previousRole" IN ('reporter','reviewer')),
  "newRole" TEXT NOT NULL CHECK ("newRole" IN ('reporter','reviewer') AND "newRole"<>"previousRole"),
  "recordedAt" TIMESTAMPTZ(3) NOT NULL CHECK (review_instant_valid("recordedAt")),
  "schemaVersion" INTEGER NOT NULL DEFAULT 1 CHECK ("schemaVersion"=1)
);

CREATE FUNCTION enforce_review_event_consistency() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE expected JSONB;
BEGIN
  expected := jsonb_build_object(
    'id',NEW.id,'reportId',NEW."reportId",'revision',NEW.revision,'schemaVersion',NEW."schemaVersion",
    'actor',jsonb_build_object('userId',NEW."actorUserId"),'recordedAt',review_wire_instant(NEW."recordedAt"),
    'humanClassification',CASE WHEN NEW."humanClassification" IS NULL THEN NULL ELSE jsonb_build_object('text',NEW."humanClassification",'source','human') END,
    'decision',CASE WHEN NEW."decisionOutcome" IS NULL THEN NULL ELSE jsonb_build_object(
      'outcome',NEW."decisionOutcome",'reason',NEW."decisionReason",'supersedesDecisionEventId',NEW."supersedesDecisionEventId",
      'assessedClassification',CASE WHEN NEW."assessedClassificationEventId" IS NULL THEN NULL ELSE jsonb_build_object('eventId',NEW."assessedClassificationEventId",'revision',NEW."assessedClassificationRevision") END) END);
  IF NEW.event IS DISTINCT FROM expected THEN
    RAISE EXCEPTION 'Review event JSON/scalar mismatch' USING ERRCODE='23514';
  END IF;
  IF NEW.source='legacy' AND NOT EXISTS (
    SELECT 1 FROM report_review l WHERE l.id=NEW."legacyReviewId" AND l.id=NEW.id
      AND l."reportId"=NEW."reportId" AND l."reviewerId"=NEW."actorUserId" AND l."createdAt"=NEW."recordedAt"
      AND l."humanClassification" COLLATE "C" IS NOT DISTINCT FROM NEW."humanClassification" COLLATE "C"
      AND l.reason COLLATE "C"=NEW."decisionReason" COLLATE "C" AND l.decision::text=NEW."decisionOutcome"
  ) THEN
    RAISE EXCEPTION 'Review event legacy linkage mismatch' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER review_event_consistency BEFORE INSERT ON review_event FOR EACH ROW EXECUTE FUNCTION enforce_review_event_consistency();

-- Equal instants use the ASCII UUID C-order convention; this is NOT commit order.
CREATE TEMP TABLE review_import_expected AS
WITH ordered AS (
  SELECT l.*, row_number() OVER w AS revision,
    lag(id) OVER w AS supersedes
  FROM report_review l
  WINDOW w AS (PARTITION BY "reportId" ORDER BY "createdAt",id COLLATE "C")
)
SELECT o.*, jsonb_build_object(
  'id',id,'reportId',"reportId",'revision',revision,'schemaVersion',1,
  'actor',jsonb_build_object('userId',"reviewerId"),'recordedAt',review_wire_instant("createdAt"),
  'humanClassification',CASE WHEN "humanClassification" IS NULL THEN NULL ELSE jsonb_build_object('text',"humanClassification",'source','human') END,
  'decision',jsonb_build_object('outcome',decision::text,'reason',reason,'supersedesDecisionEventId',supersedes,
    'assessedClassification',CASE WHEN "humanClassification" IS NULL THEN NULL ELSE jsonb_build_object('eventId',id,'revision',revision) END)
) AS event FROM ordered o;

INSERT INTO review_event (id,"reportId","actorUserId",revision,"recordedAt","humanClassification","decisionOutcome","decisionReason","supersedesDecisionEventId","assessedClassificationEventId","assessedClassificationRevision",source,"legacyReviewId","idempotencyKey","requestHash",event)
SELECT i.id,i."reportId",i."reviewerId",i.revision::integer AS revision,i."createdAt",i."humanClassification",i.decision::text AS "decisionOutcome",i.reason,i.supersedes,
  CASE WHEN i."humanClassification" IS NULL THEN NULL ELSE i.id END AS "assessedClassificationEventId",
  CASE WHEN i."humanClassification" IS NULL THEN NULL ELSE i.revision::integer END AS "assessedClassificationRevision",
  'legacy',i.id,NULL,NULL,i.event
FROM review_import_expected i ORDER BY i."reportId",i.revision;

CREATE TEMP TABLE review_projection_expected AS
SELECT DISTINCT ON (i."reportId") i."reportId",i.revision::integer AS revision,i.decision::text AS state,
  CASE WHEN i."humanClassification" IS NULL THEN NULL ELSE i.id END AS "currentClassificationEventId",i.id AS "currentDecisionEventId",
  jsonb_build_object('revision',i.revision,'state',i.decision::text,
    'humanClassification',CASE WHEN i."humanClassification" IS NULL THEN NULL ELSE i.event->'humanClassification' || jsonb_build_object('eventId',i.id,'revision',i.revision,'actor',i.event->'actor','recordedAt',i.event->'recordedAt') END,
    'decision',i.event->'decision' || jsonb_build_object('eventId',i.id,'revision',i.revision,'actor',i.event->'actor','recordedAt',i.event->'recordedAt'),
    'classificationChangedAfterDecision',false) AS summary
FROM review_import_expected i ORDER BY i."reportId",i.revision DESC;
INSERT INTO report_review_state SELECT * FROM review_projection_expected;

DO $$
BEGIN
  IF (SELECT count(*) FROM review_event) <> (SELECT count(*) FROM report_review)
    OR (SELECT count(*) FROM review_import_expected) <> (SELECT count(*) FROM report_review)
    OR EXISTS (
      SELECT 1 FROM review_import_expected x FULL JOIN review_event e ON x.id=e.id
      WHERE x.id IS NULL OR e.id IS NULL OR e.source<>'legacy' OR e."legacyReviewId"<>x.id
        OR e."reportId"<>x."reportId" OR e."actorUserId"<>x."reviewerId" OR e."recordedAt"<>x."createdAt"
        OR e.revision<>x.revision OR e."schemaVersion"<>1 OR e.event IS DISTINCT FROM x.event
        OR e."humanClassification" IS DISTINCT FROM x."humanClassification" OR e."decisionOutcome"<>x.decision::text
        OR e."decisionReason"<>x.reason OR e."supersedesDecisionEventId" IS DISTINCT FROM x.supersedes
        OR e."assessedClassificationEventId" IS DISTINCT FROM CASE WHEN x."humanClassification" IS NULL THEN NULL ELSE x.id END
        OR e."assessedClassificationRevision" IS DISTINCT FROM CASE WHEN x."humanClassification" IS NULL THEN NULL ELSE x.revision::integer END
        OR e."idempotencyKey" IS NOT NULL OR e."requestHash" IS NOT NULL
    ) THEN
    RAISE EXCEPTION 'Legacy review import assertion failed' USING ERRCODE='23514';
  END IF;
  IF EXISTS ((SELECT * FROM review_projection_expected EXCEPT SELECT * FROM report_review_state)
    UNION ALL (SELECT * FROM report_review_state EXCEPT SELECT * FROM review_projection_expected))
    OR (SELECT count(*) FROM report_review_state) <> (SELECT count(DISTINCT "reportId") FROM report_review)
    OR EXISTS (SELECT 1 FROM review_event GROUP BY "reportId" HAVING min(revision)<>1 OR max(revision)<>count(*)) THEN
    RAISE EXCEPTION 'Legacy review projection/order assertion failed' USING ERRCODE='23514';
  END IF;
END;
$$;

CREATE FUNCTION reject_review_history_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Review history is append-only' USING ERRCODE='23514'; END;
$$;
CREATE TRIGGER review_event_immutable BEFORE UPDATE OR DELETE ON review_event FOR EACH ROW EXECUTE FUNCTION reject_review_history_mutation();
CREATE TRIGGER review_event_no_truncate BEFORE TRUNCATE ON review_event EXECUTE FUNCTION reject_review_history_mutation();
CREATE TRIGGER reviewer_provision_audit_immutable BEFORE UPDATE OR DELETE ON reviewer_provision_audit FOR EACH ROW EXECUTE FUNCTION reject_review_history_mutation();
CREATE TRIGGER reviewer_provision_audit_no_truncate BEFORE TRUNCATE ON reviewer_provision_audit EXECUTE FUNCTION reject_review_history_mutation();
-- Preserve the original archive keys/hash/shape, but no old instance may write invisible history.
CREATE TRIGGER legacy_report_review_frozen BEFORE INSERT OR UPDATE OR DELETE ON report_review FOR EACH ROW EXECUTE FUNCTION reject_review_history_mutation();
CREATE TRIGGER legacy_report_review_no_truncate BEFORE TRUNCATE ON report_review EXECUTE FUNCTION reject_review_history_mutation();
COMMIT;
