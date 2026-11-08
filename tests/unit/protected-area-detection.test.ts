import { describe, expect, it, vi } from "vitest";
import {
  aggregateZoneHits,
  backfillTripZoneAlerts,
  isZoneEligible,
  recordZoneHits,
  toCandidateAreas,
  type ZonePoint,
} from "@/server/application/protected-areas/detection";
import {
  nextZoneAlertState,
  parseZoneReviewInput,
} from "@/server/application/protected-areas/alerts";

// Synthetic zone and points around the simulator's fixed position.
const zoneRow = {
  id: "area-demo",
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [39.7, -4.07],
        [39.72, -4.07],
        [39.72, -4.05],
        [39.7, -4.05],
        [39.7, -4.07],
      ],
    ],
  },
};
const areas = toCandidateAreas([zoneRow]);
const point = (overrides: Partial<ZonePoint> = {}): ZonePoint => ({
  eventId: "event-1",
  tripId: "trip-1",
  latitude: -4.05992,
  longitude: 39.71006,
  fixCapturedAt: new Date("2026-11-08T09:00:14Z"),
  currentFix: true,
  positionAgeAtReceiptMs: 1_001,
  simulated: true,
  ...overrides,
});

describe("zone eligibility", () => {
  it("accepts only a fresh current fix attached to a trip", () => {
    expect(isZoneEligible(point())).toBe(true);
    expect(isZoneEligible(point({ positionAgeAtReceiptMs: 10_000 }))).toBe(
      true,
    );
    expect(isZoneEligible(point({ positionAgeAtReceiptMs: 10_001 }))).toBe(
      false,
    );
    expect(isZoneEligible(point({ positionAgeAtReceiptMs: 16_011 }))).toBe(
      false,
    );
    expect(isZoneEligible(point({ currentFix: false }))).toBe(false);
    expect(isZoneEligible(point({ positionAgeAtReceiptMs: null }))).toBe(false);
    expect(isZoneEligible(point({ latitude: null, longitude: null }))).toBe(
      false,
    );
    expect(isZoneEligible(point({ fixCapturedAt: null }))).toBe(false);
    expect(isZoneEligible(point({ tripId: null }))).toBe(false);
  });

  it("ignores stored areas with invalid geometry instead of guessing", () => {
    expect(
      toCandidateAreas([zoneRow, { id: "bad", geometry: { type: "Point" } }]),
    ).toHaveLength(1);
  });
});

describe("recordZoneHits", () => {
  const client = () => ({
    protectedArea: { findMany: vi.fn().mockResolvedValue([zoneRow]) },
    $executeRaw: vi.fn().mockResolvedValue(1),
  });

  it("upserts one alert per area containing the point", async () => {
    const tx = client();
    const hits = await recordZoneHits(tx as never, point());
    expect(hits).toEqual(["area-demo"]);
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
    const [strings, ...values] = tx.$executeRaw.mock.calls[0];
    expect(strings.join("?")).toMatch(
      /ON CONFLICT \("tripId", "protectedAreaId"\) DO UPDATE/,
    );
    expect(strings.join("?")).toMatch(/"pointCount" \+ 1/);
    expect(values).toEqual(
      expect.arrayContaining(["trip-1", "area-demo", "event-1"]),
    );
  });

  it("does not query or write for stale, null or unassigned points", async () => {
    for (const stale of [
      point({ positionAgeAtReceiptMs: 46_000 }),
      point({ latitude: null, longitude: null }),
      point({ tripId: null }),
      point({ currentFix: false }),
    ]) {
      const tx = client();
      expect(await recordZoneHits(tx as never, stale)).toEqual([]);
      expect(tx.protectedArea.findMany).not.toHaveBeenCalled();
      expect(tx.$executeRaw).not.toHaveBeenCalled();
    }
  });

  it("writes nothing when the bbox candidate does not contain the point", async () => {
    const tx = client();
    expect(
      await recordZoneHits(
        tx as never,
        point({ latitude: -4.0435, longitude: 39.6682 }),
      ),
    ).toEqual([]);
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });
});

describe("aggregateZoneHits and backfill", () => {
  const points = [
    point({ eventId: "e2", fixCapturedAt: new Date("2026-11-08T09:10:00Z") }),
    point({ eventId: "e1", fixCapturedAt: new Date("2026-11-08T09:00:00Z") }),
    point({ eventId: "e1", fixCapturedAt: new Date("2026-11-08T09:00:00Z") }),
    point({ eventId: "e3", positionAgeAtReceiptMs: 30_000 }),
    point({ eventId: "e4", latitude: -4.0435, longitude: 39.6682 }),
    point({ eventId: "e5", tripId: "trip-2", simulated: false }),
  ];

  it("counts each fresh event once and tracks first and last fixes", () => {
    const result = aggregateZoneHits(points, areas);
    expect(result).toEqual([
      {
        tripId: "trip-1",
        protectedAreaId: "area-demo",
        firstEventId: "e1",
        firstCapturedAt: new Date("2026-11-08T09:00:00Z"),
        lastCapturedAt: new Date("2026-11-08T09:10:00Z"),
        pointCount: 2,
        simulated: true,
      },
      expect.objectContaining({
        tripId: "trip-2",
        pointCount: 1,
        simulated: false,
      }),
    ]);
    expect(aggregateZoneHits(points, areas)).toEqual(result);
  });

  it("backfill writes absolute counts and is idempotent", async () => {
    const rows = points.map((p) => ({ ...p, id: p.eventId }));
    const client = {
      protectedArea: { findMany: vi.fn().mockResolvedValue([zoneRow]) },
      trackerEvent: { findMany: vi.fn().mockResolvedValue(rows) },
      $executeRaw: vi.fn().mockResolvedValue(1),
    };
    const first = await backfillTripZoneAlerts(client as never);
    const second = await backfillTripZoneAlerts(client as never);
    expect(first).toEqual(second);
    expect(first.alertsWritten).toBe(2);
    const calls = client.$executeRaw.mock.calls;
    expect(calls).toHaveLength(4);
    const sql = (calls[0][0] as string[]).join("?");
    expect(sql).toMatch(/"pointCount" = EXCLUDED."pointCount"/);
    expect(sql).not.toMatch(/"state"/);
    const valuesWithoutIds = calls.map((call) => call.slice(2));
    expect(valuesWithoutIds[2]).toEqual(valuesWithoutIds[0]);
    expect(client.trackerEvent.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          currentFix: true,
          positionAgeAtReceiptMs: { lte: 10_000 },
        }),
      }),
    );
  });
});

describe("alert review rules", () => {
  it("requires a 3–500 character reason to dismiss", () => {
    expect(parseZoneReviewInput({ action: "acknowledge" })).toEqual({
      action: "acknowledge",
    });
    expect(
      parseZoneReviewInput({ action: "dismiss", reason: "  GPS   error " }),
    ).toEqual({ action: "dismiss", reason: "GPS error" });
    expect(parseZoneReviewInput({ action: "dismiss" })).toBeNull();
    expect(
      parseZoneReviewInput({ action: "dismiss", reason: "ok" }),
    ).toBeNull();
    expect(
      parseZoneReviewInput({ action: "dismiss", reason: "x".repeat(501) }),
    ).toBeNull();
    expect(parseZoneReviewInput({ action: "report" })).toBeNull();
    expect(parseZoneReviewInput(null)).toBeNull();
  });

  it("moves open → acknowledged → dismissed; dismissed is final", () => {
    const dismiss = {
      action: "dismiss",
      reason: "Boat was transiting",
    } as const;
    expect(nextZoneAlertState("open", { action: "acknowledge" })).toEqual({
      state: "acknowledged",
      changed: true,
    });
    expect(
      nextZoneAlertState("acknowledged", { action: "acknowledge" }),
    ).toEqual({ state: "acknowledged", changed: false });
    expect(nextZoneAlertState("open", dismiss)).toEqual({
      state: "dismissed_with_reason",
      changed: true,
    });
    expect(nextZoneAlertState("acknowledged", dismiss)).toEqual({
      state: "dismissed_with_reason",
      changed: true,
    });
    expect(nextZoneAlertState("dismissed_with_reason", dismiss)).toEqual({
      error: "ALERT_DISMISSED",
    });
  });
});
