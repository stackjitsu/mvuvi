import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  headers: vi.fn(async () => new Headers()),
  getReporterIdentity: vi.fn(),
  fetchCoastalBrief: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/server/auth/reporter-identity", () => ({
  ReporterAuthorizationError: class ReporterAuthorizationError extends Error {
    constructor(
      readonly status: 401 | 403,
      message: string,
    ) {
      super(message);
    }
  },
  getReporterIdentity: mocks.getReporterIdentity,
}));
vi.mock("@/server/application/coastal-brief/open-meteo", () => ({
  CoastalBriefUnavailableError: class CoastalBriefUnavailableError extends Error {},
  fetchCoastalBrief: mocks.fetchCoastalBrief,
  isCoastalAreaId: (value: string) =>
    ["mombasa", "kilifi", "kwale", "lamu"].includes(value),
}));

import { GET } from "@/app/api/v1/coastal-brief/route";

const responseBody = {
  area: "mombasa",
  checkedAt: "2026-10-29T12:30:00.000Z",
  models: {
    marine: { status: "available", name: "ECMWF WAM" },
    weather: { status: "available", name: "ECMWF IFS" },
    distributor: { name: "Open-Meteo" },
  },
  hours: [],
};

function request(area?: string) {
  const url = new URL("http://localhost/api/v1/coastal-brief");
  if (area) url.searchParams.set("area", area);
  return new Request(url);
}

describe("coastal brief HTTP contract", () => {
  beforeEach(() => {
    mocks.getReporterIdentity.mockResolvedValue({
      userId: "reporter-1",
      email: "reporter@example.test",
      role: "reporter",
    });
    mocks.fetchCoastalBrief.mockResolvedValue(responseBody);
  });

  afterEach(() => vi.clearAllMocks());

  it("requires reporter access before querying upstream forecast data", async () => {
    const AuthError = (await import("@/server/auth/reporter-identity"))
      .ReporterAuthorizationError;
    mocks.getReporterIdentity.mockRejectedValue(
      new AuthError(401, "Authentication is required."),
    );

    const response = await GET(request("mombasa"));
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.fetchCoastalBrief).not.toHaveBeenCalled();
  });

  it("returns a safe unavailable state when both providers fail", async () => {
    const { CoastalBriefUnavailableError } =
      await import("@/server/application/coastal-brief/open-meteo");
    mocks.fetchCoastalBrief.mockRejectedValue(
      new CoastalBriefUnavailableError(),
    );

    const response = await GET(request("mombasa"));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      error: { code: "COASTAL_BRIEF_UNAVAILABLE" },
    });
  });

  it("accepts only a coarse area identifier and keeps its response private", async () => {
    const invalid = await GET(request("-4.02,39.8"));
    expect(invalid.status).toBe(422);
    expect(mocks.fetchCoastalBrief).not.toHaveBeenCalled();

    const response = await GET(request("mombasa"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual(responseBody);
    expect(mocks.fetchCoastalBrief).toHaveBeenCalledWith("mombasa");
  });
});
