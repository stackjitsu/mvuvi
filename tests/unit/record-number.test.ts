import { describe, expect, it } from "vitest";
import {
  formatRecordNumber,
  isInternalId,
  matchesRecordNumber,
  parseRecordNumber,
} from "@/lib/record-number";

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

describe("parsing typed record numbers", () => {
  it("accepts the official form, lowercase, unpadded and bare numbers", () => {
    expect(parseRecordNumber("LDG-2026-00007")).toEqual({
      kind: "landing",
      year: 2026,
      recordNumber: 7,
    });
    expect(parseRecordNumber("ldg-2026-7")).toEqual({
      kind: "landing",
      year: 2026,
      recordNumber: 7,
    });
    expect(parseRecordNumber("  7 ")).toEqual({
      kind: null,
      year: null,
      recordNumber: 7,
    });
    expect(parseRecordNumber("#00007")).toEqual({
      kind: null,
      year: null,
      recordNumber: 7,
    });
    expect(parseRecordNumber("LDG 7")).toEqual({
      kind: "landing",
      year: null,
      recordNumber: 7,
    });
    expect(parseRecordNumber("2026-7")).toEqual({
      kind: null,
      year: 2026,
      recordNumber: 7,
    });
    expect(parseRecordNumber("env-2026-00004")?.kind).toBe("observation");
    expect(parseRecordNumber("REF-2026-00002")?.kind).toBe("referral");
  });

  it("rejects text, zero, overflow and malformed years", () => {
    for (const input of [
      "",
      "   ",
      "LDG",
      "LDG-2026-",
      "abc",
      "0",
      "LDG-2026-0",
      "2147483648",
      "LDG-26-7",
      "XYZ-2026-7",
      "7 OR 1=1",
      "1".repeat(41),
      "-7",
      "7.5",
    ])
      expect(parseRecordNumber(input), input).toBeNull();
    expect(parseRecordNumber("2147483647")?.recordNumber).toBe(2147483647);
  });

  it("round-trips every formatted number", () => {
    for (const n of [1, 7, 99999, 100000, 2147483647]) {
      const formatted = formatRecordNumber(
        "landing",
        n,
        "2026-06-01T00:00:00Z",
      );
      expect(parseRecordNumber(formatted)).toEqual({
        kind: "landing",
        year: 2026,
        recordNumber: n,
      });
    }
  });

  it("matches kind and the EAT creation year only when typed", () => {
    const createdAt = "2026-12-31T22:30:00Z"; // 2027 in EAT
    const parse = (value: string) => parseRecordNumber(value)!;
    expect(matchesRecordNumber(parse("1"), "landing", 1, createdAt)).toBe(true);
    expect(matchesRecordNumber(parse("1"), "landing", 2, createdAt)).toBe(
      false,
    );
    expect(
      matchesRecordNumber(parse("LDG-2027-1"), "landing", 1, createdAt),
    ).toBe(true);
    expect(
      matchesRecordNumber(parse("LDG-2026-1"), "landing", 1, createdAt),
    ).toBe(false);
    expect(
      matchesRecordNumber(parse("ENV-2027-1"), "landing", 1, createdAt),
    ).toBe(false);
  });
});
