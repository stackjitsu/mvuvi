import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  getReviewerIdentity: vi.fn(),
  fetchCoastalBrief: vi.fn(),
}));

vi.mock("@/server/auth/reviewer-identity", () => ({
  ReviewerAuthorizationError: class ReviewerAuthorizationError extends Error {
    constructor(readonly status: 401 | 403) {
      super("Reviewer access is required.");
    }
  },
  getReviewerIdentity: mocks.getReviewerIdentity,
}));
vi.mock("@/server/application/coastal-brief/open-meteo", () => ({
  fetchCoastalBrief: mocks.fetchCoastalBrief,
}));

import { GET } from "@/app/api/v1/reviewer/coastal-brief/route";

const areas = ["mombasa", "kilifi", "kwale", "lamu"] as const;

function brief(area: (typeof areas)[number]) {
  return {
    area,
    checkedAt: "2026-10-30T12:00:00.000Z",
    models: {
      marine: { status: "available", name: "ECMWF WAM" },
      weather: { status: "available", name: "ECMWF IFS" },
      distributor: { name: "Open-Meteo" },
    },
    hours: [],
  };
}

describe("reviewer coastal map API contract", () => {
  beforeEach(() => {
    mocks.getReviewerIdentity.mockResolvedValue({
      userId: "reviewer-1",
      role: "reviewer",
    });
    mocks.fetchCoastalBrief.mockImplementation(async (area) => brief(area));
  });

  afterEach(() => vi.clearAllMocks());

  it("requires reviewer access before requesting any forecasts", async () => {
    const AuthError = (await import("@/server/auth/reviewer-identity"))
      .ReviewerAuthorizationError;
    mocks.getReviewerIdentity.mockRejectedValue(new AuthError(403));

    const response = await GET(
      new Request("http://localhost/api/v1/reviewer/coastal-brief"),
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.fetchCoastalBrief).not.toHaveBeenCalled();
  });

  it("returns forecasts for only the four fixed areas and keeps the response private", async () => {
    const response = await GET(
      new Request("http://localhost/api/v1/reviewer/coastal-brief"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(body.refreshAfterSeconds).toBe(1_800);
    expect(body.areas.map((entry: { area: string }) => entry.area)).toEqual(
      areas,
    );
    expect(
      mocks.fetchCoastalBrief.mock.calls.map(([area]) => area).sort(),
    ).toEqual([...areas].sort());
    expect(JSON.stringify(body)).not.toMatch(
      /latitude|longitude|reporterId|reportId/i,
    );
  });

  it("keeps one area's provider failure independent of the other areas", async () => {
    mocks.fetchCoastalBrief.mockImplementation(async (area) => {
      if (area === "kilifi") throw new Error("provider detail must not leak");
      return brief(area);
    });

    const response = await GET(
      new Request("http://localhost/api/v1/reviewer/coastal-brief"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(
      body.areas.find((entry: { area: string }) => entry.area === "kilifi"),
    ).toEqual({
      area: "kilifi",
      status: "unavailable",
    });
    expect(JSON.stringify(body)).not.toContain("provider detail");
  });
});
