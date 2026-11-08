import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  vesselFindFirst: vi.fn(),
  tripFindUnique: vi.fn(),
  tripFindFirst: vi.fn(),
  tripCreate: vi.fn(),
  tripUpdateMany: vi.fn(),
  landingFindUnique: vi.fn(),
  receiptFind: vi.fn(),
  receiptCreate: vi.fn(),
  deviceFind: vi.fn(),
  deviceUpdateMany: vi.fn(),
  deviceUpsert: vi.fn(),
  incidentFindFirst: vi.fn(),
  incidentUpdateMany: vi.fn(),
  incidentFindUniqueOrThrow: vi.fn(),
}));
vi.mock("@/db/client", () => {
  const client = {
    siteAssignment: { findUnique: m.assignment },
    vessel: { findFirst: m.vesselFindFirst },
    trip: {
      findUnique: m.tripFindUnique,
      findFirst: m.tripFindFirst,
      create: m.tripCreate,
      updateMany: m.tripUpdateMany,
    },
    landing: { findUnique: m.landingFindUnique },
    bmuMutationReceipt: { findUnique: m.receiptFind, create: m.receiptCreate },
    trackerDevice: {
      findUnique: m.deviceFind,
      updateMany: m.deviceUpdateMany,
      upsert: m.deviceUpsert,
    },
    tripSosIncident: {
      findFirst: m.incidentFindFirst,
      updateMany: m.incidentUpdateMany,
      findUniqueOrThrow: m.incidentFindUniqueOrThrow,
    },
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

import { POST as dispatch } from "@/app/api/v1/bmu/sites/[siteId]/trips/route";
import { POST as linkLanding } from "@/app/api/v1/bmu/sites/[siteId]/trips/[tripId]/landing/route";
import { POST as closeTrip } from "@/app/api/v1/bmu/sites/[siteId]/trips/[tripId]/close/route";
import { POST as pairTracker } from "@/app/api/v1/bmu/sites/[siteId]/vessels/[vesselId]/tracker/route";
import { POST as acknowledge } from "@/app/api/v1/bmu/sites/[siteId]/sos/[incidentId]/acknowledge/route";
import { hashDeviceCredential } from "@/server/application/trips/device-credential";
import { requestHash } from "@/server/application/trips/trip-rules";

const site = "site-1";
const post = (body: unknown, key: string | null = "key-1") =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
const params = <T extends Record<string, string>>(value: T) => ({
  params: Promise.resolve(value),
});
const errorCode = async (response: Response) =>
  ((await response.json()) as { error: { code: string } }).error.code;

const soon = () => new Date(Date.now() + 6 * 3_600_000).toISOString();
const tripRow = (overrides: Record<string, unknown> = {}) => ({
  id: "trip-1",
  recordNumber: 3,
  createdAt: new Date("2026-11-08T05:00:00Z"),
  vesselId: "vessel-1",
  siteId: site,
  status: "dispatched",
  dispatchedAt: new Date(Date.now() - 3_600_000),
  expectedReturnAt: new Date(Date.now() + 3_600_000),
  returnedAt: null,
  closedAt: null,
  closeReason: null,
  landingId: null,
  crewSize: null,
  gearType: null,
  gearCount: null,
  requestHash: "hash",
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "attendant-1" });
  m.assignment.mockResolvedValue({ capabilities: ["landing_attendant"] });
  m.vesselFindFirst.mockResolvedValue({
    id: "vessel-1",
    label: "DHOW-001",
    registrationRef: "MSA-1",
  });
  m.tripFindUnique.mockResolvedValue(null);
  m.tripFindFirst.mockResolvedValue(null);
  m.tripCreate.mockImplementation(async ({ data }) => tripRow(data));
  m.tripUpdateMany.mockResolvedValue({ count: 1 });
  m.receiptFind.mockResolvedValue(null);
  m.receiptCreate.mockResolvedValue({});
  m.deviceFind.mockResolvedValue(null);
  m.deviceUpdateMany.mockResolvedValue({ count: 0 });
  m.deviceUpsert.mockImplementation(async ({ create }) => ({
    deviceId: create.deviceId,
    source: create.source,
    pairedAt: create.pairedAt,
  }));
});

describe("dispatch", () => {
  const body = () => ({ vesselId: "vessel-1", expectedReturnAt: soon() });

  it("creates a trip shown as TRP-YYYY-NNNNN and at sea", async () => {
    const response = await dispatch(post(body()), params({ siteId: site }));
    expect(response.status).toBe(201);
    const result = await response.json();
    expect(result.trip.reference).toBe("TRP-2026-00003");
    expect(result.trip.status).toBe("dispatched");
    expect(m.tripCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          siteId: site,
          vesselId: "vessel-1",
          dispatchedById: "attendant-1",
          idempotencyKey: "key-1",
        }),
      }),
    );
  });

  it("requires an Idempotency-Key and attendant access", async () => {
    const noKey = await dispatch(post(body(), null), params({ siteId: site }));
    expect(noKey.status).toBe(400);
    expect(await errorCode(noKey)).toBe("IDEMPOTENCY_KEY_REQUIRED");

    m.assignment.mockResolvedValue({ capabilities: ["landing_checker"] });
    const checker = await dispatch(post(body()), params({ siteId: site }));
    expect(checker.status).toBe(403);
    expect(await errorCode(checker)).toBe("SITE_ACCESS_REQUIRED");
    expect(m.tripCreate).not.toHaveBeenCalled();
  });

  it("rejects a second open trip for the same vessel", async () => {
    m.tripFindFirst.mockResolvedValue(tripRow());
    const response = await dispatch(post(body()), params({ siteId: site }));
    expect(response.status).toBe(409);
    expect(await errorCode(response)).toBe("TRIP_ALREADY_OPEN");
    expect(m.tripCreate).not.toHaveBeenCalled();
  });

  it("maps the one-open-trip index race to TRIP_ALREADY_OPEN", async () => {
    m.tripCreate.mockRejectedValue(
      Object.assign(new Error("unique"), { code: "P2002" }),
    );
    const response = await dispatch(post(body()), params({ siteId: site }));
    expect(response.status).toBe(409);
    expect(await errorCode(response)).toBe("TRIP_ALREADY_OPEN");
  });

  it("replays the same key and body; conflicts on a different body", async () => {
    const first = body();
    const hash = requestHash(`trip.dispatch:${site}`, {
      vesselId: "vessel-1",
      dispatchedAt: null,
      expectedReturnAt: first.expectedReturnAt,
      crewSize: null,
      gearType: null,
      gearCount: null,
    });
    m.tripFindUnique.mockResolvedValue(tripRow({ requestHash: hash }));
    const replay = await dispatch(post(first), params({ siteId: site }));
    expect(replay.status).toBe(200);
    expect((await replay.json()).replay).toBe(true);

    const conflict = await dispatch(
      post({ ...first, crewSize: 4 }),
      params({ siteId: site }),
    );
    expect(conflict.status).toBe(409);
    expect(await errorCode(conflict)).toBe("IDEMPOTENCY_CONFLICT");
    expect(m.tripCreate).not.toHaveBeenCalled();
  });

  it("only dispatches vessels registered at this BMU", async () => {
    m.vesselFindFirst.mockResolvedValue(null);
    const response = await dispatch(post(body()), params({ siteId: site }));
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe("VESSEL_NOT_FOUND");
  });
});

describe("link landing", () => {
  const context = params({ siteId: site, tripId: "trip-1" });
  const landing = (overrides: Record<string, unknown> = {}) => ({
    id: "landing-1",
    siteId: site,
    occurredAt: new Date(),
    recordNumber: 15,
    createdAt: new Date("2026-11-08T08:00:00Z"),
    trip: null,
    ...overrides,
  });

  it("closes an open trip as returned at the landing time", async () => {
    const at = new Date();
    m.tripFindFirst.mockResolvedValue(tripRow());
    m.landingFindUnique.mockResolvedValue(landing({ occurredAt: at }));
    const response = await linkLanding(
      post({ landingId: "landing-1" }),
      context,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "returned",
      landingReference: "LDG-2026-00015",
      replay: false,
    });
    expect(m.tripUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "trip-1", status: "dispatched" },
        data: expect.objectContaining({
          status: "returned",
          landingId: "landing-1",
          returnedAt: at,
        }),
      }),
    );
    expect(m.receiptCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "attendant-1",
          idempotencyKey: "key-1",
          operation: "trip.link_landing",
        }),
      }),
    );
  });

  it("refuses closed trips, linked landings, early landings and unassigned sites", async () => {
    m.tripFindFirst.mockResolvedValue(tripRow({ status: "returned" }));
    m.landingFindUnique.mockResolvedValue(landing());
    expect(
      await errorCode(
        await linkLanding(post({ landingId: "landing-1" }), context),
      ),
    ).toBe("TRIP_NOT_OPEN");

    m.tripFindFirst.mockResolvedValue(tripRow());
    m.landingFindUnique.mockResolvedValue(landing({ trip: { id: "trip-9" } }));
    expect(
      await errorCode(
        await linkLanding(post({ landingId: "landing-1" }), context),
      ),
    ).toBe("LANDING_ALREADY_LINKED");

    m.landingFindUnique.mockResolvedValue(
      landing({ occurredAt: new Date(Date.now() - 2 * 3_600_000) }),
    );
    expect(
      await errorCode(
        await linkLanding(post({ landingId: "landing-1" }), context),
      ),
    ).toBe("LANDING_BEFORE_DISPATCH");

    m.landingFindUnique.mockResolvedValue(landing({ siteId: "other-site" }));
    m.assignment.mockImplementation(async ({ where }) =>
      where.siteId_userId.siteId === site
        ? { capabilities: ["landing_attendant"] }
        : null,
    );
    const response = await linkLanding(
      post({ landingId: "landing-1" }),
      context,
    );
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe("LANDING_NOT_FOUND");
    expect(m.tripUpdateMany).not.toHaveBeenCalled();
  });

  it("allows a landing at another site the user is assigned to", async () => {
    m.tripFindFirst.mockResolvedValue(tripRow());
    m.landingFindUnique.mockResolvedValue(landing({ siteId: "other-site" }));
    m.assignment.mockResolvedValue({ capabilities: ["landing_attendant"] });
    expect(
      (await linkLanding(post({ landingId: "landing-1" }), context)).status,
    ).toBe(200);
  });

  it("replays the stored response for the same key and body", async () => {
    m.receiptFind.mockResolvedValue({
      operation: "trip.link_landing",
      requestHash: requestHash(`trip.landing:${site}:trip-1`, {
        landingId: "landing-1",
      }),
      status: 200,
      response: { tripId: "trip-1", status: "returned" },
    });
    const replay = await linkLanding(post({ landingId: "landing-1" }), context);
    expect(replay.status).toBe(200);
    expect((await replay.json()).replay).toBe(true);
    const conflict = await linkLanding(
      post({ landingId: "landing-2" }),
      context,
    );
    expect(conflict.status).toBe(409);
    expect(await errorCode(conflict)).toBe("IDEMPOTENCY_CONFLICT");
    expect(m.tripUpdateMany).not.toHaveBeenCalled();
  });
});

describe("close without landing", () => {
  const context = params({ siteId: site, tripId: "trip-1" });

  it("requires a reason and an open trip", async () => {
    expect(
      await errorCode(await closeTrip(post({ reason: "" }), context)),
    ).toBe("CLOSE_REASON_REQUIRED");
    m.tripFindFirst.mockResolvedValue(tripRow());
    m.tripUpdateMany.mockResolvedValue({ count: 0 });
    expect(
      await errorCode(
        await closeTrip(post({ reason: "Engine failure" }), context),
      ),
    ).toBe("TRIP_NOT_OPEN");
    m.tripUpdateMany.mockResolvedValue({ count: 1 });
    const response = await closeTrip(
      post({ reason: "Engine failure" }),
      context,
    );
    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("closed_without_landing");
  });
});

describe("tracker pairing", () => {
  const context = params({ siteId: site, vesselId: "vessel-1" });

  it("returns the credential once and stores only its hash", async () => {
    const response = await pairTracker(
      post({ action: "pair", deviceId: "wokwi-gps-001" }),
      context,
    );
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.credential).toMatch(/^mvt_[A-Za-z0-9_-]{43}$/);
    expect(body.tracker).toMatchObject({
      deviceId: "wokwi-gps-001",
      simulated: true,
    });
    const stored = m.deviceUpsert.mock.calls[0][0].create;
    expect(stored.credentialHash).toBe(hashDeviceCredential(body.credential));
    expect(JSON.stringify(m.deviceUpsert.mock.calls)).not.toContain(
      body.credential,
    );
    const receipt = m.receiptCreate.mock.calls[0][0].data.response;
    expect(receipt.credential).toBeNull();
    expect(JSON.stringify(receipt)).not.toContain(body.credential);
  });

  it("refuses a device paired to another vessel", async () => {
    m.deviceFind.mockResolvedValue({ vesselId: "vessel-2", active: true });
    const response = await pairTracker(
      post({ action: "pair", deviceId: "wokwi-gps-001" }),
      context,
    );
    expect(response.status).toBe(409);
    expect(await errorCode(response)).toBe("DEVICE_ALREADY_PAIRED");
  });
});

describe("SOS acknowledgement", () => {
  it("records that a person at the home BMU has seen the alert", async () => {
    m.assignment.mockResolvedValue({ capabilities: ["landing_checker"] });
    m.incidentFindFirst.mockResolvedValue({
      id: "incident-1",
      acknowledgedAt: null,
      cancelledAt: null,
    });
    m.incidentUpdateMany.mockResolvedValue({ count: 1 });
    m.incidentFindUniqueOrThrow.mockResolvedValue({
      id: "incident-1",
      tripId: "trip-1",
      vesselId: "vessel-1",
      deviceId: "wokwi-gps-001",
      incidentId: "sos-00000065-23000",
      state: "acknowledged",
      simulated: true,
      openedAt: new Date(),
      lastEventAt: new Date(),
      lastLatitude: null,
      lastLongitude: null,
      lastFixCapturedAt: null,
      lastPositionAgeMs: null,
      acknowledgedAt: new Date(),
      cancelledAt: null,
      vessel: { label: "DHOW-001", registrationRef: "MSA-1" },
      acknowledgedBy: { name: "Attendant" },
    });
    const response = await acknowledge(
      post({}),
      params({ siteId: site, incidentId: "incident-1" }),
    );
    expect(response.status).toBe(200);
    expect(m.incidentFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "incident-1", vessel: { homeSiteId: site } },
      }),
    );
    expect(m.incidentUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          acknowledgedById: "attendant-1",
          state: "acknowledged",
        }),
      }),
    );
  });

  it("does not acknowledge incidents of another BMU's vessels", async () => {
    m.incidentFindFirst.mockResolvedValue(null);
    const response = await acknowledge(
      post({}),
      params({ siteId: site, incidentId: "incident-x" }),
    );
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe("SOS_NOT_FOUND");
  });
});
