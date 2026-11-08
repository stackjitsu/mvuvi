import { describe, expect, it } from "vitest";
import {
  validatePointLabel,
  validateVisit,
} from "@/server/application/ops/fixed-point";

const now = new Date("2026-11-08T10:00:00Z");
const valid = {
  visitedAt: "2026-11-07T08:30:00Z",
  areaSqm: 25,
  itemCount: 14,
  method: "Hand count within marked 5 m x 5 m quadrat",
  note: "  dry tide  ",
};

describe("repeat visit validation", () => {
  it("accepts a complete visit and trims the note", () => {
    const result = validateVisit(valid, now);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.itemCount).toBe(14);
      expect(result.value.note).toBe("dry tide");
    }
  });

  it("rejects a visit in the future", () => {
    const result = validateVisit(
      { ...valid, visitedAt: "2026-11-09T08:00:00Z" },
      now,
    );
    expect(result).toMatchObject({ ok: false, code: "VISIT_IN_FUTURE" });
  });

  it("requires a positive area, since counts without area are not comparable", () => {
    expect(validateVisit({ ...valid, areaSqm: 0 }, now)).toMatchObject({
      ok: false,
      code: "INVALID_AREA",
    });
    expect(validateVisit({ ...valid, areaSqm: undefined }, now)).toMatchObject({
      ok: false,
      code: "INVALID_AREA",
    });
  });

  it("rejects fractional or negative item counts", () => {
    expect(validateVisit({ ...valid, itemCount: 2.5 }, now)).toMatchObject({
      ok: false,
      code: "INVALID_COUNT",
    });
    expect(validateVisit({ ...valid, itemCount: -1 }, now)).toMatchObject({
      ok: false,
      code: "INVALID_COUNT",
    });
  });

  it("requires a stated counting method", () => {
    expect(validateVisit({ ...valid, method: " " }, now)).toMatchObject({
      ok: false,
      code: "METHOD_REQUIRED",
    });
  });

  it("rejects a missing or unparseable date", () => {
    expect(
      validateVisit({ ...valid, visitedAt: "not a date" }, now),
    ).toMatchObject({ ok: false, code: "INVALID_VISIT_DATE" });
  });
});

describe("fixed point labels", () => {
  it("accepts a trimmed label of 2 to 80 characters", () => {
    expect(validatePointLabel("  Landing slip  ")).toBe("Landing slip");
  });

  it("rejects labels that are too short, too long or not text", () => {
    expect(validatePointLabel("A")).toBeNull();
    expect(validatePointLabel("x".repeat(81))).toBeNull();
    expect(validatePointLabel(42)).toBeNull();
  });
});

describe("blank values are not counts", () => {
  const now = new Date("2026-11-08T10:00:00Z");
  const base = {
    visitedAt: "2026-11-07T08:30:00Z",
    areaSqm: 25,
    itemCount: 3,
    method: "Hand count in quadrat",
  };

  it("rejects a missing, null or empty item count instead of saving zero", () => {
    for (const itemCount of [null, undefined, "", "  "])
      expect(validateVisit({ ...base, itemCount }, now)).toMatchObject({
        ok: false,
        code: "INVALID_COUNT",
      });
  });

  it("still accepts a real zero count", () => {
    expect(validateVisit({ ...base, itemCount: 0 }, now)).toMatchObject({
      ok: true,
    });
  });

  it("rejects a null or empty area", () => {
    for (const areaSqm of [null, ""])
      expect(validateVisit({ ...base, areaSqm }, now)).toMatchObject({
        ok: false,
        code: "INVALID_AREA",
      });
  });
});
