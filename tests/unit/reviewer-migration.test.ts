import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  emptyReview,
  foldReview,
  type ReviewEvent,
} from "../../src/server/application/reviews/types";

const migration = readFileSync(
  "prisma/migrations/20261028000000_append_only_human_review/migration.sql",
  "utf8",
);
// Strip comments before forbidden-executable checks: prose intentionally mentions IF NOT EXISTS.
const executable = migration
  .replace(/--[^\n]*/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const key =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const R = "10000000-0000-4000-8000-000000000001";
const S = "10000000-0000-4000-8000-000000000002";
const id = (n: number) =>
  `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
type Legacy = {
  id: string;
  reportId: string;
  reviewerId: string;
  decision: "verified" | "rejected";
  humanClassification: string | null;
  reason: string;
  createdAt: string;
  idempotencyKey: string;
  requestHash: string;
};
function row(n = 1, change: Partial<Legacy> = {}): Legacy {
  return {
    id: id(n),
    reportId: R,
    reviewerId: "now-revoked-actor",
    decision: "verified",
    humanClassification: "Plastic",
    reason: "Historical reason",
    createdAt: "2026-10-01T00:00:00.000Z",
    idempotencyKey: id(n + 100),
    requestHash: "a".repeat(64),
    ...change,
  };
}
// Executable JS reference specification only. It neither parses nor executes SQL.
// PostgreSQL syntax, transactions, locks, triggers and rollback remain separate gates.
function reference(rows: Legacy[]) {
  const reports = new Set([R, S]);
  const actors = new Set(["now-revoked-actor", "other-actor"]);
  const ids = new Set<string>();
  const keys = new Set<string>();
  const text = (s: string, max: number) =>
    s.length > 0 && s === s.trim() && [...s].length <= max;
  for (const r of rows) {
    const instant = new Date(r.createdAt);
    if (
      !uuid.test(r.id) ||
      !uuid.test(r.reportId) ||
      !key.test(r.idempotencyKey) ||
      !/^[0-9a-f]{64}$/.test(r.requestHash) ||
      !reports.has(r.reportId) ||
      !actors.has(r.reviewerId) ||
      !text(r.reviewerId, 200) ||
      !text(r.reason, 2000) ||
      (r.humanClassification !== null && !text(r.humanClassification, 200)) ||
      !["verified", "rejected"].includes(r.decision) ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r.createdAt) ||
      !Number.isFinite(instant.getTime()) ||
      instant.getUTCFullYear() < 1 ||
      instant.toISOString() !== r.createdAt ||
      ids.has(r.id) ||
      keys.has(JSON.stringify([r.reviewerId, r.idempotencyKey]))
    )
      throw new Error("invalid legacy rows");
    ids.add(r.id);
    keys.add(JSON.stringify([r.reviewerId, r.idempotencyKey]));
  }
  const events: ReviewEvent[] = [];
  const projections = new Map<string, ReturnType<typeof emptyReview>>();
  for (const r of [...rows].sort((a, b) =>
    a.reportId < b.reportId
      ? -1
      : a.reportId > b.reportId
        ? 1
        : a.createdAt < b.createdAt
          ? -1
          : a.createdAt > b.createdAt
            ? 1
            : a.id < b.id
              ? -1
              : a.id > b.id
                ? 1
                : 0,
  )) {
    const previous = projections.get(r.reportId) ?? emptyReview();
    if (r.humanClassification === null && previous.humanClassification)
      throw new Error("ambiguous null-after-label");
    if (previous.revision >= 2147483647) throw new Error("revision capacity");
    const revision = previous.revision + 1;
    const event: ReviewEvent = {
      id: r.id,
      reportId: r.reportId,
      revision,
      schemaVersion: 1,
      actor: { userId: r.reviewerId },
      recordedAt: r.createdAt,
      humanClassification:
        r.humanClassification === null
          ? null
          : { text: r.humanClassification, source: "human" },
      decision: {
        outcome: r.decision,
        reason: r.reason,
        supersedesDecisionEventId: previous.decision?.eventId ?? null,
        assessedClassification:
          r.humanClassification === null ? null : { eventId: r.id, revision },
      },
    };
    events.push(event);
    projections.set(r.reportId, foldReview(previous, event));
  }
  return { events, projections };
}

describe("review migration structural checks — no PostgreSQL execution", () => {
  it("preserves both committed migrations byte-for-byte", () => {
    for (const [name, hash] of [
      [
        "20261027100225_field_inputs_and_reviews",
        "a96f7288351994ba0a2267902666632cb2cadc06213f87ef31daca602d8312fe",
      ],
      [
        "20261027104338_catch_value_cents_bigint",
        "ec14ef4e048c2e0d772f2ae57892989966e450a664167973f8301dcab63ce48e",
      ],
    ])
      expect(
        createHash("sha256")
          .update(readFileSync(`prisma/migrations/${name}/migration.sql`))
          .digest("hex"),
      ).toBe(hash);
  });
  it("names computed import outputs and source-qualifies import/projection ordering", () => {
    // Inspect the shipped statements, not parallel SQL. PostgreSQL can infer a
    // CASE output name from its ELSE cast, duplicating the direct revision cast.
    // This naming invariant is structural evidence, not PostgreSQL execution.
    const insert = executable.match(
      /INSERT INTO review_event\s*\([\s\S]*?\)\s*(SELECT[\s\S]*?);/,
    )?.[1];
    expect(insert).toBeDefined();
    expect(insert).toMatch(
      /CASE WHEN i\."humanClassification" IS NULL THEN NULL ELSE i\.revision::integer END AS "assessedClassificationRevision"/,
    );
    expect(insert).toMatch(/i\.revision::integer AS revision/);
    expect(insert).toMatch(
      /CASE WHEN i\."humanClassification" IS NULL THEN NULL ELSE i\.id END AS "assessedClassificationEventId"/,
    );
    expect(insert).toMatch(/i\.decision::text AS "decisionOutcome"/);
    expect(insert).toMatch(
      /FROM review_import_expected i ORDER BY i\."reportId",i\.revision$/,
    );
    const projection = executable.match(
      /CREATE TEMP TABLE review_projection_expected AS\s*([\s\S]*?);/,
    )?.[1];
    expect(projection).toBeDefined();
    expect(projection).toMatch(/DISTINCT ON \(i\."reportId"\)/);
    expect(projection).toMatch(/i\.revision::integer AS revision/);
    expect(projection).toMatch(/i\.decision::text AS state/);
    expect(projection).toMatch(
      /FROM review_import_expected i ORDER BY i\."reportId",i\.revision DESC$/,
    );
  });
  it("atomically locks before reading, preflights before import, asserts and freezes before commit", () => {
    expect(executable.trim()).toMatch(/^BEGIN;/);
    expect(executable.trim()).toMatch(/COMMIT;$/);
    expect(executable).toContain(
      "SET TRANSACTION ISOLATION LEVEL READ COMMITTED;",
    );
    expect(executable).toContain("SET LOCAL lock_timeout = '10s';");
    const lock = executable.indexOf(
      "LOCK TABLE report_review IN ACCESS EXCLUSIVE MODE;",
    );
    expect(lock).toBeGreaterThan(0);
    expect(lock).toBeLessThan(executable.indexOf("FROM report_review"));
    expect(executable.indexOf("Legacy review preflight")).toBeLessThan(
      executable.indexOf("CREATE TABLE review_event"),
    );
    expect(executable.indexOf("ambiguous null-after-label")).toBeLessThan(
      executable.indexOf("INSERT INTO review_event"),
    );
    expect(executable).toContain('id COLLATE "C"');
    expect(executable).toContain("row_number() OVER w");
    expect(executable).toContain("lag(id) OVER w");
    expect(executable).toContain("Legacy review import assertion failed");
    expect(executable).toContain(
      "Legacy review projection/order assertion failed",
    );
    expect(executable).toContain('count(DISTINCT "reportId")');
    expect(executable).toContain("max(revision)<>count(*)");
    expect(executable.indexOf("legacy_report_review_frozen")).toBeLessThan(
      executable.lastIndexOf("COMMIT;"),
    );
    expect(executable).not.toMatch(
      /\bDROP\b|\bIF\s+NOT\s+EXISTS\b|\bON\s+CONFLICT\b|\bDO\s+NOTHING\b|\bDELETE\s+FROM\b|\bUPDATE\s+report_review\s+SET\b/i,
    );
  });
  it("has exact ECMAScript trim, codepoint bounds, finite millisecond/year/ID/ref preflight and no actor requalification", () => {
    for (const code of [
      "0009",
      "000A",
      "000B",
      "000C",
      "000D",
      "0020",
      "00A0",
      "1680",
      "2000",
      "2001",
      "2002",
      "2003",
      "2004",
      "2005",
      "2006",
      "2007",
      "2008",
      "2009",
      "200A",
      "2028",
      "2029",
      "202F",
      "205F",
      "3000",
      "FEFF",
    ])
      expect(executable).toContain(`\\${code}`);
    expect(executable).toContain('value COLLATE "C" = btrim(value,');
    expect(executable).toContain("char_length(value) BETWEEN 1 AND maximum");
    expect(executable).not.toContain("[:space:]");
    for (const fragment of [
      'review_text_valid(l."reviewerId", 200)',
      "review_text_valid(l.reason, 2000)",
      'review_text_valid(l."humanClassification", 200)',
      "isfinite(value)",
      "0001-01-01",
      "10000-01-01",
      "value AT TIME ZONE 'UTC' = date_trunc('milliseconds', value AT TIME ZONE 'UTC')",
      "2147483647",
      'u.id=l."reviewerId"',
      'r.id=l."reportId"',
    ])
      expect(executable).toContain(fragment);
    expect(executable).not.toMatch(/emailVerified|SET\s+role|WHERE\s+role/i);
  });
  it("distinguishes imported provenance and validates exact JSON/legacy links; guards all immutable histories", () => {
    expect(executable).toContain(
      "source='canonical' AND \"legacyReviewId\" IS NULL",
    );
    expect(executable).toContain(
      "source='legacy' AND \"legacyReviewId\" IS NOT NULL",
    );
    expect(executable).toContain(
      '"legacyReviewId"=id AND "idempotencyKey" IS NULL AND "requestHash" IS NULL',
    );
    expect(executable).toContain(
      '"legacyReviewId" TEXT UNIQUE REFERENCES report_review(id) ON DELETE RESTRICT',
    );
    expect(executable).toContain("NEW.event IS DISTINCT FROM expected");
    for (const fragment of [
      "l.id=NEW.id",
      'l."reportId"=NEW."reportId"',
      'l."reviewerId"=NEW."actorUserId"',
      'l."createdAt"=NEW."recordedAt"',
      'l."humanClassification" COLLATE "C" IS NOT DISTINCT FROM NEW."humanClassification" COLLATE "C"',
      'l.reason COLLATE "C"=NEW."decisionReason" COLLATE "C"',
      'l.decision::text=NEW."decisionOutcome"',
    ])
      expect(executable).toContain(fragment);
    for (const table of ["review_event", "reviewer_provision_audit"]) {
      expect(executable).toContain(`BEFORE UPDATE OR DELETE ON ${table}`);
      expect(executable).toContain(`BEFORE TRUNCATE ON ${table}`);
    }
    expect(executable).toContain(
      "BEFORE INSERT OR UPDATE OR DELETE ON report_review",
    );
    expect(executable).toContain("BEFORE TRUNCATE ON report_review");
    expect(executable).toContain("CREATE TABLE report_review_state");
    expect(executable).not.toContain("CREATE TABLE report_review (");
  });
});

describe("legacy import reference specification — not SQL/PG evidence", () => {
  it("orders equal timestamps in ASCII ID order, retains revoked actor/original attribution, assesses same event and supersedes", () => {
    const a = row(1);
    const b = row(2, {
      reviewerId: "other-actor",
      decision: "rejected",
      humanClassification: "Glass",
      reason: "Second reason",
    });
    const { events, projections } = reference([b, a]);
    expect(events).toEqual([
      {
        id: a.id,
        reportId: R,
        revision: 1,
        schemaVersion: 1,
        actor: { userId: a.reviewerId },
        recordedAt: a.createdAt,
        humanClassification: { text: "Plastic", source: "human" },
        decision: {
          outcome: "verified",
          reason: a.reason,
          supersedesDecisionEventId: null,
          assessedClassification: { eventId: a.id, revision: 1 },
        },
      },
      {
        id: b.id,
        reportId: R,
        revision: 2,
        schemaVersion: 1,
        actor: { userId: b.reviewerId },
        recordedAt: b.createdAt,
        humanClassification: { text: "Glass", source: "human" },
        decision: {
          outcome: "rejected",
          reason: b.reason,
          supersedesDecisionEventId: a.id,
          assessedClassification: { eventId: b.id, revision: 2 },
        },
      },
    ]);
    expect(projections.get(R)).toEqual({
      revision: 2,
      state: "rejected",
      humanClassification: {
        ...events[1].humanClassification,
        eventId: b.id,
        revision: 2,
        actor: events[1].actor,
        recordedAt: b.createdAt,
      },
      decision: {
        ...events[1].decision,
        eventId: b.id,
        revision: 2,
        actor: events[1].actor,
        recordedAt: b.createdAt,
      },
      classificationChangedAfterDecision: false,
    });
    expect(
      reference([
        row(2, { createdAt: "2025-01-01T00:00:00.000Z" }),
        row(1),
      ]).events.map((e) => e.id),
    ).toEqual([id(2), id(1)]);
  });
  it("accepts null-only or null preceding label, independent reports and empty archive without invented assessments", () => {
    const result = reference([
      row(1, { humanClassification: null }),
      row(2, { humanClassification: null }),
      row(3, { reportId: S }),
    ]);
    expect(result.events).toHaveLength(3);
    expect(result.projections.size).toBe(2);
    expect(result.projections.get(R)).toMatchObject({
      revision: 2,
      humanClassification: null,
      decision: { assessedClassification: null },
    });
    expect(
      reference([row(1, { humanClassification: null }), row(2)]).events[1]
        .decision?.assessedClassification,
    ).toEqual({ eventId: id(2), revision: 2 });
    expect(reference([]).events).toEqual([]);
    expect(reference([]).projections.size).toBe(0);
  });
  it("rejects the entire ambiguous transition rather than erase, skip or invent", () => {
    const source = [row(1), row(2, { humanClassification: null })];
    const original = structuredClone(source);
    expect(() => reference(source)).toThrow("ambiguous null-after-label");
    expect(source).toEqual(original);
  });
  it("accepts Unicode codepoint bounds and non-trim U+0085; exact representable timestamp endpoints", () => {
    expect(
      reference([
        row(1, {
          humanClassification: "🐟".repeat(200),
          reason: "🐟".repeat(2000),
          createdAt: "0001-01-01T00:00:00.000Z",
        }),
      ]).events,
    ).toHaveLength(1);
    expect(
      reference([
        row(1, {
          humanClassification: "\u0085",
          createdAt: "9999-12-31T23:59:59.999Z",
        }),
      ]).events,
    ).toHaveLength(1);
  });
  it.each([
    "\t",
    "\n",
    "\v",
    "\f",
    "\r",
    " ",
    "\u00a0",
    "\u1680",
    "\u2000",
    "\u2001",
    "\u2002",
    "\u2003",
    "\u2004",
    "\u2005",
    "\u2006",
    "\u2007",
    "\u2008",
    "\u2009",
    "\u200a",
    "\u2028",
    "\u2029",
    "\u202f",
    "\u205f",
    "\u3000",
    "\ufeff",
  ])(
    "rejects ECMAScript trim character %j at either edge without normalizing",
    (edge) => {
      for (const value of [edge, `${edge}Text`, `Text${edge}`]) {
        expect(() =>
          reference([row(1, { humanClassification: value })]),
        ).toThrow();
        expect(() => reference([row(1, { reason: value })])).toThrow();
      }
    },
  );
  it.each([
    { humanClassification: "" },
    { humanClassification: "🐟".repeat(201) },
    { reason: "" },
    { reason: "🐟".repeat(2001) },
    { id: id(1).toUpperCase().replace("20000000", "ABC00000") },
    { id: "bad-id" },
    { reportId: id(50) },
    { reviewerId: "missing-actor" },
    { reviewerId: "x".repeat(201) },
    { idempotencyKey: "not-a-key" },
    { idempotencyKey: id(1).replace("-4000-", "-1000-") },
    { requestHash: "A".repeat(64) },
    { createdAt: "infinity" },
    { createdAt: "0000-01-01T00:00:00.000Z" },
    { createdAt: "+010000-01-01T00:00:00.000Z" },
    { createdAt: "2026-02-30T00:00:00.000Z" },
    { createdAt: "2026-10-01T00:00:00.000001Z" },
  ])("rejects invalid rows atomically: %j", (change) => {
    expect(() => reference([row(1), row(2, change)])).toThrow();
  });
  it("rejects duplicate IDs and actor-global keys rather than discarding rows", () => {
    expect(() => reference([row(1), row(1)])).toThrow();
    expect(() =>
      reference([row(1), row(2, { reportId: S, idempotencyKey: id(101) })]),
    ).toThrow();
  });
});
