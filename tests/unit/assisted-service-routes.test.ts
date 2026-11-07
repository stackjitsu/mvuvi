import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  identity: vi.fn(),
  landing: vi.fn(),
  findRequest: vi.fn(),
  createRequest: vi.fn(),
  listRequests: vi.fn(),
  assignment: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    landing: { findFirst: mocks.landing },
    assistanceRequest: {
      findUnique: mocks.findRequest,
      create: mocks.createRequest,
      findMany: mocks.listRequests,
    },
    siteAssignment: { findUnique: mocks.assignment },
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: mocks.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
vi.mock("@/server/application/reports/runtime", () => ({
  reportApi: { list: vi.fn(), correction: vi.fn() },
}));
vi.mock("@/server/application/field-inputs/runtime", () => ({
  fieldInputApi: { listCatches: vi.fn(), listObservations: vi.fn() },
}));

import { POST as reportCreate } from "@/app/api/v1/reports/route";
import { POST as catchCreate } from "@/app/api/v1/catches/route";
import { POST as observationCreate } from "@/app/api/v1/observations/route";
import { POST as correction } from "@/app/api/v1/reports/[reportId]/corrections/route";
import { PUT as profileEdit } from "@/app/api/v1/fisher/profile/route";
import { POST as financeEdit } from "@/app/api/v1/landings/[landingId]/batches/[batchId]/finance/route";
import { GET, POST } from "@/app/api/v1/assistance/route";
import { GET as staffGet } from "@/app/api/v1/ops/sites/[siteId]/assistance/route";

function request(body: unknown, key = "request-key-1") {
  return new Request("http://localhost/api/v1/assistance", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.identity.mockResolvedValue({ userId: "fisher-1" });
  mocks.landing.mockResolvedValue({ id: "landing-1", siteId: "site-1" });
  mocks.findRequest.mockResolvedValue(null);
});

describe("Mvuvi-operated scope", () => {
  it("retires every legacy self-service mutation while leaving history handlers intact", async () => {
    const req = request({ landingId: "landing-1" });
    expect((await reportCreate()).status).toBe(410);
    expect((await catchCreate()).status).toBe(410);
    expect((await observationCreate()).status).toBe(410);
    expect(
      (await correction(req, { params: Promise.resolve({ reportId: "r1" }) }))
        .status,
    ).toBe(410);
    expect((await profileEdit(req)).status).toBe(410);
    expect(
      (
        await financeEdit(req, {
          params: Promise.resolve({ landingId: "l1", batchId: "b1" }),
        })
      ).status,
    ).toBe(410);
  });

  it("rejects details and refuses requests for another fisher's landing", async () => {
    expect(
      (await POST(request({ landingId: "landing-1", amount: 100 }))).status,
    ).toBe(400);
    expect(mocks.landing).not.toHaveBeenCalled();
    mocks.landing.mockResolvedValue(null);
    expect((await POST(request({ landingId: "landing-1" }))).status).toBe(404);
    expect(mocks.landing).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "landing-1", participant: { userId: "fisher-1" } },
      }),
    );
    expect(mocks.createRequest).not.toHaveBeenCalled();
  });

  it("saves only a generic owner-linked request and replays without duplicates", async () => {
    const saved = {
      id: "req-1",
      landingId: "landing-1",
      status: "requested",
      createdAt: new Date(),
    };
    mocks.createRequest.mockResolvedValue(saved);
    expect((await POST(request({ landingId: "landing-1" }))).status).toBe(201);
    expect(mocks.createRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ownerId: "fisher-1",
          siteId: "site-1",
          landingId: "landing-1",
          idempotencyKey: "request-key-1",
        },
      }),
    );
    mocks.findRequest.mockResolvedValue(saved);
    expect((await POST(request({ landingId: "landing-1" }))).status).toBe(200);
    expect(mocks.createRequest).toHaveBeenCalledTimes(1);
    mocks.findRequest.mockResolvedValue({ ...saved, landingId: "other" });
    expect((await POST(request({ landingId: "landing-1" }))).status).toBe(409);
  });

  it("restricts history to the owner and requires explicit coordinator capability for the site queue", async () => {
    mocks.listRequests.mockResolvedValue([]);
    expect(
      (await GET(new Request("http://localhost/api/v1/assistance"))).status,
    ).toBe(200);
    expect(mocks.listRequests).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: "fisher-1" } }),
    );
    const ctx = { params: Promise.resolve({ siteId: "site-1" }) };
    mocks.assignment.mockResolvedValue({ capabilities: ["landing_attendant"] });
    expect((await staffGet(new Request("http://localhost/"), ctx)).status).toBe(
      403,
    );
    mocks.assignment.mockResolvedValue({
      capabilities: ["assistance_coordinator"],
    });
    expect((await staffGet(new Request("http://localhost/"), ctx)).status).toBe(
      200,
    );
    const query = mocks.listRequests.mock.calls.at(-1)?.[0];
    expect(query.where).toEqual({ siteId: "site-1" });
    expect(JSON.stringify(query.select)).not.toContain("saleAmount");
    expect(JSON.stringify(query.select)).not.toContain("costs");
  });
});
