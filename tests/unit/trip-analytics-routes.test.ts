import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  tripFindMany: vi.fn(),
  eventFindMany: vi.fn(),
  eventGroupBy: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    trip: { findMany: m.tripFindMany },
    trackerEvent: { findMany: m.eventFindMany, groupBy: m.eventGroupBy },
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    constructor(
      readonly status: number,
      message: string,
    ) {
      super(message);
    }
  },
}));

import { GET as getCpue } from "@/app/api/v1/bmu/sites/[siteId]/analytics/cpue/route";
import { GET as getGrounds } from "@/app/api/v1/bmu/sites/[siteId]/analytics/grounds/route";
import { ReporterAuthorizationError } from "@/server/auth/reporter-identity";

const site = "site-1";
const params = { params: Promise.resolve({ siteId: site }) };
const get = (path: string) => new Request(`http://localhost/api${path}`);
const body = async (response: Response) =>
  (await response.json()) as Record<string, unknown> & {
    error?: { code: string; message: string };
  };

const dispatchedAt = new Date("2026-10-10T03:00:00Z");
const returnedAt = new Date("2026-10-10T07:00:00Z");
const cpueTrip = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  vesselId: "vessel-1",
  status: "returned",
  dispatchedAt,
  returnedAt,
  vessel: { label: "DHOW-001", registrationRef: "MSA-1", trackers: [] },
  landing: {
    status: "verified",
    batches: [{ speciesName: "Octopus", netKg: "8.000" }],
  },
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "checker-1" });
  m.assignment.mockResolvedValue({ capabilities: ["landing_checker"] });
  m.tripFindMany.mockResolvedValue([]);
  m.eventFindMany.mockResolvedValue([]);
  m.eventGroupBy.mockResolvedValue([]);
});

describe("GET analytics/cpue", () => {
  it("requires sign-in with the shared error shape", async () => {
    m.identity.mockRejectedValue(
      new ReporterAuthorizationError(401, "Sign in."),
    );
    const response = await getCpue(get("/cpue"), params);
    expect(response.status).toBe(401);
    expect((await body(response)).error?.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("requires a BMU assignment at the site", async () => {
    m.assignment.mockResolvedValue({
      capabilities: ["assistance_coordinator"],
    });
    const response = await getCpue(get("/cpue"), params);
    expect(response.status).toBe(403);
    expect((await body(response)).error?.code).toBe("SITE_ACCESS_REQUIRED");
    expect(m.tripFindMany).not.toHaveBeenCalled();
  });

  it("rejects invalid parameters before reading data", async () => {
    const response = await getCpue(
      get("/cpue?from=2026-11-02&to=2026-11-01"),
      params,
    );
    expect(response.status).toBe(400);
    expect((await body(response)).error?.code).toBe("INVALID_ANALYTICS_QUERY");
    expect(m.tripFindMany).not.toHaveBeenCalled();
  });

  it("rolls up trips departing the site and counts exclusions", async () => {
    m.tripFindMany.mockResolvedValue([
      cpueTrip("t1"),
      cpueTrip("t2", {
        vessel: {
          label: "DHOW-002",
          registrationRef: "MSA-2",
          trackers: [{ source: "wokwi_simulated" }],
        },
        vesselId: "vessel-2",
      }),
      cpueTrip("t3", { status: "closed_without_landing", landing: null }),
    ]);
    const response = await getCpue(
      get("/cpue?from=2026-10-01&to=2026-10-31&vesselId=vessel-1"),
      params,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const data = await body(response);
    const where = m.tripFindMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ siteId: site, vesselId: "vessel-1" });
    expect(where.dispatchedAt.gte.toISOString()).toBe(
      "2026-09-30T21:00:00.000Z",
    );
    expect(data.site).toMatchObject({
      trips: 2,
      hours: 8,
      enoughTrips: false,
      species: [{ speciesName: "Octopus", netKg: 16, kgPerHour: 2 }],
    });
    expect(data.counts).toMatchObject({
      includedTrips: 2,
      excludedTrips: 1,
      excludedWithoutLanding: 1,
    });
    expect(data.simulated).toBe(true);
    expect(data.speciesOptions).toEqual(["Octopus"]);
    expect(data.byVessel).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          vesselId: "vessel-2",
          vessel: { label: "DHOW-002", registrationRef: "MSA-2" },
        }),
      ]),
    );
    expect(JSON.stringify(data)).not.toMatch(/latitude|longitude/);
  });
});

describe("GET analytics/grounds", () => {
  const grid = (lat: number) => ({
    latitude: lat,
    longitude: 39.712,
    currentFix: true,
    simulated: true,
  });
  beforeEach(() => {
    m.tripFindMany.mockResolvedValue(
      ["v1", "v2", "v3"].map((vesselId, index) => ({
        id: `t${index}`,
        vesselId,
        status: "returned",
        dispatchedAt,
        returnedAt,
      })),
    );
    m.eventFindMany.mockResolvedValue([
      { tripId: "t0", ...grid(-4.055) },
      { tripId: "t1", ...grid(-4.056) },
      { tripId: "t2", ...grid(-4.057) },
      { tripId: "t0", ...grid(-4.045) },
    ]);
  });

  it("defaults to the shared view with a 3-vessel floor", async () => {
    const response = await getGrounds(get("/grounds"), params);
    expect(response.status).toBe(200);
    const data = await body(response);
    const where = m.tripFindMany.mock.calls[0][0].where;
    expect(where).toMatchObject({
      siteId: site,
      status: "returned",
      landingId: { not: null },
    });
    expect(where.vessel).toBeUndefined();
    expect(m.eventFindMany.mock.calls[0][0].where).toMatchObject({
      currentFix: true,
    });
    expect(data).toMatchObject({
      scope: "shared",
      minVessels: 3,
      suppressedCells: 1,
      totalCells: 2,
      simulated: true,
    });
    expect(data.cells).toHaveLength(1);
    expect(JSON.stringify(data)).not.toMatch(
      /latitude|longitude|tripId|vesselId|"t0"|"v1"/,
    );
  });

  it("limits a below-3 floor to the BMU's own vessels", async () => {
    const response = await getGrounds(
      get("/grounds?minVessels=1&species=Octopus"),
      params,
    );
    const data = await body(response);
    const where = m.tripFindMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ vessel: { homeSiteId: site } });
    expect(where.siteId).toBeUndefined();
    expect(where.landing).toEqual({
      batches: { some: { isCurrent: true, speciesName: "Octopus" } },
    });
    expect(data).toMatchObject({ scope: "home", suppressedCells: 0 });
    expect(data.cells).toHaveLength(2);
  });

  it("rejects an invalid floor", async () => {
    const response = await getGrounds(get("/grounds?minVessels=0"), params);
    expect(response.status).toBe(400);
    expect((await body(response)).error?.code).toBe("INVALID_ANALYTICS_QUERY");
  });
});
