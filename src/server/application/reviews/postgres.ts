import { Pool, type PoolClient } from "pg";
import type {
  AppendInput,
  ReviewRepository,
  ReviewTransaction,
} from "./repository";
import { emptyReview, type ReviewEvent, type ReviewSummary } from "./types";

let pool: Pool | undefined;
export function reviewPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("Database unavailable.");
  return (pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 5000,
  }));
}
export type Queryable = Pick<Pool, "query">;
export async function readSummary(
  db: Queryable,
  reportId: string,
): Promise<ReviewSummary> {
  const result = await db.query<{ summary: ReviewSummary }>(
    'SELECT summary FROM report_review_state WHERE "reportId"=$1',
    [reportId],
  );
  return result.rows[0]?.summary ?? emptyReview();
}
export class PostgresReviewRepository implements ReviewRepository {
  constructor(private readonly provider: () => Pool = reviewPool) {}
  summary(id: string) {
    return readSummary(this.provider(), id);
  }
  async transaction<T>(
    action: (tx: ReviewTransaction) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const client = await this.provider().connect();
      try {
        await client.query("BEGIN");
        const result = await action(transaction(client));
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        const code =
          error && typeof error === "object" && "code" in error
            ? error.code
            : null;
        if (attempt < 2 && (code === "40001" || code === "40P01")) continue;
        throw error;
      } finally {
        client.release();
      }
    }
  }
}
function transaction(db: PoolClient): ReviewTransaction {
  return {
    async lockReviewer(id) {
      const result = await db.query(
        'SELECT role, "emailVerified" FROM "user" WHERE id=$1 FOR UPDATE',
        [id],
      );
      return (
        result.rows[0]?.role === "reviewer" &&
        result.rows[0]?.emailVerified === true
      );
    },
    async lockReport(id) {
      return (
        (await db.query("SELECT id FROM report WHERE id=$1 FOR UPDATE", [id]))
          .rowCount === 1
      );
    },
    async legacyKeyReserved(input) {
      const result = await db.query(
        'SELECT 1 FROM report_review WHERE "reviewerId"=$1 AND "idempotencyKey"=$2',
        [input.actorUserId, input.key],
      );
      return result.rows.length > 0;
    },
    async replay(input) {
      const result = await db.query<{
        requestHash: string;
        event: ReviewEvent;
      }>(
        'SELECT "requestHash", event FROM review_event WHERE source=\'canonical\' AND "reportId"=$1 AND "actorUserId"=$2 AND "idempotencyKey"=$3',
        [input.reportId, input.actorUserId, input.key],
      );
      const row = result.rows[0];
      return row ? { hash: row.requestHash, event: row.event } : null;
    },
    summary: (id) => readSummary(db, id),
    save: (input, hash, event, summary) =>
      save(db, input, hash, event, summary),
  };
}
async function save(
  db: PoolClient,
  input: AppendInput,
  hash: string,
  event: ReviewEvent,
  summary: ReviewSummary,
) {
  await db.query(
    `INSERT INTO review_event (id,"reportId","actorUserId",revision,"schemaVersion","recordedAt","humanClassification","decisionOutcome","decisionReason","supersedesDecisionEventId","assessedClassificationEventId","assessedClassificationRevision","idempotencyKey","requestHash",event) VALUES ($1,$2,$3,$4,1,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [
      event.id,
      event.reportId,
      event.actor.userId,
      event.revision,
      event.recordedAt,
      event.humanClassification?.text ?? null,
      event.decision?.outcome ?? null,
      event.decision?.reason ?? null,
      event.decision?.supersedesDecisionEventId ?? null,
      event.decision?.assessedClassification?.eventId ?? null,
      event.decision?.assessedClassification?.revision ?? null,
      input.key,
      hash,
      JSON.stringify(event),
    ],
  );
  await db.query(
    `INSERT INTO report_review_state ("reportId",revision,state,"currentClassificationEventId","currentDecisionEventId",summary) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT ("reportId") DO UPDATE SET revision=EXCLUDED.revision,state=EXCLUDED.state,"currentClassificationEventId"=EXCLUDED."currentClassificationEventId","currentDecisionEventId"=EXCLUDED."currentDecisionEventId",summary=EXCLUDED.summary`,
    [
      input.reportId,
      summary.revision,
      summary.state,
      summary.humanClassification?.eventId ?? null,
      summary.decision?.eventId ?? null,
      JSON.stringify(summary),
    ],
  );
}
