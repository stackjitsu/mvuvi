import { describe, expect, it } from "vitest";
import {
  aggregateGrounds,
  cellIndex,
  localMonth,
  parseCpueQuery,
  parseGroundsQuery,
  rollUpCpue,
  type AnalyticsTrip,
  type GroundsPosition,
} from "@/server/application/trips/analytics";
import {
  defaultPeriod,
  trendSeries,
} from "@/features/trips/trip-analytics-format";

const now = new Date("2026-11-08T12:00:00Z");

function trip(
  id: string,
  overrides: Partial<AnalyticsTrip> & { hours?: number } = {},
): AnalyticsTrip {
  const dispatchedAt = new Date(
    (overrides.dispatchedAt as Date | undefined) ?? "2026-10-10T03:00:00Z",
  );
  const hours = overrides.hours ?? 4;
  return {
    id,
    vesselId: "vessel-a",
    status: "returned",
    returnedAt: new Date(dispatchedAt.getTime() + hours * 3_600_000),
    simulated: false,
    landing: {
      status: "verified",
      batches: [{ speciesName: "Octopus", netKg: 8 }],
    },
    ...overrides,
    dispatchedAt,
  };
}

describe("CPUE roll-ups", () => {
  it("divides total kg by total hours of included trips, per species", () => {
    const result = rollUpCpue([
      trip("t1", {
        hours: 4,
        landing: {
          status: "verified",
          batches: [
            { speciesName: "Octopus", netKg: 6 },
            { speciesName: "Octopus", netKg: "2" },
            { speciesName: "Snapper", netKg: 10 },
          ],
        },
      }),
      trip("t2", { hours: 6 }),
    ]);
    expect(result.site.trips).toBe(2);
    expect(result.site.hours).toBe(10);
    expect(result.site.species).toEqual([
      {
        speciesName: "Octopus",
        netKg: 16,
        kgPerHour: 1.6,
        tripsWithSpecies: 2,
      },
      // Snapper was landed by one trip but effort is every included trip.
      { speciesName: "Snapper", netKg: 10, kgPerHour: 1, tripsWithSpecies: 1 },
    ]);
    expect(result.site.enoughTrips).toBe(false);
  });

  it("is not the mean of per-trip CPUE", () => {
    const result = rollUpCpue([
      trip("t1", { hours: 1 }), // 8 kg/h on its own
      trip("t2", { hours: 7 }), // ~1.14 kg/h on its own
    ]);
    expect(result.site.species[0].kgPerHour).toBe(2); // 16 kg / 8 h
  });

  it("excludes and counts trips without a linked landing or valid hours", () => {
    const result = rollUpCpue([
      trip("ok"),
      trip("closed", { status: "closed_without_landing", landing: null }),
      trip("no-landing", { landing: null }),
      trip("zero", { hours: 0 }),
      trip("open", { status: "dispatched", returnedAt: null, landing: null }),
      trip("late", { status: "overdue", returnedAt: null, landing: null }),
      trip("pending", {
        landing: {
          status: "pending",
          batches: [{ speciesName: "Octopus", netKg: 2 }],
        },
      }),
    ]);
    expect(result.counts).toEqual({
      tripsInPeriod: 7,
      openTrips: 2,
      includedTrips: 2,
      excludedTrips: 3,
      excludedWithoutLanding: 2,
      excludedInvalidHours: 1,
      unverifiedLandingTrips: 1,
      simulatedTrips: 0,
    });
    expect(result.site.hours).toBe(8);
    expect(result.site.species[0].netKg).toBe(10);
  });

  it("groups by BMU-local month and by vessel", () => {
    const result = rollUpCpue([
      // 22:00 UTC on 31 Oct is 01:00 on 1 Nov in Nairobi.
      trip("t1", { dispatchedAt: new Date("2026-10-31T22:00:00Z") }),
      trip("t2", {
        dispatchedAt: new Date("2026-10-15T08:00:00Z"),
        vesselId: "vessel-b",
        hours: 2,
      }),
    ]);
    expect(result.byMonth.map((row) => [row.month, row.trips])).toEqual([
      ["2026-10", 1],
      ["2026-11", 1],
    ]);
    expect(
      result.byVessel.map((row) => [row.vesselId, row.species[0].kgPerHour]),
    ).toEqual([
      ["vessel-a", 2],
      ["vessel-b", 4],
    ]);
    expect(localMonth("2026-10-31T20:59:59Z")).toBe("2026-10");
    expect(localMonth("2026-10-31T21:00:00Z")).toBe("2026-11");
  });

  it("filters to one species while keeping all included trips as effort", () => {
    const result = rollUpCpue(
      [
        trip("t1", {
          landing: {
            status: "verified",
            batches: [{ speciesName: "Snapper", netKg: 12 }],
          },
        }),
        trip("t2"),
      ],
      { species: "Snapper" },
    );
    expect(result.site.trips).toBe(2);
    expect(result.site.species).toEqual([
      {
        speciesName: "Snapper",
        netKg: 12,
        kgPerHour: 1.5,
        tripsWithSpecies: 1,
      },
    ]);
  });

  it("flags enough trips at the threshold and ignores bad weights", () => {
    const trips = Array.from({ length: 5 }, (_, index) =>
      trip(`t${index}`, {
        simulated: index === 0,
        landing: {
          status: "verified",
          batches: [
            { speciesName: "Octopus", netKg: 4 },
            { speciesName: "Octopus", netKg: "not-a-number" },
            { speciesName: "Octopus", netKg: -3 },
          ],
        },
      }),
    );
    const result = rollUpCpue(trips);
    expect(result.site.enoughTrips).toBe(true);
    expect(rollUpCpue(trips.slice(1)).site.enoughTrips).toBe(false);
    expect(result.site.species[0]).toMatchObject({ netKg: 20, kgPerHour: 1 });
    expect(result.counts.simulatedTrips).toBe(1);
    expect(result.site.simulatedTrips).toBe(1);
  });

  it("returns empty groups for no trips", () => {
    const result = rollUpCpue([]);
    expect(result.site).toMatchObject({ trips: 0, hours: 0, species: [] });
    expect(result.byMonth).toEqual([]);
  });
});

describe("grid cells", () => {
  it("assigns floor(value / 0.01) including exact boundaries", () => {
    expect(cellIndex(4.05)).toBe(405);
    expect(cellIndex(4.0599999)).toBe(405);
    expect(cellIndex(4.06)).toBe(406);
    expect(cellIndex(39.71)).toBe(3971);
    expect(cellIndex(0)).toBe(0);
    expect(cellIndex(0.0099999)).toBe(0);
  });

  it("handles negative latitudes and longitudes", () => {
    expect(cellIndex(-4.05)).toBe(-405);
    expect(cellIndex(-4.0499999)).toBe(-405);
    expect(cellIndex(-4.0500001)).toBe(-406);
    expect(cellIndex(-0.0000001)).toBe(-1);
    expect(cellIndex(-4.05992)).toBe(-406);
    expect(cellIndex(-180)).toBe(-18000);
  });
});

function position(
  tripId: string,
  vesselId: string,
  latitude: number,
  longitude: number,
  extra: Partial<GroundsPosition> = {},
): GroundsPosition {
  return {
    tripId,
    vesselId,
    latitude,
    longitude,
    currentFix: true,
    simulated: false,
    ...extra,
  };
}

describe("grounds grid", () => {
  const hours = new Map([
    ["t1", 4],
    ["t2", 2],
    ["t3", 6],
    ["t4", 1],
  ]);
  const positions = [
    // Cell -406:3971 with three vessels.
    position("t1", "v1", -4.055, 39.712),
    position("t1", "v1", -4.051, 39.715),
    position("t2", "v2", -4.059, 39.719),
    position("t3", "v3", -4.0501, 39.7101),
    // Cell -405:3971 with one vessel only.
    position("t1", "v1", -4.045, 39.712),
    position("t1", "v1", -4.044, 39.713),
    // Not counted: stale fix, unknown trip, out of range.
    position("t2", "v2", -4.055, 39.712, { currentFix: false }),
    position("t9", "v9", -4.055, 39.712),
    position("t4", "v4", 95, 39.712),
  ];

  it("suppresses cells with fewer than minVessels vessels and counts them", () => {
    const grid = aggregateGrounds(positions, hours, 3);
    expect(grid.totalCells).toBe(2);
    expect(grid.suppressedCells).toBe(1);
    expect(grid.cells).toEqual([
      {
        id: "-406:3971",
        latIndex: -406,
        lonIndex: 3971,
        south: -4.06,
        west: 39.71,
        north: -4.05,
        east: 39.72,
        vessels: 3,
        positions: 4,
        // t1: 4 h over 4 positions = 1 h each, 2 here; t2: 2 h; t3: 6 h.
        hoursShare: 10,
        simulated: false,
      },
    ]);
    expect(grid.positionsCounted).toBe(6);
    expect(grid.tripsWithPositions).toBe(3);
  });

  it("shows every cell when minVessels is 1 (home view)", () => {
    const grid = aggregateGrounds(positions, hours, 1);
    expect(grid.suppressedCells).toBe(0);
    expect(grid.cells.map((cell) => [cell.id, cell.vessels])).toEqual([
      ["-406:3971", 3],
      ["-405:3971", 1],
    ]);
  });

  it("counts distinct vessels, not trips or positions", () => {
    const grid = aggregateGrounds(
      [
        position("t1", "v1", -4.055, 39.712),
        position("t2", "v1", -4.055, 39.712),
        position("t3", "v2", -4.055, 39.712, { simulated: true }),
      ],
      hours,
      3,
    );
    expect(grid.cells).toEqual([]);
    expect(grid.suppressedCells).toBe(1);
    expect(grid.simulatedPositions).toBe(1);
  });

  it("never returns positions or trip and vessel ids", () => {
    const grid = aggregateGrounds(positions, hours, 1);
    const text = JSON.stringify(grid);
    expect(text).not.toMatch(/"t1"|"v1"|latitude|longitude|tripId|vesselId/);
  });
});

describe("analytics query parsing", () => {
  const parse = (query: string) =>
    parseCpueQuery(new URLSearchParams(query), now);

  it("defaults to the 365 days ending today in Nairobi", () => {
    const result = parse("");
    expect(result.ok && result.query.period).toMatchObject({
      from: "2025-11-09",
      to: "2026-11-08",
    });
    expect(defaultPeriod(now)).toEqual({
      from: "2025-11-09",
      to: "2026-11-08",
    });
  });

  it("uses inclusive local days", () => {
    const result = parse("from=2026-10-01&to=2026-10-31&species=+Octopus+");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.query.period.fromAt.toISOString()).toBe(
      "2026-09-30T21:00:00.000Z",
    );
    expect(result.query.period.toAt.toISOString()).toBe(
      "2026-10-31T21:00:00.000Z",
    );
    expect(result.query.species).toBe("Octopus");
    expect(result.query.vesselId).toBeNull();
  });

  it("rejects bad dates, reversed and too-long periods", () => {
    for (const query of [
      "from=2026-02-31",
      "to=2026-13-01",
      "from=yesterday",
      "from=2026-10-02&to=2026-10-01",
      "from=2020-01-01&to=2026-01-01",
      `species=${"x".repeat(121)}`,
      `vesselId=${"x".repeat(65)}`,
    ])
      expect(parse(query).ok, query).toBe(false);
  });

  it("defaults grounds to the shared floor of 3 and scopes lower floors home", () => {
    const grounds = (query: string) =>
      parseGroundsQuery(new URLSearchParams(query), now);
    const shared = grounds("");
    expect(shared.ok && shared.query).toMatchObject({
      minVessels: 3,
      scope: "shared",
    });
    const home = grounds("minVessels=1");
    expect(home.ok && home.query).toMatchObject({
      minVessels: 1,
      scope: "home",
    });
    const stricter = grounds("minVessels=5");
    expect(stricter.ok && stricter.query.scope).toBe("shared");
    for (const bad of ["0", "21", "-1", "2.5", "three"])
      expect(grounds(`minVessels=${bad}`).ok, bad).toBe(false);
  });
});

describe("trend series", () => {
  it("builds one series per species with zeros for months without it", () => {
    const series = trendSeries([
      {
        month: "2026-09",
        trips: 6,
        hours: 30,
        enoughTrips: true,
        species: [
          {
            speciesName: "Octopus",
            netKg: 30,
            kgPerHour: 1,
            tripsWithSpecies: 6,
          },
        ],
      },
      {
        month: "2026-10",
        trips: 2,
        hours: 8,
        enoughTrips: false,
        species: [
          {
            speciesName: "Snapper",
            netKg: 40,
            kgPerHour: 5,
            tripsWithSpecies: 2,
          },
        ],
      },
    ]);
    expect(series.map((item) => item.speciesName)).toEqual([
      "Snapper",
      "Octopus",
    ]);
    expect(series[1].points).toEqual([
      { month: "2026-09", trips: 6, kgPerHour: 1, enoughTrips: true },
      { month: "2026-10", trips: 2, kgPerHour: 0, enoughTrips: false },
    ]);
  });
});
