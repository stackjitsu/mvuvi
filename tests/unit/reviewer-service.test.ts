import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { queueQuery } from "../../src/server/application/reviews/validation";
import { reviewFixture } from "../reviews/fixture";
import { makeRecord } from "./report-test-helpers";

describe("canonical reviewer queue and human verification", () => {
  it("keeps classification-only reports awaiting a decision, independently of AI", async () => {
    const f = await reviewFixture();
    const original = structuredClone(f.report);
    await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 0,
      humanClassification: "Waste",
    });
    const page = await f.service.list({
      state: "not_reviewed",
      limit: 20,
      after: null,
    });
    expect(page.items.map((row) => row.id)).toEqual([f.report.id]);
    expect(page.items[0].review.humanClassification?.text).toBe("Waste");
    expect(f.report).toEqual(original);
    await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 1,
      decision: { outcome: "verified", reason: "Confirmed evidence" },
    });
    expect(
      (await f.service.list({ state: "not_reviewed", limit: 20, after: null }))
        .items,
    ).toEqual([]);
    expect(
      (await f.service.list({ state: "verified", limit: 20, after: null }))
        .items,
    ).toHaveLength(1);
  });

  it("preserves the original native retry after later decisions and conflicts on changed content", async () => {
    const f = await reviewFixture();
    const key = randomUUID();
    const command = {
      expectedRevision: 0,
      decision: { outcome: "verified" as const, reason: "Inspected photo" },
    };
    const first = await f.service.append(f.actor, f.report.id, key, command);
    await f.service.append(f.actor, f.report.id, randomUUID(), {
      expectedRevision: 1,
      decision: { outcome: "rejected", reason: "Later assessment" },
    });
    expect(await f.service.append(f.actor, f.report.id, key, command)).toEqual({
      event: first.event,
      idempotentReplay: true,
    });
    await expect(
      f.service.append(f.actor, f.report.id, key, {
        ...command,
        expectedRevision: 2,
      }),
    ).rejects.toMatchObject({ status: 409, code: "IDEMPOTENCY_CONFLICT" });
    expect(await f.repository.history(f.report.id)).toHaveLength(2);
  });

  it("scopes new native keys to report and actor, not globally", async () => {
    const f = await reviewFixture();
    const other = makeRecord();
    f.reports.records.push(other);
    f.repository.reports.add(other.id);
    const key = randomUUID();
    const command = { expectedRevision: 0, humanClassification: "Glass" };
    await f.service.append(f.actor, f.report.id, key, command);
    expect(
      (await f.service.append(f.actor, other.id, key, command))
        .idempotentReplay,
    ).toBe(false);
    expect((await f.repository.summary(other.id)).revision).toBe(1);
  });

  it("paginates oldest-first through all AI lifecycle states", async () => {
    const f = await reviewFixture();
    f.report.submittedAt = new Date("2026-10-20T00:00:00.000Z");
    const earlier = makeRecord({
      submittedAt: new Date("2026-10-19T00:00:00.000Z"),
      classificationStatus: "processing",
    });
    f.reports.records.push(earlier);
    f.repository.reports.add(earlier.id);
    const first = await f.service.list({ state: "all", limit: 1, after: null });
    expect(first.items.map((row) => row.id)).toEqual([earlier.id]);
    expect(first.nextCursor).not.toBeNull();
    const second = await f.service.list(
      queueQuery(
        new URL(
          `https://app.test/?state=all&limit=1&cursor=${first.nextCursor}`,
        ),
      ),
    );
    expect(second.items.map((row) => row.id)).toEqual([f.report.id]);
    expect(second.nextCursor).toBeNull();
  });

  it.each([
    "filter=attention",
    "filter=unreviewed",
    "state=all&state=verified",
    "cursor=legacy",
    "unexpected=1",
  ])("rejects superseded or ambiguous queue input %s", (query) => {
    expect(() => queueQuery(new URL(`https://app.test/?${query}`))).toThrow();
  });
});
