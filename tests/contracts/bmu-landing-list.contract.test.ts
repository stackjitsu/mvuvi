// HTTP contract for the BMU landing list (lookup, filters, cursor paging) and
// the environmental record lookup. Prisma is replaced by an in-memory store
// that honours the route's `where`, so site scoping is exercised end to end.
import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = {
  id: string;
  siteId: string;
  recordNumber: number;
  createdAt: Date;
  occurredAt: Date;
  status: string;
};

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  rows: [] as Row[],
  surveys: [] as Array<Record<string, unknown>>,
  landingFind: vi.fn(),
  surveyFind: vi.fn(),
}));

vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    landing: { findMany: m.landingFind },
    environmentalSurvey: { findMany: m.surveyFind },
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
vi.mock("@/server/application/reports/photo-storage", () => ({
  getRuntimePhotoStorage: vi.fn(),
}));

import { GET as listLandings } from "@/app/api/v1/ops/sites/[siteId]/landings/route";
import { GET as listSurveys } from "@/app/api/v1/ops/sites/[siteId]/surveys/route";

// Minimal evaluator for the `where` shapes landingListWhere produces.
function matches(row: Record<string, unknown>, where: unknown): boolean {
  if (!where || typeof where !== "object") return true;
  return Object.entries(where as Record<string, unknown>).every(
    ([key, cond]) => {
      if (key === "AND")
        return (cond as unknown[]).every((c) => matches(row, c));
      if (key === "OR") return (cond as unknown[]).some((c) => matches(row, c));
      if (key === "batches") return true; // species filter covered in unit tests
      const value = row[key];
      if (cond instanceof Date)
        return (value as Date).getTime() === cond.getTime();
      if (cond && typeof cond === "object") {
        const c = cond as Record<string, unknown>;
        const v = value instanceof Date ? value.getTime() : value;
        const n = (x: unknown) => (x instanceof Date ? x.getTime() : x);
        if ("lt" in c && !((v as number) < (n(c.lt) as number))) return false;
        if ("gte" in c && !((v as number) >= (n(c.gte) as number)))
          return false;
        return true;
      }
      return value === cond;
    },
  );
}

function landing(n: number, siteId: string, occurredAt: string): Row {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    siteId,
    recordNumber: n,
    createdAt: new Date("2026-03-01T00:00:00Z"),
    occurredAt: new Date(occurredAt),
    status: "pending",
  };
}

const full = (row: Row) => ({
  ...row,
  recordedAt: row.createdAt,
  reportedLate: false,
  vesselType: null,
  vesselLengthM: null,
  registrationRef: null,
  crewSize: null,
  gearType: null,
  gearCount: null,
  fishingGround: null,
  vesselOwnershipReference: null,
  durationHours: null,
  recorderId: "someone-else",
  revision: 0,
  participant: {
    id: "p",
    displayName: "Fisher",
    externalReference: null,
    membershipState: "unverified",
    bmuMemberReference: null,
    kefsFisherReference: null,
    fishingLicenceReference: null,
    userId: null,
  },
  batches: [],
  reviewEvents: [],
});

const ctx = (siteId: string) => ({ params: Promise.resolve({ siteId }) });
const get = (siteId: string, query = "") =>
  listLandings(
    new Request(
      `http://localhost/api/v1/ops/sites/${siteId}/landings?${query}`,
    ),
    ctx(siteId),
  );

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "checker" });
  m.assignment.mockImplementation(
    async ({ where }: { where: { siteId_userId: { siteId: string } } }) =>
      where.siteId_userId.siteId === "site-a"
        ? { capabilities: ["landing_checker", "environment_reviewer"] }
        : null,
  );
  m.rows = [
    // Two rows share an occurredAt to exercise the id tiebreak.
    landing(1, "site-a", "2026-03-01T06:00:00Z"),
    landing(2, "site-a", "2026-03-02T06:00:00Z"),
    landing(3, "site-a", "2026-03-02T06:00:00Z"),
    landing(4, "site-a", "2026-03-03T06:00:00Z"),
    landing(5, "site-b", "2026-03-04T06:00:00Z"),
  ];
  m.landingFind.mockImplementation(
    async ({ where, take }: { where: unknown; take: number }) =>
      m.rows
        .filter((row) => matches(row, where))
        .sort(
          (a, b) =>
            b.occurredAt.getTime() - a.occurredAt.getTime() ||
            (a.id < b.id ? 1 : -1),
        )
        .slice(0, take)
        .map(full),
  );
});

describe("GET /api/v1/ops/sites/{siteId}/landings", () => {
  it("keeps the no-parameter response shape and adds nextCursor", async () => {
    const response = await get("site-a");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual(
      ["capabilities", "hasMore", "items", "nextCursor"].sort(),
    );
    expect(body.hasMore).toBe(false);
    expect(body.nextCursor).toBeNull();
    expect(body.items.map((i: { reference: string }) => i.reference)).toEqual([
      "LDG-2026-00004",
      "LDG-2026-00003",
      "LDG-2026-00002",
      "LDG-2026-00001",
    ]);
    expect(m.landingFind.mock.calls[0][0].take).toBe(101);
  });

  it("pages with a stable cursor (occurredAt desc, id desc) without gaps", async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const query = new URLSearchParams({ limit: "1" });
      if (cursor) query.set("cursor", cursor);
      const body = await (await get("site-a", String(query))).json();
      seen.push(...body.items.map((i: { reference: string }) => i.reference));
      cursor = body.nextCursor;
      expect(body.hasMore).toBe(cursor !== null);
      pages++;
    } while (cursor && pages < 10);
    expect(seen).toEqual([
      "LDG-2026-00004",
      "LDG-2026-00003",
      "LDG-2026-00002",
      "LDG-2026-00001",
    ]);
  });

  it("finds a number at the assigned site and reports not found elsewhere", async () => {
    for (const number of ["LDG-2026-00003", "ldg-2026-3", "3"]) {
      const body = await (
        await get("site-a", `number=${encodeURIComponent(number)}`)
      ).json();
      expect(body.items.map((i: { id: string }) => i.id)).toEqual([
        m.rows[2].id,
      ]);
    }
    // Record 5 exists, but at site-b: it must look exactly like a miss.
    const other = await (await get("site-a", "number=LDG-2026-00005")).json();
    expect(other.items).toEqual([]);
    const missing = await (await get("site-a", "number=999")).json();
    expect(missing.items).toEqual([]);
    // A typed year that does not match the record is also not found.
    const wrongYear = await (await get("site-a", "number=LDG-2025-3")).json();
    expect(wrongYear.items).toEqual([]);
  });

  it("refuses unassigned sites before reading any parameter", async () => {
    const response = await get("site-b", "number=5&limit=999");
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: {
        code: "SITE_ACCESS_REQUIRED",
        message: expect.any(String),
      },
    });
    expect(m.landingFind).not.toHaveBeenCalled();
  });

  it.each([
    ["limit=500", "INVALID_LIMIT"],
    ["status=archived", "INVALID_STATUS"],
    ["from=2026-13-01", "INVALID_DATE"],
    ["cursor=%2A%2A", "INVALID_CURSOR"],
    ["number=ENV-2026-1", "INVALID_RECORD_NUMBER"],
    ["sort=asc", "INVALID_QUERY"],
  ])("rejects %s with {error:{code,message}}", async (query, errorCode) => {
    const response = await get("site-a", query);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body).toEqual({
      error: { code: errorCode, message: expect.any(String) },
    });
    expect(m.landingFind).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/ops/sites/{siteId}/surveys?number=", () => {
  beforeEach(() => {
    m.surveyFind.mockImplementation(
      async ({ where }: { where: Record<string, unknown> }) =>
        where.siteId !== "site-a"
          ? []
          : [
              {
                id: "s4",
                recordNumber: 4,
                surveyReference: "FIELD-4",
                createdAt: new Date("2026-03-01T00:00:00Z"),
                reviewStatus: "pending",
                analyses: [],
                referral:
                  "referral" in where
                    ? {
                        id: "r2",
                        recordNumber: 2,
                        status: "prepared",
                        recipientCategory: "site_partner",
                        summary: "s",
                        createdAt: new Date("2026-03-02T00:00:00Z"),
                      }
                    : null,
              },
            ],
    );
  });
  const surveys = (siteId: string, query: string) =>
    listSurveys(new Request(`http://localhost/?${query}`), ctx(siteId));

  it("returns the observation for ENV and REF numbers at the site", async () => {
    const env = await (await surveys("site-a", "number=ENV-2026-00004")).json();
    expect(env.items[0].officialNumber).toBe("ENV-2026-00004");
    expect(m.surveyFind.mock.calls[0][0].where).toEqual({
      siteId: "site-a",
      recordNumber: 4,
    });
    const ref = await (await surveys("site-a", "number=REF-2026-2")).json();
    expect(ref.items[0].referral.officialNumber).toBe("REF-2026-00002");
    const wrongYear = await (
      await surveys("site-a", "number=ENV-2027-4")
    ).json();
    expect(wrongYear.items).toEqual([]);
  });

  it("rejects malformed numbers and refuses other sites", async () => {
    const bad = await surveys("site-a", "number=LDG-2026-1");
    expect(bad.status).toBe(400);
    expect((await bad.json()).error.code).toBe("INVALID_RECORD_NUMBER");
    expect((await surveys("site-b", "number=4")).status).toBe(403);
  });
});
