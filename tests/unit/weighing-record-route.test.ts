import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ identity: vi.fn(), find: vi.fn() }));
vi.mock("@/db/client", () => ({ prisma: { landing: { findFirst: m.find } } }));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
import { GET } from "@/app/api/v1/landings/[landingId]/slip/route";
const context = { params: Promise.resolve({ landingId: "landing-1" }) };
beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "actor-1" });
});
describe("nonfinancial weighing record", () => {
  it("uses ownership or assigned BMU capability and does not select finance", async () => {
    m.find.mockResolvedValue(null);
    expect((await GET(new Request("http://localhost/"), context)).status).toBe(
      404,
    );
    const query = m.find.mock.calls[0]?.[0];
    expect(query.where.OR).toEqual([
      { participant: { userId: "actor-1" } },
      {
        site: {
          assignments: {
            some: {
              userId: "actor-1",
              capabilities: {
                hasSome: ["landing_attendant", "landing_checker"],
              },
            },
          },
        },
      },
    ]);
    expect(JSON.stringify(query.select)).not.toMatch(
      /saleAmount|pricePerKg|costs/,
    );
  });
  it("labels simulator values synthetic and retains their event provenance", async () => {
    m.find.mockResolvedValue({
      id: "landing-1",
      recordNumber: 15,
      createdAt: new Date("2026-11-08T08:00:00Z"),
      occurredAt: new Date(),
      recordedAt: new Date(),
      reportedLate: false,
      status: "pending",
      revision: 0,
      vesselType: null,
      vesselLengthM: null,
      registrationRef: null,
      crewSize: null,
      gearType: null,
      gearCount: null,
      durationHours: null,
      site: { name: "Demo" },
      participant: { displayName: "Fisher", externalReference: null },
      recorder: { name: "Attendant" },
      verifier: null,
      batches: [
        {
          speciesName: "Fish",
          grossKg: 26,
          tareKg: 2,
          netKg: 24,
          measurementSource: "simulated",
          eventId: "simulated-event-1",
          eventPayloadHash: "abc123",
          recordedBy: { name: "Attendant" },
        },
      ],
      reviewEvents: [],
    });
    const response = await GET(new Request("http://localhost/"), context);
    const body = await response.json();
    expect(body.record.recordNumber).toBe("LDG-2026-00015");
    expect(response.headers.get("Content-Disposition")).toContain(
      "mvuvi-weighing-LDG-2026-00015.json",
    );
    expect(body.record.batches[0].measurementProvenance).toEqual({
      source: "simulated",
      description:
        "Synthetic local simulator value; not a physical measurement or device reading.",
      eventId: "simulated-event-1",
      payloadSha256: "abc123",
    });
  });
  it("whitelists correction snapshot fields, not private finance", async () => {
    m.find.mockResolvedValue({
      id: "landing-1",
      recordNumber: 15,
      createdAt: new Date("2026-11-08T08:00:00Z"),
      occurredAt: new Date(),
      recordedAt: new Date(),
      reportedLate: false,
      status: "verified",
      revision: 1,
      vesselType: null,
      vesselLengthM: null,
      registrationRef: null,
      crewSize: null,
      gearType: null,
      gearCount: null,
      durationHours: null,
      site: { name: "Demo" },
      participant: { displayName: "Fisher", externalReference: null },
      recorder: { name: "Attendant" },
      verifier: { name: "Checker" },
      batches: [
        {
          speciesName: "Fish",
          grossKg: 3,
          tareKg: 1,
          netKg: 2,
          measurementSource: "manual",
          eventId: null,
          eventPayloadHash: null,
          recordedBy: { name: "Attendant" },
        },
      ],
      reviewEvents: [
        {
          action: "verified",
          reason: null,
          createdAt: new Date(),
          revision: 1,
          actor: { name: "Checker" },
          beforeSnapshot: {
            batches: [
              {
                speciesName: "Fish",
                netKg: 2,
                saleAmountCents: 999,
                costs: [1],
              },
            ],
          },
          afterSnapshot: null,
        },
      ],
    });
    const response = await GET(new Request("http://localhost/"), context);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("attachment");
    const body = await response.json();
    expect(body.disclaimer).toContain("nonfinancial");
    expect(JSON.stringify(body)).not.toMatch(/saleAmount|costs|999/);
    expect(body.record.history[0].before[0].speciesName).toBe("Fish");
    expect(body.record.batches[0].speciesProvenance.source).toBe(
      "station_staff_entered",
    );
    expect(body.record.batches[0].measurementProvenance.description).toContain(
      "did not receive a connected scale reading",
    );
    expect(body.record.batches[0].measurementProvenance.eventId).toBeNull();
  });
});
