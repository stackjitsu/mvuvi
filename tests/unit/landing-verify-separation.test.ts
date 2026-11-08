import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  landingFind: vi.fn(),
  landingUpdateMany: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    landing: { findFirst: m.landingFind, updateMany: m.landingUpdateMany },
    $transaction: m.transaction,
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
import { POST } from "@/app/api/v1/ops/sites/[siteId]/landings/[landingId]/verify/route";

const context = {
  params: Promise.resolve({ siteId: "site-1", landingId: "landing-1" }),
};
const request = () =>
  new Request("http://localhost/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ revision: 0, decision: "verify" }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "same-person" });
  m.assignment.mockResolvedValue({ capabilities: ["landing_checker"] });
});

describe("two-actor separation for landing checks", () => {
  it("blocks a recorder from verifying their own landing", async () => {
    m.landingFind.mockResolvedValue({
      id: "landing-1",
      recorderId: "same-person",
      revision: 0,
      status: "pending",
      participant: { id: "p1" },
      batches: [],
      reviewEvents: [],
    });

    const response = await POST(request(), context);
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error.code).toBe("SEPARATION_REQUIRED");
    expect(m.landingUpdateMany).not.toHaveBeenCalled();
    expect(m.transaction).not.toHaveBeenCalled();
  });
});
