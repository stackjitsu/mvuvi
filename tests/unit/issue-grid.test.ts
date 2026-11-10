import { afterEach, describe, expect, it, vi } from "vitest";
import {
  parseIssueGridMonthRange,
  PrismaIssueGridRepository,
} from "../../src/server/application/reviewer-issues/issue-grid";
import { createReviewerIssueApi } from "../../src/server/application/reviewer-issues/http";
import { toReviewerIdentity } from "../../src/server/auth/reviewer-identity";

afterEach(() => vi.restoreAllMocks());

describe("private reviewer issue-grid HTTP boundary", () => {
  it.each([401, 403])(
    "authorizes before querying or validating dates (%s)",
    async (status) => {
      const aggregate = vi.spyOn(
        PrismaIssueGridRepository.prototype,
        "aggregate",
      );
      const api = createReviewerIssueApi(async () =>
        toReviewerIdentity(
          status === 401
            ? null
            : {
                id: "reporter",
                role: "reporter",
              },
        ),
      );
      const response = await api.issueGrid(
        new Request(
          "https://example.test/api/v1/reviewer/issues/grid?fromMonth=bad",
        ),
      );
      expect(response.status).toBe(status);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      expect(aggregate).not.toHaveBeenCalled();
    },
  );

  it("returns no-store aggregate-only data for the authorized resolver", async () => {
    vi.spyOn(
      PrismaIssueGridRepository.prototype,
      "aggregate",
    ).mockResolvedValue([]);
    const api = createReviewerIssueApi(async () => ({
      userId: "reviewer",
      email: "reviewer@example.org",
      role: "reviewer",
    }));
    const response = await api.issueGrid(
      new Request(
        "https://example.test/api/v1/reviewer/issues/grid?fromMonth=2026-10&toMonth=2026-10",
      ),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      cells: [],
      minimumDistinctReporters: 5,
      gridSizeMeters: 1000,
      timeZone: "Africa/Nairobi",
    });
  });
});

describe("reviewer issue-grid date selection", () => {
  it("uses inclusive calendar months in the Nairobi time zone", () => {
    const range = parseIssueGridMonthRange("2026-10", "2026-10");

    expect(range.fromMonth).toBe("2026-10");
    expect(range.toMonth).toBe("2026-10");
    expect(range.from.toISOString()).toBe("2026-09-30T21:00:00.000Z");
    expect(range.until.toISOString()).toBe("2026-10-31T21:00:00.000Z");
  });

  it("rejects malformed, reversed, and overly broad month ranges", () => {
    expect(() => parseIssueGridMonthRange("2026-13", "2026-13")).toThrow();
    expect(() => parseIssueGridMonthRange("2026-11", "2026-10")).toThrow();
    expect(() => parseIssueGridMonthRange("2025-01", "2026-01")).toThrow();
  });
});
