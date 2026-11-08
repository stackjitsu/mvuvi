import { describe, expect, it } from "vitest";
import { formatRecordNumber, isInternalId } from "@/lib/record-number";

describe("official record numbers", () => {
  it("formats each kind with its prefix, EAT creation year and padded number", () => {
    expect(formatRecordNumber("landing", 15, "2026-11-08T08:00:00Z")).toBe(
      "LDG-2026-00015",
    );
    expect(formatRecordNumber("observation", 4, "2026-03-01T00:00:00Z")).toBe(
      "ENV-2026-00004",
    );
    expect(formatRecordNumber("referral", 123456, "2026-01-01T00:00:00Z")).toBe(
      "REF-2026-123456",
    );
  });

  it("uses the East Africa year at the new-year boundary", () => {
    // 22:30 UTC on 31 Dec is 01:30 EAT on 1 Jan.
    expect(formatRecordNumber("landing", 1, "2026-12-31T22:30:00Z")).toBe(
      "LDG-2027-00001",
    );
  });

  it("recognises internal ids so they are never shown as references", () => {
    expect(isInternalId("4a243a9b-3f93-40fd-8686-d5ed77ee2914")).toBe(true);
    expect(isInternalId("PRIORITY-SYNTHETIC-45F92ED8")).toBe(false);
    expect(isInternalId("Nyali beach survey 3")).toBe(false);
  });
});
