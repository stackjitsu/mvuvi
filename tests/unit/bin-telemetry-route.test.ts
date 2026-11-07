import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    wasteBinTelemetry: {
      findMany: m.findMany,
      findUnique: m.findUnique,
      create: m.create,
    },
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

import { GET, POST } from "@/app/api/v1/ops/sites/[siteId]/bin-telemetry/route";
import { parseWokwiBinTelemetry } from "@/server/application/ops/bin-telemetry";

const context = { params: Promise.resolve({ siteId: "assigned-site" }) };
const example = {
  schemaVersion: "bin-telemetry-draft-v1",
  simulated: true,
  provenance: "wokwi_simulated",
  transport: "wokwi_serial",
  deviceId: "wokwi-bin-001",
  siteRef: "demo-site-001",
  assetRef: "demo-bin-001",
  eventId: "bin-1a2b3c4d-1",
  sequence: 1,
  capturedAt: null,
  uptimeMs: 12000,
  measurement: {
    sensorType: "generic_ultrasonic_distance_proxy",
    distanceCm: 42,
    fillPercent: 60,
    validSamples: 5,
    requestedSamples: 5,
    quality: "valid",
  },
  calibration: { emptyDistanceCm: 90, fullDistanceCm: 10 },
};
const makeRequest = (body: unknown) =>
  new Request("http://localhost/api/v1/ops/sites/assigned-site/bin-telemetry", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "operator-1" });
  m.assignment.mockResolvedValue({ capabilities: ["environment_operator"] });
  m.findMany.mockResolvedValue([]);
  m.findUnique.mockResolvedValue(null);
  m.create.mockResolvedValue({
    id: "reading-1",
    source: "wokwi_simulated",
    deviceId: "wokwi-bin-001",
    assetRef: "demo-bin-001",
    eventId: "bin-1a2b3c4d-1",
    sequence: 1,
    sensorType: "generic_ultrasonic_distance_proxy",
    distanceCm: 42,
    fillPercent: 60,
    quality: "valid",
    calibration: example.calibration,
    payloadSha256: "hash",
    capturedAt: null,
    receivedAt: new Date("2026-11-07T15:00:00Z"),
  });
});

afterEach(() => vi.unstubAllEnvs());

describe("local Wokwi bin telemetry", () => {
  it("accepts valid synthetic readings and preserves server-assigned site/source", async () => {
    const response = await POST(makeRequest(example), context);
    expect(response.status).toBe(201);
    expect(m.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          siteId: "assigned-site",
          recordedById: "operator-1",
          source: "wokwi_simulated",
          deviceId: "wokwi-bin-001",
          assetRef: "demo-bin-001",
          distanceCm: 42,
          fillPercent: 60,
          capturedAt: null,
        }),
      }),
    );
  });

  it("does not accept physical-looking, malformed, or impossible fill claims", async () => {
    expect(parseWokwiBinTelemetry({ ...example, simulated: false })).toBeNull();
    expect(
      parseWokwiBinTelemetry({
        ...example,
        measurement: { ...example.measurement, fillPercent: 4 },
      }),
    ).toBeNull();
    const response = await POST(
      makeRequest({ ...example, provenance: "physical_device" }),
      context,
    );
    expect(response.status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
  });

  it("canonicalizes property order so a pasted replay remains idempotent", () => {
    const reordered = Object.fromEntries(Object.entries(example).reverse());
    expect(parseWokwiBinTelemetry(reordered)).toEqual(
      parseWokwiBinTelemetry(example),
    );
  });

  it("preserves a missing reading as unknown instead of zero fill", () => {
    const noEcho = {
      ...example,
      eventId: "bin-1a2b3c4d-2",
      sequence: 2,
      measurement: {
        ...example.measurement,
        distanceCm: null,
        fillPercent: null,
        validSamples: 1,
        quality: "insufficient_valid_samples",
      },
    };
    expect(parseWokwiBinTelemetry(noEcho)?.measurement.fillPercent).toBeNull();
  });

  it("replays identical event ids without making a second row and conflicts on changed payload", async () => {
    const payloadSha256 = createHash("sha256")
      .update(JSON.stringify(example))
      .digest("hex");
    m.findUnique.mockResolvedValue({ id: "reading-1", payloadSha256 });
    const first = await POST(makeRequest(example), context);
    expect(first.status).toBe(200);
    expect(m.create).not.toHaveBeenCalled();

    m.findUnique.mockResolvedValue({
      id: "reading-1",
      payloadSha256: "different",
    });
    const changed = {
      ...example,
      measurement: {
        ...example.measurement,
        distanceCm: 40,
        fillPercent: 62.5,
      },
    };
    expect((await POST(makeRequest(changed), context)).status).toBe(409);
  });

  it("requires an environmental operator to import and keeps reviewer access read-only", async () => {
    m.assignment.mockResolvedValue({ capabilities: ["environment_reviewer"] });
    expect((await POST(makeRequest(example), context)).status).toBe(403);
    expect(m.create).not.toHaveBeenCalled();

    m.findMany.mockResolvedValue([{ id: "reading-1" }]);
    const response = await GET(
      new Request(
        "http://localhost/api/v1/ops/sites/assigned-site/bin-telemetry",
      ),
      context,
    );
    expect(response.status).toBe(200);
    expect(m.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { siteId: "assigned-site" } }),
    );
  });

  it("blocks simulator imports in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await POST(makeRequest(example), context);
    expect(response.status).toBe(403);
    expect(m.create).not.toHaveBeenCalled();
  });
});
