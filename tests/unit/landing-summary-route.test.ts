import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  find: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    landing: { findMany: m.find },
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
import { GET } from "@/app/api/v1/ops/sites/[siteId]/landing-summary/route";
const context = { params: Promise.resolve({ siteId: "site-1" }) };
const request = (query: string) => new Request(`http://localhost/?${query}`);
beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "attendant" });
  m.assignment.mockResolvedValue({
    capabilities: ["landing_attendant"],
    site: { name: "Station" },
  });
  m.find.mockResolvedValue([
    {
      id: "l1",
      status: "verified",
      batches: [
        {
          speciesName: "=cmd",
          grossKg: null,
          tareKg: 1,
          netKg: 2,
          measurementSource: "manual",
        },
      ],
    },
    {
      id: "l2",
      status: "pending",
      batches: [
        {
          speciesName: "Fish",
          grossKg: 5,
          tareKg: null,
          netKg: 5,
          measurementSource: "simulated",
        },
      ],
    },
  ]);
});
describe("scoped nonfinancial landing export", () => {
  it("requires assigned station capability and validates the bounded calendar range", async () => {
    m.assignment.mockResolvedValue({
      capabilities: ["assistance_coordinator"],
      site: { name: "Station" },
    });
    expect(
      (await GET(request("from=2026-01-01&to=2026-01-02"), context)).status,
    ).toBe(403);
    m.assignment.mockResolvedValue({
      capabilities: ["landing_checker"],
      site: { name: "Station" },
    });
    expect(
      (await GET(request("from=2026-02-30&to=2026-03-01"), context)).status,
    ).toBe(400);
    expect(
      (await GET(request("from=2024-01-01&to=2026-01-01"), context)).status,
    ).toBe(400);
    expect(m.find).not.toHaveBeenCalled();
  });
  it("separates statuses and sources, counts missing values and does not select finance", async () => {
    const response = await GET(
      request("from=2026-01-01&to=2026-01-31"),
      context,
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.landingsByStatus).toEqual({ verified: 1, pending: 1 });
    expect(body.groups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          status: "verified",
          source: "manual",
          sourceDescription: expect.stringContaining("Mvuvi did not receive"),
          missingGross: 1,
        }),
        expect.objectContaining({
          status: "pending",
          source: "simulated",
          sourceDescription: expect.stringContaining(
            "not a physical measurement",
          ),
          missingTare: 1,
        }),
      ]),
    );
    expect(JSON.stringify(m.find.mock.calls[0]?.[0].select)).not.toMatch(
      /saleAmount|pricePerKg|costs/,
    );
    expect(m.find.mock.calls[0]?.[0].where.occurredAt.gte.toISOString()).toBe(
      "2025-12-31T21:00:00.000Z",
    );
  });
  it("escapes formula-like CSV fields and discloses the nonfinancial boundary", async () => {
    const response = await GET(
      request("from=2026-01-01&to=2026-01-31&format=csv"),
      context,
    );
    const text = await response.text();
    expect(text).toContain("'=cmd");
    expect(text).toContain("Prototype nonfinancial");
    expect(text).toContain("pending");
    expect(text).toContain("measurement_source_description");
    expect(text).toContain("not a physical measurement or device reading");
    expect(response.headers.get("content-type")).toContain("text/csv");
  });
  it("applies the landing-list status and species filters to the export", async () => {
    const response = await GET(
      request(
        "from=2026-01-01&to=2026-01-31&status=verified&species=%20cmd%20",
      ),
      context,
    );
    expect(response.status).toBe(200);
    expect((await response.json()).filters).toEqual({
      status: "verified",
      species: "cmd",
    });
    const args = m.find.mock.calls[0]?.[0];
    expect(args.where.status).toBe("verified");
    expect(args.where.batches).toEqual({
      some: {
        isCurrent: true,
        speciesName: { contains: "cmd", mode: "insensitive" },
      },
    });
    // Only matching batches are summed.
    expect(args.select.batches.where).toEqual({
      isCurrent: true,
      speciesName: { contains: "cmd", mode: "insensitive" },
    });
  });
  it("rejects unknown statuses and empty species with the error shape", async () => {
    for (const query of ["status=archived", "species=%20"]) {
      const response = await GET(
        request(`from=2026-01-01&to=2026-01-31&${query}`),
        context,
      );
      expect(response.status).toBe(400);
      expect((await response.json()).error).toEqual({
        code: expect.stringMatching(/^INVALID_(STATUS|SPECIES)$/),
        message: expect.any(String),
      });
    }
    expect(m.find).not.toHaveBeenCalled();
  });
});
