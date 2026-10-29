import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PostgresReviewRepository } from "../../src/server/application/reviews/postgres";
import {
  appendReview,
  type AppendInput,
} from "../../src/server/application/reviews/repository";
import {
  emptyReview,
  foldReview,
  type ReviewEvent,
  type ReviewSummary,
} from "../../src/server/application/reviews/types";

const wire = vi.hoisted(() => ({
  connect: vi.fn(),
  query: vi.fn(),
  release: vi.fn(),
}));
vi.mock("pg", () => ({
  Pool: class {
    connect = wire.connect;
    query = wire.query;
  },
}));

// Parameter-aware SQL adapter integration, NOT PostgreSQL execution/locking evidence.
// Predicates are evaluated against rows using their actual placeholder bindings.
const A = "historical-actor-a";
const B = "current-actor-b";
const X = "10000000-0000-4000-8000-000000000001";
const Y = "10000000-0000-4000-8000-000000000002";
const K = "20000000-0000-4000-8000-000000000001";
const legacy = {
  id: "30000000-0000-4000-8000-000000000001",
  reportId: X,
  reviewerId: A,
  idempotencyKey: K,
  createdAt: "2026-10-01T00:00:00.000Z",
  humanClassification: "Plastic",
  reason: "Historical inspection",
  decision: "verified" as const,
};
const imported: ReviewEvent = {
  id: legacy.id,
  reportId: legacy.reportId,
  actor: { userId: legacy.reviewerId },
  revision: 1,
  schemaVersion: 1,
  recordedAt: legacy.createdAt,
  humanClassification: { text: legacy.humanClassification, source: "human" },
  decision: {
    outcome: legacy.decision,
    reason: legacy.reason,
    supersedesDecisionEventId: null,
    assessedClassification: { eventId: legacy.id, revision: 1 },
  },
};
type Row = {
  source: "canonical" | "legacy";
  reportId: string;
  actorUserId: string;
  idempotencyKey: string | null;
  requestHash: string | null;
  event: ReviewEvent;
};
let rows: Row[];
let summaries: Map<string, ReviewSummary>;
let revoked: boolean;
let repository: PostgresReviewRepository;
function predicatesMatch(
  sql: string,
  params: unknown[],
  row: Record<string, unknown>,
) {
  const predicates = [...sql.matchAll(/"(\w+)"\s*=\s*\$(\d+)/g)];
  if (!predicates.length)
    throw new Error("Unrecognized unparameterized predicate");
  return predicates.every(
    ([, field, index]) => row[field] === params[Number(index) - 1],
  );
}
function input(
  reportId = X,
  actorUserId = A,
  key = K,
  expectedRevision = 1,
): AppendInput {
  return {
    reportId,
    actorUserId,
    key,
    command: { expectedRevision, humanClassification: "New human assessment" },
  };
}
function reservationCalls() {
  return wire.query.mock.calls.filter(([sql]) =>
    /FROM report_review\b/.test(sql),
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  revoked = false;
  // Imported history has no canonical key/hash: never manufacture a native replay.
  rows = [
    {
      source: "legacy",
      reportId: X,
      actorUserId: A,
      idempotencyKey: null,
      requestHash: null,
      event: imported,
    },
  ];
  summaries = new Map([[X, foldReview(emptyReview(), imported)]]);
  wire.connect.mockResolvedValue({ query: wire.query, release: wire.release });
  wire.query.mockImplementation(async (sql: string, params: unknown[] = []) => {
    let result: unknown[] = [];
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [], rowCount: 0 };
    if (/FROM "user"/.test(sql))
      result = [
        {
          role: revoked && params[0] === A ? "reporter" : "reviewer",
          emailVerified: true,
        },
      ];
    else if (/FROM report WHERE/.test(sql))
      result = [X, Y].includes(String(params[0])) ? [{ id: params[0] }] : [];
    else if (/FROM report_review\b/.test(sql))
      result = predicatesMatch(sql, params, legacy) ? [{ "?column?": 1 }] : [];
    else if (/FROM review_event/.test(sql)) {
      result = rows.filter(
        (row) =>
          predicatesMatch(sql, params, row) &&
          (!/source\s*=\s*'canonical'/.test(sql) || row.source === "canonical"),
      );
    } else if (/SELECT summary FROM report_review_state/.test(sql))
      result = summaries.has(String(params[0]))
        ? [{ summary: summaries.get(String(params[0])) }]
        : [];
    else if (/INSERT INTO review_event/.test(sql)) {
      const event: ReviewEvent = JSON.parse(String(params[13]));
      rows.push({
        source: "canonical",
        reportId: String(params[1]),
        actorUserId: String(params[2]),
        idempotencyKey: String(params[11]),
        requestHash: String(params[12]),
        event,
      });
    } else if (/INSERT INTO report_review_state/.test(sql))
      summaries.set(String(params[0]), JSON.parse(String(params[5])));
    else throw new Error(`Unexpected SQL: ${sql}`);
    return { rows: result, rowCount: result.length };
  });
  repository = new PostgresReviewRepository(() => new Pool());
});

describe("frozen actor-global legacy key reservation (F1)", () => {
  it.each([X, Y])(
    "A/K conflicts without append on report %s; predicates and bindings cannot drift",
    async (reportId) => {
      await expect(
        appendReview(repository, input(reportId)),
      ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
      expect(rows).toHaveLength(1);
      const [[sql, params]] = reservationCalls();
      expect(sql).toMatch(/"reviewerId"\s*=\s*\$1/);
      expect(sql).toMatch(/"idempotencyKey"\s*=\s*\$2/);
      expect(sql).not.toMatch(/reportId/);
      expect(params).toEqual([A, K]);
      const statements = wire.query.mock.calls.map(([query]) => query);
      expect(statements[0]).toBe("BEGIN");
      expect(statements[1]).toMatch(/FROM "user".*FOR UPDATE/);
      expect(statements[2]).toMatch(/FROM report .*FOR UPDATE/);
      expect(statements[3]).toBe(sql);
      expect(statements.at(-1)).toBe("ROLLBACK");
      expect(statements.some((s) => /FROM review_event|INSERT/.test(s))).toBe(
        false,
      );
    },
  );
  it("B/K succeeds despite A's reservation, while A/fresh continues imported revision and attribution", async () => {
    const b = await appendReview(repository, input(X, B));
    expect(b.event).toMatchObject({ revision: 2, actor: { userId: B } });
    expect(reservationCalls()[0][1]).toEqual([B, K]);
    const a = await appendReview(repository, input(X, A, randomUUID(), 2));
    expect(a.event.revision).toBe(3);
    expect(summaries.get(X)).toMatchObject({
      revision: 3,
      decision: { eventId: legacy.id },
      classificationChangedAfterDecision: true,
    });
    expect(rows).toHaveLength(3);
    const replaySql = wire.query.mock.calls.find(([sql]) =>
      /FROM review_event/.test(sql),
    )?.[0];
    expect(replaySql).toMatch(/source\s*=\s*'canonical'/);
    expect(replaySql).toContain(
      '"reportId"=$1 AND "actorUserId"=$2 AND "idempotencyKey"=$3',
    );
  });
  it("A/fresh directly continues the imported revision", async () => {
    expect(
      (await appendReview(repository, input(X, A, randomUUID()))).event
        .revision,
    ).toBe(2);
  });
  it("rechecks revocation before ANY reservation or replay (including legacy retry)", async () => {
    revoked = true;
    await expect(appendReview(repository, input())).rejects.toMatchObject({
      status: 403,
    });
    expect(reservationCalls()).toEqual([]);
    expect(
      wire.query.mock.calls.some(([sql]) =>
        /FROM report WHERE|FROM review_event|INSERT/.test(sql),
      ),
    ).toBe(false);
    expect(rows).toHaveLength(1);
  });
});
describe("native keys retain native semantics", () => {
  it("allows cross-report reuse and exact retries after later events, with source=canonical replay", async () => {
    const key = randomUUID();
    const firstInput = input(X, A, key);
    const first = await appendReview(repository, firstInput);
    await appendReview(repository, input(X, B, randomUUID(), 2));
    const other = await appendReview(repository, input(Y, A, key, 0));
    expect(other.event.reportId).toBe(Y);
    const retry = await appendReview(repository, firstInput);
    expect(retry).toEqual({ event: first.event, idempotentReplay: true });
    expect(summaries.get(X)?.revision).toBe(3);
    expect(rows).toHaveLength(4);
    await expect(
      appendReview(repository, input(X, A, key, 3)),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
    revoked = true;
    const count = reservationCalls().length;
    await expect(appendReview(repository, firstInput)).rejects.toMatchObject({
      status: 403,
    });
    expect(reservationCalls()).toHaveLength(count);
  });
});
