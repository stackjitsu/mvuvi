import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  device: vi.fn(),
  eventFind: vi.fn(),
  eventCreate: vi.fn(),
  openTrip: vi.fn(),
  incidentFind: vi.fn(),
  incidentCreate: vi.fn(),
  incidentUpdate: vi.fn(),
  areaFind: vi.fn(),
  executeRaw: vi.fn(),
}));
vi.mock("@/db/client", () => {
  const tx = {
    trackerEvent: { create: m.eventCreate },
    protectedArea: { findMany: m.areaFind },
    $executeRaw: m.executeRaw,
    tripSosIncident: {
      findUnique: m.incidentFind,
      create: m.incidentCreate,
      update: m.incidentUpdate,
    },
  };
  return {
    prisma: {
      trackerDevice: { findUnique: m.device },
      trackerEvent: { findUnique: m.eventFind },
      trip: { findFirst: m.openTrip },
      $transaction: async (fn: (client: typeof tx) => unknown) => fn(tx),
    },
  };
});
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: vi.fn(),
  ReporterAuthorizationError: class extends Error {},
}));

import { POST } from "@/app/api/v1/tracker/events/route";
import { hashDeviceCredential } from "@/server/application/trips/device-credential";
import { ingestTrackerEvent } from "@/server/application/trips/ingest";
import { trackerPayloadSha256 } from "@/server/application/trips/tracker-event";
import { mapSyntheticFeature } from "@/server/application/protected-areas/wdpa";

const root = resolve(import.meta.dirname, "../..");
const envelopes = readFileSync(
  resolve(
    root,
    "integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl",
  ),
  "utf8",
)
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line) as { event: Record<string, unknown> });
const edge = JSON.parse(
  readFileSync(
    resolve(root, "tests/fixtures/vessel-trips/edge-cases.json"),
    "utf8",
  ),
) as {
  trip: { dispatchedAt: string };
  receivedAt: string;
  cases: Record<
    string,
    {
      event: Record<string, unknown>;
      expect: { status: number; code?: string };
    }
  >;
};

const CREDENTIAL = "mvt_test-credential-0123456789";
const request = (body: unknown, authorization = `Bearer ${CREDENTIAL}`) =>
  new Request("http://localhost/api/v1/tracker/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authorization,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const receivedAt = new Date(edge.receivedAt);
const ingest = (body: unknown, authorization?: string) =>
  ingestTrackerEvent(request(body, authorization), () => receivedAt);

beforeEach(() => {
  vi.clearAllMocks();
  m.device.mockImplementation(
    async ({ where }: { where: { credentialHash: string } }) =>
      where.credentialHash === hashDeviceCredential(CREDENTIAL)
        ? {
            deviceId: "wokwi-gps-001",
            vesselId: "vessel-1",
            active: true,
            source: "wokwi_simulated",
          }
        : null,
  );
  m.eventFind.mockResolvedValue(null);
  m.eventCreate.mockResolvedValue({ id: "event-1" });
  m.openTrip.mockResolvedValue({
    id: "trip-1",
    status: "dispatched",
    dispatchedAt: new Date(edge.trip.dispatchedAt),
    returnedAt: null,
  });
  m.incidentFind.mockResolvedValue(null);
  m.incidentCreate.mockResolvedValue({ id: "incident-1", state: "open" });
  m.incidentUpdate.mockResolvedValue({ id: "incident-1", state: "cancelled" });
  m.areaFind.mockResolvedValue([syntheticZoneRow]);
  m.executeRaw.mockResolvedValue(1);
});

// The committed synthetic demo zone around the simulator's fixed position.
const syntheticZone = mapSyntheticFeature(
  JSON.parse(
    readFileSync(
      resolve(
        root,
        "tests/fixtures/protected-areas/synthetic-demo-zone.geojson",
      ),
      "utf8",
    ),
  ),
);
const syntheticZoneRow = {
  id: "area-demo",
  geometry: syntheticZone.geometry,
  minLatitude: syntheticZone.minLatitude,
  maxLatitude: syntheticZone.maxLatitude,
  minLongitude: syntheticZone.minLongitude,
  maxLongitude: syntheticZone.maxLongitude,
};

describe("protected-area detection during ingestion", () => {
  const fixAt = (index: number) =>
    Date.parse(
      (envelopes[index].event.lastPosition as { fixCapturedAt: string })
        .fixCapturedAt,
    );
  const ingestAt = (body: unknown, at: number) =>
    ingestTrackerEvent(request(body), () => new Date(at));

  it("records a fresh fix inside an area once, in the event transaction", async () => {
    const response = await ingestAt(envelopes[0], fixAt(0) + 1_000);
    expect(response.status).toBe(201);
    expect((await response.json()).protectedAreaIds).toEqual(["area-demo"]);
    expect(m.areaFind).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          active: true,
          minLatitude: { lte: -4.05992 },
          maxLatitude: { gte: -4.05992 },
        }),
      }),
    );
    expect(m.executeRaw).toHaveBeenCalledTimes(1);
    const values = m.executeRaw.mock.calls[0].slice(1);
    expect(values).toEqual(
      expect.arrayContaining(["trip-1", "area-demo", "event-1", true]),
    );
  });

  it("never creates alerts from a stale or delayed fix", async () => {
    // Received 46 s after the fix: stored, shown as delayed, not checked.
    const response = await ingest(envelopes[0]);
    expect(response.status).toBe(201);
    expect((await response.json()).protectedAreaIds).toEqual([]);
    expect(m.areaFind).not.toHaveBeenCalled();
    expect(m.executeRaw).not.toHaveBeenCalled();
  });

  it("never creates alerts from a null position or an unassigned event", async () => {
    await ingestAt(envelopes[3], Date.parse("2026-11-08T09:00:46Z"));
    m.openTrip.mockResolvedValue(null);
    await ingestAt(envelopes[0], fixAt(0) + 1_000);
    expect(m.executeRaw).not.toHaveBeenCalled();
  });

  it("does not count a replayed or racing duplicate event again", async () => {
    m.eventFind.mockResolvedValue({
      id: "event-1",
      tripId: "trip-1",
      payloadSha256: trackerPayloadSha256(envelopes[0].event),
    });
    const replay = await ingestAt(envelopes[0], fixAt(0) + 1_000);
    expect(replay.status).toBe(200);
    expect(m.executeRaw).not.toHaveBeenCalled();

    // A concurrent insert fails on the unique key before detection runs; the
    // transaction (and any alert write) rolls back and a replay is returned.
    m.eventFind.mockReset();
    m.eventFind.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "event-1",
      tripId: "trip-1",
      payloadSha256: trackerPayloadSha256(envelopes[0].event),
    });
    m.eventCreate.mockRejectedValueOnce(
      Object.assign(new Error("unique"), { code: "P2002" }),
    );
    const raced = await ingestAt(envelopes[0], fixAt(0) + 1_000);
    expect((await raced.json()).replay).toBe(true);
    expect(m.executeRaw).not.toHaveBeenCalled();
  });
});

describe("POST /api/v1/tracker/events", () => {
  it("requires a valid per-device bearer credential; deviceId alone never authorises", async () => {
    const missing = await POST(
      new Request("http://localhost/api/v1/tracker/events", {
        method: "POST",
        body: JSON.stringify(envelopes[0].event),
      }),
    );
    expect(missing.status).toBe(401);
    expect(missing.headers.get("WWW-Authenticate")).toContain("Bearer");
    expect((await missing.json()).error.code).toBe("TRACKER_AUTH_REQUIRED");

    const wrong = await ingest(envelopes[0].event, "Bearer mvt_guess");
    expect(wrong.status).toBe(401);
    expect((await wrong.json()).error.code).toBe("TRACKER_AUTH_INVALID");
    expect(m.device).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { credentialHash: hashDeviceCredential("mvt_guess") },
      }),
    );
    expect(m.eventCreate).not.toHaveBeenCalled();
  });

  it("rejects an unpaired or inactive device", async () => {
    m.device.mockResolvedValue({
      deviceId: "wokwi-gps-001",
      vesselId: "vessel-1",
      active: false,
      source: "wokwi_simulated",
    });
    expect((await ingest(envelopes[0].event)).status).toBe(401);
  });

  it("returns 403 DEVICE_MISMATCH when the body names another device", async () => {
    const response = await ingest(edge.cases.wrongDevice.event);
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("DEVICE_MISMATCH");
    expect(m.eventCreate).not.toHaveBeenCalled();
  });

  it("limits the body to 16 KiB and validates JSON and schema", async () => {
    const big = { ...envelopes[0].event, padding: "x".repeat(17 * 1024) };
    expect((await ingest(big)).status).toBe(413);
    expect((await ingest("{not json")).status).toBe(400);
    const invalid = await ingest({
      ...envelopes[0].event,
      schemaVersion: "tracker-demo-v1",
    });
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.code).toBe("INVALID_TRACKER_EVENT");
  });

  it("stores a position inside the open trip window with server receipt fields", async () => {
    const response = await ingest(envelopes[0]);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).toMatchObject({
      tripId: "trip-1",
      assigned: true,
      simulated: true,
      receivedAt: receivedAt.toISOString(),
      positionAgeAtReceiptMs: 46_000,
    });
    expect(m.eventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tripId: "trip-1",
          deviceId: "wokwi-gps-001",
          vesselId: "vessel-1",
          eventId: "gps-00000065-1",
          kind: "position",
          latitude: -4.05992,
          longitude: 39.71006,
          receivedAt,
          positionAgeAtReceiptMs: 46_000,
          payload: envelopes[0].event,
          payloadSha256: trackerPayloadSha256(envelopes[0].event),
        }),
      }),
    );
    expect(m.incidentCreate).not.toHaveBeenCalled();
  });

  it("stores an event captured outside the trip window as unassigned", async () => {
    const response = await ingest(edge.cases.outOfTripWindow.event);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      tripId: null,
      assigned: false,
    });
    m.openTrip.mockResolvedValue(null);
    expect(await (await ingest(envelopes[0].event)).json()).toMatchObject({
      tripId: null,
    });
  });

  it("replays an identical duplicate and conflicts on a changed payload", async () => {
    m.eventFind.mockResolvedValue({
      id: "event-1",
      tripId: "trip-1",
      payloadSha256: trackerPayloadSha256(envelopes[0].event),
    });
    const replay = await ingest(envelopes[0]);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toMatchObject({ id: "event-1", replay: true });

    const conflict = await ingest(edge.cases.conflictingDuplicate.event);
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).error.code).toBe("EVENT_CONFLICT");
    expect(m.eventCreate).not.toHaveBeenCalled();
  });

  it("treats a concurrent insert of the same event as a replay", async () => {
    m.eventCreate.mockRejectedValueOnce(
      Object.assign(new Error("unique"), { code: "P2002" }),
    );
    m.eventFind.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "event-1",
      tripId: "trip-1",
      payloadSha256: trackerPayloadSha256(envelopes[0].event),
    });
    const response = await ingest(envelopes[0]);
    expect(response.status).toBe(200);
    expect((await response.json()).replay).toBe(true);
  });

  it("opens an SOS incident on receipt without acknowledging it", async () => {
    const response = await ingest(envelopes[1]);
    expect(response.status).toBe(201);
    expect(m.incidentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          deviceId: "wokwi-gps-001",
          incidentId: "sos-00000065-23000",
          vesselId: "vessel-1",
          tripId: "trip-1",
          state: "open",
          simulated: true,
          lastLatitude: -4.05992,
          cancelledAt: null,
        }),
      }),
    );
    const data = m.incidentCreate.mock.calls[0][0].data;
    expect(data).not.toHaveProperty("acknowledgedAt");
  });

  it("marks an SOS cancelled and keeps it", async () => {
    m.incidentFind.mockResolvedValue({
      id: "incident-1",
      tripId: "trip-1",
      state: "open",
      openedAt: new Date("2026-11-08T09:00:23Z"),
      lastEventAt: new Date("2026-11-08T09:00:23Z"),
      lastLatitude: -4.05992,
      lastLongitude: 39.71006,
      lastFixCapturedAt: new Date("2026-11-08T09:00:22Z"),
      lastPositionAgeMs: 16_011,
      acknowledgedAt: null,
      cancelledAt: null,
    });
    const response = await ingest(envelopes[2]);
    expect(response.status).toBe(201);
    expect(m.incidentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "incident-1" },
        data: expect.objectContaining({
          state: "cancelled",
          cancelledAt: new Date("2026-11-08T09:00:44Z"),
        }),
      }),
    );
  });

  it("stores lastPosition: null as no coordinates", async () => {
    await ingest(envelopes[3]);
    expect(m.eventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          latitude: null,
          longitude: null,
          fixCapturedAt: null,
          positionAgeAtReceiptMs: null,
          currentFix: false,
        }),
      }),
    );
  });
});
