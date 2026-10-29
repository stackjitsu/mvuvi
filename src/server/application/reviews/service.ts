import type { ReviewerIdentity } from "../../auth/reviewer-identity";
import type { ReportService } from "../reports/service";
import { parseSuggestion } from "../reports/repository";
import { toReportRepresentation } from "../reports/types";
import { appendReview, type ReviewRepository } from "./repository";
import type { Queryable } from "./postgres";
import type {
  AiAttempt,
  HistoryQuery,
  Page,
  ReviewCommand,
  ReviewEvent,
  ReviewerReport,
  ReviewQuery,
} from "./types";
import { encodeCursor } from "./validation";

export interface ReviewReadStore {
  queue(query: ReviewQuery): Promise<{ id: string; submittedAt: string }[]>;
  history(id: string, query: HistoryQuery): Promise<ReviewEvent[]>;
  attempts(id: string, query: HistoryQuery): Promise<AiAttempt[]>;
}
export class ReviewService {
  constructor(
    private readonly repository: ReviewRepository,
    private readonly reads: ReviewReadStore,
    private readonly reports: ReportService,
  ) {}
  async list(query: ReviewQuery): Promise<Page<ReviewerReport>> {
    const rows = await this.reads.queue(query);
    const selected = rows.slice(0, query.limit);
    const last = selected.at(-1);
    return {
      items: await Promise.all(selected.map((row) => this.detail(row.id))),
      nextCursor:
        rows.length > query.limit && last
          ? encodeCursor({
              v: 1,
              state: query.state,
              submittedAt: last.submittedAt,
              id: last.id,
            })
          : null,
    };
  }
  async detail(id: string): Promise<ReviewerReport> {
    const report = toReportRepresentation(
      await this.reports.reviewerDetail(id),
    );
    // Existing persisted provider error messages are not trusted for reviewer output.
    if (report.classification.lastError)
      report.classification.lastError = safeError(
        report.classification.lastError.code,
        report.classification.lastError.retryable,
      );
    return {
      ...report,
      photo: { href: `/api/v1/reviewer/reports/${id}/photo` },
      review: await this.repository.summary(id),
    };
  }
  photo(id: string) {
    return this.reports.reviewerPrivatePhoto(id);
  }
  async reporterSummary(userId: string, id: string) {
    await this.reports.detail(userId, id);
    return this.repository.summary(id);
  }
  async history(id: string, query: HistoryQuery): Promise<Page<ReviewEvent>> {
    await this.reports.reviewerDetail(id);
    const rows = await this.reads.history(id, query);
    const items = rows.slice(0, query.limit);
    return {
      items,
      nextCursor:
        rows.length > query.limit
          ? encodeCursor({
              v: 1,
              reportId: id,
              kind: "events",
              after: items.at(-1)!.revision,
            })
          : null,
    };
  }
  async attempts(id: string, query: HistoryQuery): Promise<Page<AiAttempt>> {
    await this.reports.reviewerDetail(id);
    const rows = await this.reads.attempts(id, query);
    const items = rows.slice(0, query.limit);
    return {
      items,
      nextCursor:
        rows.length > query.limit
          ? encodeCursor({
              v: 1,
              reportId: id,
              kind: "attempts",
              after: items.at(-1)!.attemptNumber,
            })
          : null,
    };
  }
  append(
    actor: ReviewerIdentity,
    id: string,
    key: string,
    command: ReviewCommand,
  ) {
    return appendReview(this.repository, {
      reportId: id,
      actorUserId: actor.userId,
      key,
      command,
    });
  }
}
const SAFE_CODES = new Set([
  "CLASSIFICATION_TIMEOUT",
  "ML_TIMEOUT",
  "ML_UNAVAILABLE",
  "INVALID_RESPONSE",
  "CLAIM_LEASE_EXPIRED",
  "CLASSIFICATION_FAILED",
]);
function safeError(code: string, retryable: boolean) {
  return {
    code: SAFE_CODES.has(code) ? code : "CLASSIFICATION_FAILED",
    message: "The AI attempt did not complete successfully.",
    retryable,
  };
}
export class PostgresReviewReadStore implements ReviewReadStore {
  constructor(private readonly database: () => Queryable) {}
  async queue(query: ReviewQuery) {
    const rows = await this.database().query<{ id: string; submittedAt: Date }>(
      `SELECT r.id,r."submittedAt" FROM report r LEFT JOIN report_review_state v ON v."reportId"=r.id WHERE ($1='all' OR coalesce(v.state,'not_reviewed')=$1) AND ($2::timestamptz IS NULL OR (r."submittedAt",r.id)>($2::timestamptz,$3::text)) ORDER BY r."submittedAt" ASC,r.id ASC LIMIT $4`,
      [
        query.state,
        query.after?.submittedAt ?? null,
        query.after?.id ?? null,
        query.limit + 1,
      ],
    );
    return rows.rows.map((row) => ({
      id: row.id,
      submittedAt: row.submittedAt.toISOString(),
    }));
  }
  async history(id: string, query: HistoryQuery) {
    return (
      await this.database().query<{ event: ReviewEvent }>(
        'SELECT event FROM review_event WHERE "reportId"=$1 AND revision>$2 ORDER BY revision ASC LIMIT $3',
        [id, query.after, query.limit + 1],
      )
    ).rows.map((row) => row.event);
  }
  async attempts(id: string, query: HistoryQuery): Promise<AiAttempt[]> {
    const rows = await this.database().query(
      `SELECT a.* FROM classification_attempt a JOIN classification_job j ON j.id=a."jobId" WHERE j."reportId"=$1 AND a."attemptNumber">$2 ORDER BY a."attemptNumber" ASC LIMIT $3`,
      [id, query.after, query.limit + 1],
    );
    return rows.rows.map((row) => ({
      attemptNumber: row.attemptNumber,
      startedAt: row.startedAt.toISOString(),
      finishedAt: row.finishedAt?.toISOString() ?? null,
      outcome: ["completed", "needs_review", "no_match"].includes(row.outcome)
        ? row.outcome
        : null,
      error: row.errorCode
        ? safeError(row.errorCode, row.retryable === true)
        : null,
      durationMs: row.durationMs,
      contractVersion: row.contractVersion,
      model:
        row.modelId || row.modelVersion
          ? { id: row.modelId, version: row.modelVersion }
          : null,
      suggestion: parseSuggestion(row.result),
    }));
  }
}
