import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getReviewerCoastalMap,
  ReviewerCoastalMapApiError,
} from "@/features/reviews/reviewer-coastal-map-api";

const mapResponse = {
  checkedAt: "2026-10-30T12:00:00.000Z",
  refreshAfterSeconds: 1_800,
  areas: ["mombasa", "kilifi", "kwale", "lamu"].map((area) => ({
    area,
    status: "available",
    brief: { area, hours: [] },
  })),
};

afterEach(() => vi.unstubAllGlobals());

describe("reviewer coastal map API client", () => {
  it("uses the same-origin reviewer endpoint and accepts the four coarse areas", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(mapResponse, {
        headers: { "Cache-Control": "private, no-store" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getReviewerCoastalMap()).resolves.toEqual(mapResponse);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/reviewer/coastal-brief",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("surfaces a safe HTTP failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json(
            { error: { message: "Reviewer access is required." } },
            { status: 403 },
          ),
        ),
    );

    await expect(getReviewerCoastalMap()).rejects.toMatchObject({
      name: "ReviewerCoastalMapApiError",
      status: 403,
      message: "Reviewer access is required.",
    });
  });

  it("rejects duplicate or incomplete areas rather than drawing invalid data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          ...mapResponse,
          areas: [mapResponse.areas[0], ...mapResponse.areas.slice(0, 3)],
        }),
      ),
    );

    await expect(getReviewerCoastalMap()).rejects.toBeInstanceOf(
      ReviewerCoastalMapApiError,
    );
  });
});
