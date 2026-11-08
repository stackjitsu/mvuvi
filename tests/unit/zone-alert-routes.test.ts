import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  receiptFind: vi.fn(),
  receiptCreate: vi.fn(),
  alertFindFirst: vi.fn(),
  alertFindMany: vi.fn(),
  alertUpdateMany: vi.fn(),
  alertFindUniqueOrThrow: vi.fn(),
  tripFindFirst: vi.fn(),
  eventFindMany: vi.fn(),
}));
vi.mock("@/db/client", () => {
  const client = {
    siteAssignment: { findUnique: m.assignment },
    bmuMutationReceipt: { findUnique: m.receiptFind, create: m.receiptCreate },
    tripZoneAlert: {
      findFirst: m.alertFindFirst,
      findMany: m.alertFindMany,
      updateMany: m.alertUpdateMany,
      findUniqueOrThrow: m.alertFindUniqueOrThrow,
    },
    trip: { findFirst: m.tripFindFirst },
    trackerEvent: { findMany: m.eventFindMany },
  };
  return {
    prisma: {
      ...client,
      $transaction: async (fn: (tx: typeof client) => unknown) => fn(client),
    },
  };
});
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

import { GET as listAlerts } from "@/app/api/v1/bmu/sites/[siteId]/zone-alerts/route";
import { POST as reviewAlert } from "@/app/api/v1/bmu/sites/[siteId]/zone-alerts/[alertId]/review/route";
import { GET as tripAlerts } from "@/app/api/v1/bmu/sites/[siteId]/trips/[tripId]/zone-alerts/route";

const site = "site-1";
const params = <T extends Record<string, string>>(value: T) => ({
  params: Promise.resolve(value),
});
const post = (body: unknown, key: string | null = "key-1") =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
const get = () => new Request("http://localhost/api");

const area = {
  id: "area-demo",
  name: "Demo protected zone (synthetic)",
  source: "synthetic_demo",
  wdpaId: null,
  designation: "Synthetic demo zone",
  iucnCategory: null,
  realm: "marine",
  synthetic: true,
  sourceVersion: "fixture-v1",
  licence: "Synthetic",
  attribution: "Synthetic — made for Mvuvi tests; not from WDPA.",
};
const geometry = {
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
};
const alertRow = (overrides: Record<string, unknown> = {}) => ({
  id: "alert-1",
  tripId: "trip-1",
  protectedAreaId: "area-demo",
  firstEventId: "event-1",
  firstCapturedAt: new Date("2026-11-08T09:00:14Z"),
  lastCapturedAt: new Date("2026-11-08T09:10:14Z"),
  pointCount: 3,
  simulated: true,
  state: "open",
  acknowledgedAt: null,
  reason: null,
  createdAt: new Date("2026-11-08T09:00:15Z"),
  acknowledgedBy: null,
  protectedArea: area,
  trip: {
    id: "trip-1",
    recordNumber: 7,
    createdAt: new Date("2026-11-08T08:30:00Z"),
    vessel: { id: "vessel-1", label: "DHOW-001", registrationRef: "DEMO-REG" },
  },
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "user-1" });
  m.assignment.mockResolvedValue({ capabilities: ["landing_checker"] });
  m.receiptFind.mockResolvedValue(null);
  m.receiptCreate.mockResolvedValue({});
  m.alertFindFirst.mockResolvedValue({ id: "alert-1", state: "open" });
  m.alertUpdateMany.mockResolvedValue({ count: 1 });
});

describe("GET zone alerts", () => {
  it("lists only alerts on the home BMU's vessels, open first", async () => {
    m.alertFindMany.mockResolvedValue([
      alertRow({ id: "alert-2", state: "dismissed_with_reason" }),
      alertRow(),
    ]);
    const response = await listAlerts(get(), params({ siteId: site }));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(m.alertFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { trip: { vessel: { homeSiteId: site } } },
      }),
    );
    expect(body.items.map((item: { id: string }) => item.id)).toEqual([
      "alert-1",
      "alert-2",
    ]);
    expect(body.items[0]).toMatchObject({
      tripReference: "TRP-2026-00007",
      pointCount: 3,
      area: { synthetic: true, name: "Demo protected zone (synthetic)" },
    });
  });

  it("requires a BMU site assignment", async () => {
    m.assignment.mockResolvedValue(null);
    const response = await listAlerts(get(), params({ siteId: site }));
    expect(response.status).toBe(403);
    expect(m.alertFindMany).not.toHaveBeenCalled();
  });

  it("returns a trip's alerts with the zone and the fresh points inside it", async () => {
    m.tripFindFirst.mockResolvedValue({ id: "trip-1" });
    m.alertFindMany.mockResolvedValue([
      alertRow({ protectedArea: { ...area, geometry } }),
    ]);
    const event = (id: string, latitude: number, longitude: number) => ({
      id,
      eventId: `gps-${id}`,
      tripId: "trip-1",
      latitude,
      longitude,
      fixCapturedAt: new Date("2026-11-08T09:00:14Z"),
      currentFix: true,
      positionAgeAtReceiptMs: 1_000,
      simulated: true,
    });
    m.eventFindMany.mockResolvedValue([
      event("in", -4.05992, 39.71006),
      event("out", -4.0435, 39.6682),
    ]);
    const response = await tripAlerts(
      get(),
      params({ siteId: site, tripId: "trip-1" }),
    );
    expect(response.status).toBe(200);
    expect(m.tripFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "trip-1", siteId: site, vessel: { homeSiteId: site } },
      }),
    );
    expect(m.eventFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          currentFix: true,
          positionAgeAtReceiptMs: { lte: 10_000 },
        }),
      }),
    );
    const [item] = (await response.json()).items;
    expect(item.geometry.type).toBe("Polygon");
    expect(item.points.map((p: { eventId: string }) => p.eventId)).toEqual([
      "gps-in",
    ]);
    expect(item.area).not.toHaveProperty("geometry");
  });

  it("404s a trip of another BMU", async () => {
    m.tripFindFirst.mockResolvedValue(null);
    const response = await tripAlerts(
      get(),
      params({ siteId: site, tripId: "trip-x" }),
    );
    expect(response.status).toBe(404);
  });
});

describe("POST zone alert review", () => {
  const review = (body: unknown, key?: string | null) =>
    reviewAlert(post(body, key), params({ siteId: site, alertId: "alert-1" }));

  it("acknowledges an open alert and records the reviewer", async () => {
    m.alertFindUniqueOrThrow.mockResolvedValue(
      alertRow({
        state: "acknowledged",
        acknowledgedAt: new Date("2026-11-08T10:00:00Z"),
        acknowledgedBy: { name: "Demo Checker" },
      }),
    );
    const response = await review({ action: "acknowledge" });
    expect(response.status).toBe(200);
    expect(m.alertFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "alert-1", trip: { vessel: { homeSiteId: site } } },
      }),
    );
    expect(m.alertUpdateMany).toHaveBeenCalledWith({
      where: { id: "alert-1", state: "open" },
      data: expect.objectContaining({
        state: "acknowledged",
        acknowledgedById: "user-1",
        reason: null,
      }),
    });
    const body = await response.json();
    expect(body.alert).toMatchObject({
      state: "acknowledged",
      reviewedByName: "Demo Checker",
    });
    expect(m.receiptCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ operation: "zone_alert.acknowledge" }),
      }),
    );
  });

  it("dismisses with a required reason", async () => {
    m.alertFindUniqueOrThrow.mockResolvedValue(
      alertRow({ state: "dismissed_with_reason", reason: "GPS error" }),
    );
    const missing = await review({ action: "dismiss", reason: " " });
    expect(missing.status).toBe(400);
    expect((await missing.json()).error.code).toBe("INVALID_ZONE_REVIEW");
    expect(m.alertUpdateMany).not.toHaveBeenCalled();

    const response = await review({ action: "dismiss", reason: "GPS error" });
    expect(response.status).toBe(200);
    expect(m.alertUpdateMany).toHaveBeenCalledWith({
      where: { id: "alert-1", state: "open" },
      data: expect.objectContaining({
        state: "dismissed_with_reason",
        reason: "GPS error",
      }),
    });
  });

  it("requires an Idempotency-Key and replays a repeated request", async () => {
    expect((await review({ action: "acknowledge" }, null)).status).toBe(400);
    m.receiptFind.mockResolvedValue({
      operation: "zone_alert.acknowledge",
      requestHash: "different",
      status: 200,
      response: {},
    });
    const conflict = await review({ action: "acknowledge" });
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("refuses to change a dismissed alert and 404s other BMUs' alerts", async () => {
    m.alertFindFirst.mockResolvedValueOnce({
      id: "alert-1",
      state: "dismissed_with_reason",
    });
    const dismissed = await review({ action: "acknowledge" });
    expect(dismissed.status).toBe(409);
    expect((await dismissed.json()).error.code).toBe("ALERT_DISMISSED");

    m.alertFindFirst.mockResolvedValueOnce(null);
    expect((await review({ action: "acknowledge" })).status).toBe(404);
  });
});
