import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { appendReview } from "../../src/server/application/reviews/repository";
import {
  command,
  encodeCursor,
  historyQuery,
  queueQuery,
  readCommand,
  requestHash,
} from "../../src/server/application/reviews/validation";
import { parseProvisionArgs } from "../../scripts/provision-reviewer";
import { reviewFixture } from "../reviews/fixture";
import { disposableReviewTarget } from "../reviews/postgres-target";

describe("review append behavior", () => {
  it("preserves decisions but warns when classification changes; reversal supersedes decisions only", async () => {
    const f = await reviewFixture();
    const original = structuredClone(f.report);
    const first = await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 0,
      humanClassification: "Plastic",
      decision: { outcome: "verified", reason: "Inspected evidence" },
    });
    expect(first.event.decision?.assessedClassification).toEqual({
      eventId: first.event.id,
      revision: 1,
    });
    await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 1,
      humanClassification: "Mixed waste",
    });
    const changed = await f.repository.summary(f.report.id);
    expect(changed.state).toBe("verified");
    expect(changed.classificationChangedAfterDecision).toBe(true);
    const reversal = await f.service.append(
      f.actor,
      f.report.id,
      randomUUID(),
      {
        expectedRevision: 2,
        decision: { outcome: "rejected", reason: "Reconsidered evidence" },
      },
    );
    expect(reversal.event.decision?.supersedesDecisionEventId).toBe(
      first.event.id,
    );
    expect(reversal.event.decision?.assessedClassification?.revision).toBe(2);
    expect(
      (await f.repository.summary(f.report.id))
        .classificationChangedAfterDecision,
    ).toBe(false);
    expect(await f.repository.history(f.report.id)).toHaveLength(3);
    expect(f.report).toEqual(original);
  });
  it("allows decisions without classification; retries original event despite newer history", async () => {
    const f = await reviewFixture();
    const key = randomUUID();
    const c = {
      expectedRevision: 0,
      decision: { outcome: "verified" as const, reason: "Visible evidence" },
    };
    const first = await f.service.append(f.actor, f.report.id, key, c);
    expect(first.event.decision?.assessedClassification).toBeNull();
    await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 1,
      humanClassification: "Glass",
    });
    expect(await f.service.append(f.actor, f.report.id, key, c)).toEqual({
      event: first.event,
      idempotentReplay: true,
    });
    await expect(
      f.service.append(f.actor, f.report.id, key, {
        ...c,
        expectedRevision: 2,
      }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  });
  it("serializes same-revision competitors and same-key retries without lost revisions", async () => {
    const f = await reviewFixture();
    const command = { expectedRevision: 0, humanClassification: "Glass" };
    const results = await Promise.allSettled([
      f.service.append(f.actor, f.report.id, randomUUID(), command),
      f.service.append(f.actor, f.report.id, randomUUID(), command),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await f.repository.history(f.report.id)).toHaveLength(1);
    const key = randomUUID();
    const next = { expectedRevision: 1, humanClassification: "Mixed" };
    const retries = await Promise.all([
      f.service.append(f.actor, f.report.id, key, next),
      f.service.append(f.actor, f.report.id, key, next),
    ]);
    expect(retries[0].event).toEqual(retries[1].event);
    expect(retries.map((r) => r.idempotentReplay)).toEqual([false, true]);
  });
  it("rolls back copy-on-commit and rechecks role even for replay", async () => {
    const f = await reviewFixture();
    const key = randomUUID();
    const c = { expectedRevision: 0, humanClassification: "Glass" };
    await expect(
      f.repository.transaction(async (tx) => {
        await tx.save(
          {
            reportId: f.report.id,
            actorUserId: f.actor.userId,
            key,
            command: c,
          },
          "hash",
          {
            id: randomUUID(),
            reportId: f.report.id,
            revision: 1,
            schemaVersion: 1,
            actor: f.actor,
            recordedAt: new Date().toISOString(),
            humanClassification: { text: "test", source: "human" },
            decision: null,
          },
          { ...(await tx.summary(f.report.id)), revision: 1 },
        );
        throw new Error("Injected failure");
      }),
    ).rejects.toThrow("Injected failure");
    expect((await f.repository.summary(f.report.id)).revision).toBe(0);
    await appendReview(f.repository, {
      reportId: f.report.id,
      actorUserId: f.actor.userId,
      key,
      command: c,
    });
    f.repository.users.set(f.actor.userId, {
      role: "reporter",
      verified: true,
    });
    await expect(
      f.service.append(f.actor, f.report.id, key, c),
    ).rejects.toMatchObject({ status: 403 });
  });
  it.each([
    "queued",
    "processing",
    "result_ready",
    "needs_review",
    "failed",
  ] as const)("reviews %s independently of AI state", async (state) => {
    const f = await reviewFixture();
    f.report.classificationStatus = state;
    expect(
      (await f.service.list({ state: "not_reviewed", limit: 20, after: null }))
        .items[0].classification.status,
    ).toBe(state);
    await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 0,
      humanClassification: "Human text",
    });
    expect(
      (await f.service.list({ state: "not_reviewed", limit: 20, after: null }))
        .items,
    ).toHaveLength(1);
  });
});
describe("strict review input", () => {
  it("requires explicit disposable PostgreSQL target and acknowledgment without app DB fallback", () => {
    for (const env of [
      { DATABASE_URL: "postgres://localhost/production" },
      { REVIEW_TEST_DATABASE_URL: "postgres://localhost/production" },
      {
        REVIEW_TEST_DATABASE_URL:
          "postgres://localhost/mvuvi_review_disposable_test",
      },
      {
        REVIEW_TEST_DATABASE_URL:
          "postgres://localhost/mvuvi_review_disposable_test?options=unsafe",
        REVIEW_TEST_DISPOSABLE_ACK:
          "authorized-disposable:mvuvi_review_disposable_test",
      },
    ])
      expect(() => disposableReviewTarget(env)).toThrow();
    const url = "postgres://localhost/mvuvi_review_disposable_test";
    expect(
      disposableReviewTarget({
        REVIEW_TEST_DATABASE_URL: url,
        REVIEW_TEST_DISPOSABLE_ACK:
          "authorized-disposable:mvuvi_review_disposable_test",
      }),
    ).toBe(url);
  });
  it.each([
    {},
    null,
    { expectedRevision: -1, humanClassification: "x" },
    { expectedRevision: 0, humanClassification: null },
    { expectedRevision: 0, decision: { outcome: "verified", reason: " " } },
    { expectedRevision: 0, humanClassification: "x", role: "reviewer" },
    { expectedRevision: 0, humanClassification: "😀".repeat(201) },
  ])("rejects malformed commands %j", (value) => {
    expect(() => command(value)).toThrow();
  });
  it("normalizes bounded Unicode and canonical hash", () => {
    const c = command({ humanClassification: " 😀 ", expectedRevision: 0 });
    expect(c.humanClassification).toBe("😀");
    expect(requestHash(c)).toBe(
      requestHash(command({ expectedRevision: 0, humanClassification: "😀" })),
    );
  });
  it("binds bounded cursors to filter/report/kind and rejects unknown/duplicate params", () => {
    for (const suffix of [
      "limit=0",
      "limit=51",
      "limit=1&limit=2",
      "foo=bar",
      "state=unknown",
      "cursor=!",
    ])
      expect(() =>
        queueQuery(new URL(`https://app.test/?${suffix}`)),
      ).toThrow();
    const cursor = encodeCursor({
      v: 1,
      state: "verified",
      submittedAt: "2026-10-17T10:30:00.000Z",
      id: randomUUID(),
    });
    expect(() =>
      queueQuery(new URL(`https://app.test/?cursor=${cursor}`)),
    ).toThrow();
    expect(
      queueQuery(new URL(`https://app.test/?state=verified&cursor=${cursor}`))
        .after,
    ).not.toBeNull();
    expect(() =>
      historyQuery(
        new URL(
          `https://app.test/?cursor=${encodeCursor({ v: 1, reportId: "other", kind: "events", after: 1 })}`,
        ),
        "mine",
        "events",
      ),
    ).toThrow();
  });
  it.each(["events", "attempts"] as const)(
    "bounds %s history cursors to PostgreSQL INT before querying",
    (kind) => {
      const id = randomUUID();
      const url = (after: number) =>
        new URL(
          `https://app.test/?cursor=${encodeCursor({ v: 1, reportId: id, kind, after })}`,
        );
      expect(historyQuery(url(2147483647), id, kind).after).toBe(2147483647);
      for (const after of [2147483648, Number.MAX_SAFE_INTEGER, 0, -1, 1.5]) {
        expect(() => historyQuery(url(after), id, kind)).toThrow();
      }
    },
  );
  it("rejects missing/cross origin, unsupported type, oversized streaming bodies and bad JSON", async () => {
    const request = (
      body: string,
      origin = "https://app.test",
      type = "application/json",
    ) =>
      new Request("https://app.test/", {
        method: "POST",
        headers: { origin, "content-type": type },
        body,
      });
    for (const origin of [
      "",
      "null",
      "https://evil.test",
      "https://app.test/path",
    ])
      await expect(
        readCommand(request("{}", origin), "https://app.test"),
      ).rejects.toMatchObject({ status: 403 });
    await expect(
      readCommand(request("{}", undefined, "text/plain"), "https://app.test"),
    ).rejects.toMatchObject({ status: 415 });
    await expect(
      readCommand(request("x".repeat(16385)), "https://app.test"),
    ).rejects.toMatchObject({ status: 413 });
    await expect(
      readCommand(request("{"), "https://app.test"),
    ).rejects.toMatchObject({ status: 422 });
  });
  it("requires explicit safe CLI role/operator/reason and defaults dry-run", () => {
    expect(parseProvisionArgs(["--help"])).toBeNull();
    for (const role of ["reviewer", "reporter"])
      expect(
        parseProvisionArgs([
          "--user-id",
          "synthetic",
          "--role",
          role,
          "--operator",
          "test-operator",
          "--reason",
          "test reason",
        ])?.apply,
      ).toBe(false);
    expect(() => parseProvisionArgs(["--role", "admin"])).toThrow();
    expect(() =>
      parseProvisionArgs(["--role", "reviewer", "--user-id", "x"]),
    ).toThrow();
  });
});
