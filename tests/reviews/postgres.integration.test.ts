import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client";
import { provisionReviewer } from "../../scripts/provision-reviewer";
import { createAuth, type AuthEmail } from "../../src/server/auth/config";
import { toReviewerIdentity } from "../../src/server/auth/reviewer-identity";
import { PostgresReviewRepository } from "../../src/server/application/reviews/postgres";
import { appendReview } from "../../src/server/application/reviews/repository";
import { PostgresReviewReadStore } from "../../src/server/application/reviews/service";
import {
  emptyReview,
  foldReview,
  type ReviewEvent,
} from "../../src/server/application/reviews/types";
import {
  sessionCookie,
  testBaseUrl,
  waitForEmailDelivery,
} from "../helpers/create-test-auth";
import { disposableReviewTarget } from "./postgres-target";

// Opt-in ONLY after separate authorization. This suite never installs migrations,
// loads dotenv, falls back to the app DB, disables triggers, or deletes history.
// Synthetic rows remain for inspection; destroy the entire disposable DB outside
// this suite after evidence review. Never run on a shared database.
const enabled = process.env.RUN_POSTGRES_REVIEW_INTEGRATION === "1";
describe.skipIf(!enabled)(
  "review transactions on authorized disposable PostgreSQL",
  () => {
    let pool: Pool;
    let prisma: PrismaClient;
    let repository: PostgresReviewRepository;
    let reads: PostgresReviewReadStore;
    const run = randomUUID();
    const reporterId = randomUUID();
    const actors = [randomUUID(), randomUUID()];

    beforeAll(async () => {
      const connectionString = disposableReviewTarget(process.env);
      pool = new Pool({
        connectionString,
        max: 4,
        connectionTimeoutMillis: 5000,
      });
      const target = await pool.query("SELECT current_database() AS name");
      expect(target.rows[0].name).toBe(
        decodeURIComponent(new URL(connectionString).pathname.slice(1)),
      );
      // Fail closed if the externally installed migration/immutable guards are absent.
      await pool.query(
        "SELECT 1 FROM report_review_state, report_review, review_event, reviewer_provision_audit LIMIT 0",
      );
      const triggers = await pool.query(
        "SELECT tgname FROM pg_trigger WHERE tgrelid IN ('review_event'::regclass,'reviewer_provision_audit'::regclass,'report_review'::regclass) AND NOT tgisinternal",
      );
      expect(triggers.rows.map((row) => row.tgname)).toEqual(
        expect.arrayContaining([
          "review_event_immutable",
          "review_event_no_truncate",
          "reviewer_provision_audit_immutable",
          "reviewer_provision_audit_no_truncate",
          "review_event_consistency",
          "legacy_report_review_frozen",
          "legacy_report_review_no_truncate",
        ]),
      );
      prisma = new PrismaClient({
        adapter: new PrismaPg({
          connectionString,
          max: 2,
          connectionTimeoutMillis: 5000,
        }),
      });
      repository = new PostgresReviewRepository(() => pool);
      reads = new PostgresReviewReadStore(() => pool);
      for (const id of [reporterId, ...actors]) {
        // Plain INSERT: a collision fails rather than modifying an existing account.
        await pool.query(
          'INSERT INTO "user" (id,name,email,"emailVerified",role,"createdAt","updatedAt") VALUES ($1,$2,$3,true,$4,now(),now())',
          [
            id,
            `Synthetic review ${run}`,
            `${id}@example.test`,
            id === reporterId ? "reporter" : "reviewer",
          ],
        );
      }
    });
    afterAll(async () => {
      await prisma?.$disconnect();
      await pool?.end();
    });

    async function report() {
      const id = randomUUID();
      await pool.query(
        'INSERT INTO report (id,"reporterId","observedAt","submittedAt",latitude,longitude,"photoStorageKey","photoMediaType","photoSha256","idempotencyKey","requestHash") VALUES ($1,$2,now(),now(),0,0,$3,\'image/jpeg\',$4,$5,$4)',
        [
          id,
          reporterId,
          `synthetic/${run}/${id}`,
          "a".repeat(64),
          randomUUID(),
        ],
      );
      return id;
    }
    function append(
      id: string,
      revision: number,
      actor: string = actors[0],
      key = randomUUID(),
    ) {
      return appendReview(repository, {
        reportId: id,
        actorUserId: actor,
        key,
        command: {
          expectedRevision: revision,
          humanClassification: "Synthetic classification",
        },
      });
    }

    it("uses distinct clients for same-revision races and same-key retries; no lost revisions", async () => {
      const a = await pool.connect();
      const b = await pool.connect();
      try {
        expect(
          (await a.query("SELECT pg_backend_pid() AS id")).rows[0].id,
        ).not.toBe((await b.query("SELECT pg_backend_pid() AS id")).rows[0].id);
      } finally {
        a.release();
        b.release();
      }
      const id = await report();
      const before = (
        await pool.query("SELECT * FROM report WHERE id=$1", [id])
      ).rows[0];
      const results = await Promise.allSettled([
        append(id, 0, actors[0]),
        append(id, 0, actors[1]),
      ]);
      expect(
        results.filter((result) => result.status === "fulfilled"),
      ).toHaveLength(1);
      expect(
        results.find((result) => result.status === "rejected"),
      ).toMatchObject({ reason: { code: "REVIEW_REVISION_CONFLICT" } });
      const key = randomUUID();
      const retries = await Promise.all([
        append(id, 1, actors[0], key),
        append(id, 1, actors[0], key),
      ]);
      expect(retries[0].event).toEqual(retries[1].event);
      expect(retries.map((result) => result.idempotentReplay).sort()).toEqual([
        false,
        true,
      ]);
      expect(
        (await reads.history(id, { after: 0, limit: 50 })).map(
          (event) => event.revision,
        ),
      ).toEqual([1, 2]);
      expect((await repository.summary(id)).revision).toBe(2);
      expect(
        (await pool.query("SELECT * FROM report WHERE id=$1", [id])).rows[0],
      ).toEqual(before);
      await expect(append(id, 2, actors[0], key)).rejects.toMatchObject({
        code: "IDEMPOTENCY_CONFLICT",
      });
    });

    it("rolls back failed constraints without consuming a revision or persisting an event", async () => {
      const id = await report();
      await expect(
        appendReview(repository, {
          reportId: id,
          actorUserId: actors[0],
          key: randomUUID(),
          command: {
            expectedRevision: 0,
            humanClassification: "x".repeat(201),
          },
        }),
      ).rejects.toMatchObject({ code: "23514" });
      expect((await repository.summary(id)).revision).toBe(0);
      expect(await reads.history(id, { after: 0, limit: 50 })).toEqual([]);
      // Throw after BOTH inserts to prove event/projection rollback, not only rejection before insertion.
      await expect(
        repository.transaction(async (tx) => {
          await tx.lockReviewer(actors[0]);
          await tx.lockReport(id);
          const input = {
            reportId: id,
            actorUserId: actors[0],
            key: randomUUID(),
            command: { expectedRevision: 0, humanClassification: "test" },
          };
          const event: ReviewEvent = {
            id: randomUUID(),
            reportId: id,
            revision: 1,
            schemaVersion: 1,
            actor: { userId: actors[0] },
            recordedAt: new Date().toISOString(),
            humanClassification: { text: "test", source: "human" },
            decision: null,
          };
          await tx.save(
            input,
            "b".repeat(64),
            event,
            foldReview(emptyReview(), event),
          );
          throw new Error("injected after event and projection writes");
        }),
      ).rejects.toThrow("injected after event and projection writes");
      expect(await reads.history(id, { after: 0, limit: 50 })).toEqual([]);
      expect((await repository.summary(id)).revision).toBe(0);
      expect((await append(id, 0)).event.revision).toBe(1);
    });

    it("preserves decision scope/supersession and database immutability/FK guards", async () => {
      const id = await report();
      const first = await appendReview(repository, {
        reportId: id,
        actorUserId: actors[0],
        key: randomUUID(),
        command: {
          expectedRevision: 0,
          humanClassification: "Plastic",
          decision: { outcome: "verified", reason: "Synthetic evidence" },
        },
      });
      await append(id, 1);
      expect(await repository.summary(id)).toMatchObject({
        state: "verified",
        classificationChangedAfterDecision: true,
        decision: {
          assessedClassification: { eventId: first.event.id, revision: 1 },
        },
      });
      const last = await appendReview(repository, {
        reportId: id,
        actorUserId: actors[1],
        key: randomUUID(),
        command: {
          expectedRevision: 2,
          decision: { outcome: "rejected", reason: "Synthetic reassessment" },
        },
      });
      expect(last.event.decision).toMatchObject({
        supersedesDecisionEventId: first.event.id,
        assessedClassification: { revision: 2 },
      });
      expect(
        (await repository.summary(id)).classificationChangedAfterDecision,
      ).toBe(false);
      for (const sql of [
        "UPDATE review_event SET revision=revision WHERE id=$1",
        "DELETE FROM review_event WHERE id=$1",
      ])
        await expect(pool.query(sql, [first.event.id])).rejects.toMatchObject({
          code: "23514",
        });
      await expect(
        pool.query("DELETE FROM report WHERE id=$1", [id]),
      ).rejects.toMatchObject({ code: "23503" });
      const other = await report();
      await append(other, 0);
      await expect(
        pool.query(
          'UPDATE report_review_state SET "currentDecisionEventId"=$1 WHERE "reportId"=$2',
          [first.event.id, other],
        ),
      ).rejects.toMatchObject({ code: "23503" });
      expect(
        (await reads.history(id, { after: 1, limit: 1 })).map(
          (event) => event.revision,
        ),
      ).toEqual([2, 3]); // store fetches limit+1
    });

    it("rejects inconsistent event JSON/provenance and prevents legacy-writer inserts", async () => {
      const id = await report();
      const first = await append(id, 0);
      const provenance = await pool.query(
        'SELECT source,"legacyReviewId","idempotencyKey","requestHash" FROM review_event WHERE id=$1',
        [first.event.id],
      );
      expect(provenance.rows[0]).toMatchObject({
        source: "canonical",
        legacyReviewId: null,
      });
      expect(provenance.rows[0].idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
      expect(provenance.rows[0].requestHash).toMatch(/^[0-9a-f]{64}$/);
      // Violates JSON/scalar equality before any immutable history is persisted.
      await expect(
        pool.query(
          `INSERT INTO review_event (id,"reportId","actorUserId",revision,"recordedAt","humanClassification","idempotencyKey","requestHash",event)
         VALUES ($1,$2,$3,2,$4,'tampered scalar',$5,$6,$7)`,
          [
            randomUUID(),
            id,
            actors[0],
            first.event.recordedAt,
            randomUUID(),
            "a".repeat(64),
            JSON.stringify(first.event),
          ],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      // The archived shape still exists, but the old application must fail, not write invisible history.
      await expect(
        pool.query(
          'INSERT INTO report_review (id,"reportId","reviewerId",decision,reason,"idempotencyKey","requestHash","createdAt") VALUES ($1,$2,$3,\'verified\',\'synthetic legacy writer\',$4,$5,now())',
          [randomUUID(), id, actors[0], randomUUID(), "a".repeat(64)],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      expect((await repository.summary(id)).revision).toBe(1);
      expect(await reads.history(id, { after: 0, limit: 50 })).toEqual([
        first.event,
      ]);
    });

    it("queues every ML state in stable keyset order and returns bounded safe attempts", async () => {
      const ids: string[] = [];
      for (const status of [
        "queued",
        "processing",
        "result_ready",
        "needs_review",
        "failed",
      ] as const) {
        const id = await report();
        ids.push(id);
        await pool.query('UPDATE report SET "submittedAt"=$1 WHERE id=$2', [
          "2099-01-01T00:00:00.000Z",
          id,
        ]);
        await prisma.classificationJob.create({
          data: { id: randomUUID(), reportId: id, status },
        });
      }
      const query = {
        state: "not_reviewed" as const,
        limit: 50,
        after: { submittedAt: "2098-01-01T00:00:00.000Z", id: randomUUID() },
      };
      const initial = await reads.queue(query);
      expect(initial.map((row) => row.id)).toEqual([...ids].sort());
      expect(
        (await reads.queue({ ...query, after: initial[1] })).map(
          (row) => row.id,
        ),
      ).toEqual(initial.slice(2).map((row) => row.id));
      await append(ids[0], 0);
      expect((await reads.queue(query)).map((row) => row.id)).toContain(ids[0]);
      await appendReview(repository, {
        reportId: ids[0],
        actorUserId: actors[0],
        key: randomUUID(),
        command: {
          expectedRevision: 1,
          decision: { outcome: "verified", reason: "Synthetic queue check" },
        },
      });
      expect((await reads.queue(query)).map((row) => row.id)).not.toContain(
        ids[0],
      );
      expect(
        (await reads.queue({ ...query, state: "verified" })).map(
          (row) => row.id,
        ),
      ).toEqual([ids[0]]);
      const job = await prisma.classificationJob.findUniqueOrThrow({
        where: { reportId: ids[4] },
      });
      for (const attemptNumber of [1, 2, 3])
        await prisma.classificationAttempt.create({
          data: {
            id: randomUUID(),
            jobId: job.id,
            attemptNumber,
            startedAt: new Date(),
            errorCode: "raw-secret-provider-code",
            errorMessage: "provider-secret-must-never-leak",
            retryable: true,
          },
        });
      const attempts = await reads.attempts(ids[4], { after: 1, limit: 1 });
      expect(attempts.map((attempt) => attempt.attemptNumber)).toEqual([2, 3]);
      expect(attempts[0].error?.code).toBe("CLASSIFICATION_FAILED");
      expect(JSON.stringify(attempts)).not.toContain("secret");
      expect(
        (
          await prisma.classificationJob.findUniqueOrThrow({
            where: { id: job.id },
          })
        ).status,
      ).toBe("failed");
    });

    it("grants AND revokes atomically with immutable audit; dry-run/no-op and rollback do not invent audit", async () => {
      const id = randomUUID();
      await pool.query(
        'INSERT INTO "user" (id,name,email,"emailVerified",role,"createdAt","updatedAt") VALUES ($1,$2,$3,true,\'reporter\',now(),now())',
        [id, `Synthetic operator ${run}`, `${id}@example.test`],
      );
      const request = {
        userId: id,
        role: "reviewer" as const,
        operator: "synthetic-operator",
        reason: "Synthetic authorized test",
        apply: false,
      };
      expect(await provisionReviewer(pool, request)).toMatchObject({
        mode: "dry-run",
        action: "grant",
      });
      expect(
        (await pool.query('SELECT role FROM "user" WHERE id=$1', [id])).rows[0]
          .role,
      ).toBe("reporter");
      await expect(
        provisionReviewer(pool, {
          ...request,
          apply: true,
          reason: "x".repeat(2001),
        }),
      ).rejects.toMatchObject({ code: "23514" });
      expect(
        (await pool.query('SELECT role FROM "user" WHERE id=$1', [id])).rows[0]
          .role,
      ).toBe("reporter");
      expect(
        await provisionReviewer(pool, { ...request, apply: true }),
      ).toMatchObject({ action: "grant" });
      expect(
        await provisionReviewer(pool, { ...request, apply: true }),
      ).toMatchObject({ action: "no-op" });
      expect(
        await provisionReviewer(pool, {
          ...request,
          role: "reporter",
          apply: true,
        }),
      ).toMatchObject({ action: "revoke" });
      const audit = await pool.query(
        'SELECT * FROM reviewer_provision_audit WHERE "targetUserId"=$1 ORDER BY "recordedAt",id',
        [id],
      );
      expect(audit.rows).toHaveLength(2);
      expect(audit.rows.map((row) => [row.previousRole, row.newRole])).toEqual([
        ["reporter", "reviewer"],
        ["reviewer", "reporter"],
      ]);
      for (const sql of [
        "UPDATE reviewer_provision_audit SET reason=reason WHERE id=$1",
        "DELETE FROM reviewer_provision_audit WHERE id=$1",
      ])
        await expect(pool.query(sql, [audit.rows[0].id])).rejects.toMatchObject(
          { code: "23514" },
        );
      await pool.query('UPDATE "user" SET "emailVerified"=false WHERE id=$1', [
        id,
      ]);
      await expect(
        provisionReviewer(pool, { ...request, apply: true }),
      ).rejects.toThrow("verified reporter or reviewer");
      await pool.query(
        'UPDATE "user" SET "emailVerified"=true,role=\'admin\' WHERE id=$1',
        [id],
      );
      await expect(
        provisionReviewer(pool, { ...request, apply: true }),
      ).rejects.toThrow("verified reporter or reviewer");
    });

    it("maps real persisted Better Auth sessions and rechecks revocation inside append", async () => {
      const emails: AuthEmail[] = [];
      const auth = createAuth({
        database: prismaAdapter(prisma, {
          provider: "postgresql",
          transaction: true,
        }),
        sendEmail: async (email) => {
          emails.push(email);
        },
        baseURL: testBaseUrl,
        secret: "synthetic-review-test-secret-at-least-32-characters",
      });
      const email = `review-session-${randomUUID()}@example.test`;
      const post = (path: string, body: object) =>
        auth.handler(
          new Request(`${testBaseUrl}/api/auth${path}`, {
            method: "POST",
            headers: {
              origin: testBaseUrl,
              "content-type": "application/json",
            },
            body: JSON.stringify(body),
          }),
        );
      const signup = await post("/sign-up/email", {
        name: `Synthetic review session ${run}`,
        email,
        password: "synthetic-password-48",
        role: "reviewer",
      });
      expect(signup.status).toBe(200);
      const user = (await signup.json()).user;
      expect(user.role).toBe("reporter");
      await waitForEmailDelivery();
      const link = emails
        .find((message) => message.to === email)
        ?.text.match(/https?:\/\/\S+/)?.[0];
      expect(link).toBeDefined();
      expect((await auth.handler(new Request(link!))).status).toBeLessThan(400);
      const signin = await post("/sign-in/email", {
        email,
        password: "synthetic-password-48",
      });
      expect(signin.status).toBe(200);
      const headers = new Headers({ cookie: sessionCookie(signin) });
      expect((await auth.api.getSession({ headers }))?.user.emailVerified).toBe(
        true,
      );
      const identity = async () =>
        toReviewerIdentity(
          (await auth.api.getSession({ headers }))?.user ?? null,
        );
      await expect(identity()).rejects.toMatchObject({ status: 403 });
      const request = {
        userId: user.id as string,
        role: "reviewer" as const,
        operator: "synthetic-operator",
        reason: "Synthetic staff session test",
        apply: true,
      };
      await provisionReviewer(pool, request);
      const actor = await identity();
      expect(actor.userId).toBe(user.id);
      const id = await report();
      const key = randomUUID();
      await append(id, 0, actor.userId, key);
      await provisionReviewer(pool, { ...request, role: "reporter" });
      await expect(identity()).rejects.toMatchObject({ status: 403 });
      // Even a previously captured actor cannot replay after persisted revocation.
      await expect(append(id, 0, actor.userId, key)).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        append(id, 1, actor.userId, randomUUID()),
      ).rejects.toMatchObject({
        status: 403,
      });
      expect((await repository.summary(id)).revision).toBe(1);
    }, 60000);
  },
);
