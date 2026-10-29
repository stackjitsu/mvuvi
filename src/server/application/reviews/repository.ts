import { randomUUID } from "node:crypto";
import { ReviewerAuthorizationError } from "../../auth/reviewer-identity";
import { conflict } from "./errors";
import {
  emptyReview,
  foldReview,
  type ReviewCommand,
  type ReviewEvent,
  type ReviewSummary,
} from "./types";
import { requestHash } from "./validation";

export type AppendResult = { event: ReviewEvent; idempotentReplay: boolean };
export type AppendInput = {
  reportId: string;
  actorUserId: string;
  key: string;
  command: ReviewCommand;
};
export interface ReviewTransaction {
  lockReviewer(userId: string): Promise<boolean>;
  lockReport(reportId: string): Promise<boolean>;
  // Frozen historical keys are actor-global, unlike native report-scoped keys.
  legacyKeyReserved(input: AppendInput): Promise<boolean>;
  replay(
    input: AppendInput,
  ): Promise<{ hash: string; event: ReviewEvent } | null>;
  summary(reportId: string): Promise<ReviewSummary>;
  save(
    input: AppendInput,
    hash: string,
    event: ReviewEvent,
    summary: ReviewSummary,
  ): Promise<void>;
}
export interface ReviewRepository {
  summary(reportId: string): Promise<ReviewSummary>;
  transaction<T>(
    action: (transaction: ReviewTransaction) => Promise<T>,
  ): Promise<T>;
}
export async function appendReview(
  repository: ReviewRepository,
  input: AppendInput,
): Promise<AppendResult> {
  return repository.transaction(async (tx) => {
    if (!(await tx.lockReviewer(input.actorUserId)))
      throw new ReviewerAuthorizationError(403);
    if (!(await tx.lockReport(input.reportId))) {
      const { missing } = await import("./errors");
      missing();
    }
    if (await tx.legacyKeyReserved(input)) conflict("IDEMPOTENCY_CONFLICT");
    const hash = requestHash(input.command);
    const replay = await tx.replay(input);
    if (replay) {
      if (replay.hash !== hash) conflict("IDEMPOTENCY_CONFLICT");
      return { event: replay.event, idempotentReplay: true };
    }
    const previous = await tx.summary(input.reportId);
    if (previous.revision !== input.command.expectedRevision)
      conflict("REVIEW_REVISION_CONFLICT");
    const revision = previous.revision + 1;
    const id = randomUUID();
    const assessedClassification = input.command.humanClassification
      ? { eventId: id, revision }
      : previous.humanClassification
        ? {
            eventId: previous.humanClassification.eventId,
            revision: previous.humanClassification.revision,
          }
        : null;
    const event: ReviewEvent = {
      id,
      reportId: input.reportId,
      revision,
      schemaVersion: 1,
      actor: { userId: input.actorUserId },
      recordedAt: new Date().toISOString(),
      humanClassification: input.command.humanClassification
        ? { text: input.command.humanClassification, source: "human" }
        : null,
      decision: input.command.decision
        ? {
            ...input.command.decision,
            supersedesDecisionEventId: previous.decision?.eventId ?? null,
            assessedClassification,
          }
        : null,
    };
    await tx.save(input, hash, event, foldReview(previous, event));
    return { event, idempotentReplay: false };
  });
}

// Deterministic adapter for behavioral tests. Serializes transactions and commits a
// copy only after success; this is not evidence of PostgreSQL locking or triggers.
export class MemoryReviewRepository implements ReviewRepository {
  readonly users = new Map<string, { role: string; verified: boolean }>();
  readonly reports = new Set<string>();
  private summaries = new Map<string, ReviewSummary>();
  private events = new Map<string, { hash: string; event: ReviewEvent }>();
  private tail: Promise<unknown> = Promise.resolve();
  async summary(id: string) {
    return structuredClone(this.summaries.get(id) ?? emptyReview());
  }
  async history(id: string, after = 0, limit = 51): Promise<ReviewEvent[]> {
    return structuredClone(
      [...this.events.values()]
        .map((row) => row.event)
        .filter((event) => event.reportId === id && event.revision > after)
        .sort((a, b) => a.revision - b.revision)
        .slice(0, limit),
    );
  }
  transaction<T>(action: (tx: ReviewTransaction) => Promise<T>): Promise<T> {
    const run = this.tail.then(async () => {
      const summaries = structuredClone(this.summaries);
      const events = structuredClone(this.events);
      const replayKey = (i: AppendInput) =>
        JSON.stringify([i.reportId, i.actorUserId, i.key]);
      const result = await action({
        lockReviewer: async (id) =>
          this.users.get(id)?.role === "reviewer" &&
          this.users.get(id)?.verified === true,
        lockReport: async (id) => this.reports.has(id),
        legacyKeyReserved: async () => false,
        replay: async (i) => structuredClone(events.get(replayKey(i)) ?? null),
        summary: async (id) =>
          structuredClone(summaries.get(id) ?? emptyReview()),
        save: async (i, hash, event, summary) => {
          events.set(replayKey(i), { hash, event: structuredClone(event) });
          summaries.set(i.reportId, structuredClone(summary));
        },
      });
      this.summaries = summaries;
      this.events = events;
      return result;
    });
    this.tail = run.catch(() => undefined);
    return run;
  }
}
