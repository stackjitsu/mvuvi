import { describe, expect, it } from "vitest";
import { parseIssueGridMonthRange } from "../../src/server/application/reviewer-issues/issue-grid";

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
