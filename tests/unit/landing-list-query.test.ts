import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAGE_SIZE,
  LEGACY_PAGE_SIZE,
  MAX_PAGE_SIZE,
  decodeLandingCursor,
  encodeLandingCursor,
  landingListWhere,
  parseLandingListQuery,
} from "@/server/application/ops/landing-list-query";
import {
  observationListWhere,
  parseObservationLookupQuery,
} from "@/server/application/ops/observation-lookup-query";

const id = "4a243a9b-3f93-40fd-8686-d5ed77ee2914";
const parse = (query: string) =>
  parseLandingListQuery(new URLSearchParams(query));
const code = (query: string) => {
  const result = parse(query);
  return result.ok ? null : result.error.code;
};

describe("landing list query validation", () => {
  it("keeps the original 100-row list when no parameters are sent", () => {
    const result = parse("");
    expect(result).toMatchObject({
      ok: true,
      query: { limit: LEGACY_PAGE_SIZE, cursor: null, number: null },
    });
  });

  it("defaults to a 25-row page once any parameter is sent and caps at 100", () => {
    expect(parse("status=pending")).toMatchObject({
      ok: true,
      query: { limit: DEFAULT_PAGE_SIZE, status: "pending" },
    });
    expect(parse("limit=100")).toMatchObject({
      ok: true,
      query: { limit: MAX_PAGE_SIZE },
    });
    for (const limit of ["0", "101", "-1", "1.5", "abc", "", "0010"])
      expect(code(`limit=${limit}`), limit).toBe("INVALID_LIMIT");
  });

  it("validates EAT calendar dates and an ordered range", () => {
    const result = parse("from=2026-01-01&to=2026-01-31");
    expect(result.ok && result.query.from?.toISOString()).toBe(
      "2025-12-31T21:00:00.000Z",
    );
    // `to` is inclusive: the bound is EAT midnight after it.
    expect(result.ok && result.query.toExclusive?.toISOString()).toBe(
      "2026-01-31T21:00:00.000Z",
    );
    expect(parse("from=2026-01-05&to=2026-01-05").ok).toBe(true);
    expect(code("from=2026-02-30")).toBe("INVALID_DATE");
    expect(code("to=2026/01/01")).toBe("INVALID_DATE");
    expect(code("from=2026-01-05&to=2026-01-04")).toBe("INVALID_DATE");
  });

  it("accepts only known statuses and bounded species text", () => {
    for (const status of [
      "pending",
      "returned",
      "verified",
      "correction_requested",
    ])
      expect(parse(`status=${status}`).ok).toBe(true);
    expect(code("status=deleted")).toBe("INVALID_STATUS");
    expect(code("status=")).toBe("INVALID_STATUS");
    expect(parse("species=%20Tuna%20")).toMatchObject({
      ok: true,
      query: { species: "Tuna" },
    });
    expect(code("species=%20%20")).toBe("INVALID_SPECIES");
    expect(code(`species=${"x".repeat(121)}`)).toBe("INVALID_SPECIES");
  });

  it("rejects unknown and repeated parameters", () => {
    expect(code("siteId=other")).toBe("INVALID_QUERY");
    expect(code("status=pending&status=verified")).toBe("INVALID_QUERY");
  });

  it("parses landing numbers and rejects other record kinds", () => {
    expect(parse("number=ldg-2026-7")).toMatchObject({
      ok: true,
      query: { number: { kind: "landing", year: 2026, recordNumber: 7 } },
    });
    expect(parse("number=7")).toMatchObject({
      ok: true,
      query: { number: { kind: null, recordNumber: 7 } },
    });
    expect(code("number=ENV-2026-4")).toBe("INVALID_RECORD_NUMBER");
    expect(code("number=abc")).toBe("INVALID_RECORD_NUMBER");
  });
});

describe("landing cursor", () => {
  it("round-trips and is stable for the same row", () => {
    const row = { occurredAt: new Date("2026-11-06T07:00:00.000Z"), id };
    const cursor = encodeLandingCursor(row);
    expect(cursor).toBe(encodeLandingCursor({ ...row }));
    expect(decodeLandingCursor(cursor)).toEqual({
      occurredAt: "2026-11-06T07:00:00.000Z",
      id,
    });
    expect(parse(`cursor=${cursor}`).ok).toBe(true);
  });

  it("rejects tampered, malformed or oversized cursors", () => {
    const encode = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    for (const cursor of [
      "not base64!",
      encode({ v: 2, o: "2026-11-06T07:00:00.000Z", id }),
      encode({ v: 1, o: "2026-11-06", id }),
      encode({ v: 1, o: "2026-11-06T07:00:00.000Z", id: "x" }),
      encode({ v: 1, o: "2026-11-06T07:00:00.000Z", id, extra: 1 }),
      encode([1, 2, 3]),
      "a".repeat(600),
    ])
      expect(code(`cursor=${encodeURIComponent(cursor)}`)).toBe(
        "INVALID_CURSOR",
      );
  });
});

describe("landing list where", () => {
  it("always scopes to the site and applies filters and the keyset", () => {
    const result = parse(
      `from=2026-01-01&to=2026-01-31&status=verified&species=tuna&cursor=${encodeLandingCursor(
        { occurredAt: new Date("2026-01-10T00:00:00.000Z"), id },
      )}`,
    );
    if (!result.ok) throw new Error("expected valid query");
    const where = landingListWhere("site-1", result.query);
    expect(where.AND).toEqual([
      { siteId: "site-1" },
      {
        occurredAt: {
          gte: new Date("2025-12-31T21:00:00.000Z"),
          lt: new Date("2026-01-31T21:00:00.000Z"),
        },
      },
      { status: "verified" },
      {
        batches: {
          some: {
            isCurrent: true,
            speciesName: { contains: "tuna", mode: "insensitive" },
          },
        },
      },
      {
        OR: [
          { occurredAt: { lt: new Date("2026-01-10T00:00:00.000Z") } },
          {
            occurredAt: new Date("2026-01-10T00:00:00.000Z"),
            id: { lt: id },
          },
        ],
      },
    ]);
  });

  it("looks up a number within the site only", () => {
    const result = parse("number=LDG-2026-00007");
    if (!result.ok) throw new Error("expected valid query");
    expect(landingListWhere("site-1", result.query)).toEqual({
      AND: [{ siteId: "site-1" }, { recordNumber: 7 }],
    });
  });
});

describe("observation lookup query", () => {
  const lookup = (query: string) =>
    parseObservationLookupQuery(new URLSearchParams(query));
  it("matches ENV numbers on the survey and REF numbers on its referral", () => {
    const env = lookup("number=env-2026-4");
    const ref = lookup("number=REF-2026-00002");
    const bare = lookup("number=4");
    if (!env.ok || !ref.ok || !bare.ok) throw new Error("expected valid");
    expect(observationListWhere("s", env.query)).toEqual({
      siteId: "s",
      recordNumber: 4,
    });
    expect(observationListWhere("s", bare.query)).toEqual({
      siteId: "s",
      recordNumber: 4,
    });
    expect(observationListWhere("s", ref.query)).toEqual({
      siteId: "s",
      referral: { recordNumber: 2 },
    });
    expect(lookup("")).toEqual({ ok: true, query: { number: null } });
  });
  it("rejects landing numbers, junk and unknown parameters", () => {
    expect(lookup("number=LDG-2026-1")).toMatchObject({
      ok: false,
      error: { code: "INVALID_RECORD_NUMBER" },
    });
    expect(lookup("number=x")).toMatchObject({ ok: false });
    expect(lookup("number=1&number=2")).toMatchObject({ ok: false });
    expect(lookup("limit=5")).toMatchObject({
      ok: false,
      error: { code: "INVALID_QUERY" },
    });
  });
});
