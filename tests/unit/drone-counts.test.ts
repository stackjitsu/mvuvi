import { describe, expect, it } from "vitest";
import {
  countsAgree,
  emptyCounts,
  evaluateTile,
  flightStatusFromTiles,
  inferRound,
  parseCountInput,
  withinTolerance,
  type StoredCount,
} from "@/server/application/drone/counts";

const tile = { x: 100, y: 200, widthPx: 50, heightPx: 40 };
const row = (
  round: number,
  countedById: string,
  minute: number,
  categories: object = { plastic_bottle: 5 },
  extra: Partial<StoredCount> = {},
): StoredCount => ({
  round,
  countedById,
  categories: { ...emptyCounts(), ...categories },
  points: [],
  noWaste: false,
  unusable: false,
  createdAt: new Date(Date.UTC(2026, 10, 1, 8, minute)),
  ...extra,
});

describe("tile count input", () => {
  it("accepts counts with matching points inside the tile", () => {
    const result = parseCountInput(
      {
        categories: { plastic_bottle: 2, foam: 1 },
        points: [
          { x: 100, y: 200, category: "plastic_bottle" },
          { x: 149.9, y: 239.9, category: "plastic_bottle" },
          { x: 120, y: 210, category: "foam" },
        ],
      },
      tile,
    );
    expect(result.ok).toBe(true);
  });

  it("rejects points outside the tile and points that do not match counts", () => {
    expect(
      parseCountInput(
        {
          categories: { plastic_bottle: 1 },
          points: [{ x: 150, y: 210, category: "plastic_bottle" }],
        },
        tile,
      ),
    ).toEqual({ ok: false, error: "POINT_OUTSIDE_TILE" });
    expect(
      parseCountInput(
        {
          categories: { plastic_bottle: 2 },
          points: [{ x: 110, y: 210, category: "plastic_bottle" }],
        },
        tile,
      ),
    ).toEqual({ ok: false, error: "POINTS_DO_NOT_MATCH_COUNTS" });
  });

  it("requires an explicit 'no waste' for an empty tile and a reason for 'unusable'", () => {
    expect(parseCountInput({ categories: {} }, tile)).toEqual({
      ok: false,
      error: "COUNT_EMPTY",
    });
    expect(parseCountInput({ noWaste: true }, tile).ok).toBe(true);
    expect(
      parseCountInput({ noWaste: true, categories: { foam: 1 } }, tile),
    ).toEqual({ ok: false, error: "INVALID_COUNT" });
    expect(parseCountInput({ unusable: true }, tile)).toEqual({
      ok: false,
      error: "UNUSABLE_REASON_REQUIRED",
    });
    expect(
      parseCountInput({ unusable: true, unusableReason: "Glare" }, tile),
    ).toMatchObject({ ok: true, value: { unusableReason: "Glare" } });
    expect(
      parseCountInput(
        { unusable: true, noWaste: true, unusableReason: "x" },
        tile,
      ),
    ).toEqual({ ok: false, error: "INVALID_COUNT" });
  });

  it("rejects unknown categories, negatives and fractions", () => {
    for (const categories of [
      { plastic_cup: 1 },
      { foam: -1 },
      { foam: 1.5 },
      { foam: "2" },
    ])
      expect(parseCountInput({ categories }, tile)).toEqual({
        ok: false,
        error: "INVALID_COUNT",
      });
  });
});

describe("two-person check", () => {
  it("infers round 1 first, a correction for the first counter, and round 2 for anyone else", () => {
    expect(inferRound([], "alice")).toBe(1);
    const first = [row(1, "alice", 0)];
    expect(inferRound(first, "alice")).toBe(1);
    expect(inferRound(first, "bob")).toBe(2);
    // The first counter can never record the check, even after a check exists.
    expect(inferRound([...first, row(2, "bob", 1)], "alice")).toBe(1);
    expect(inferRound([...first, row(2, "bob", 1)], "carol")).toBe(2);
  });

  it("agrees within 20% of the first count or within 2 items", () => {
    expect(withinTolerance(10, 12)).toBe(true); // 2 items
    expect(withinTolerance(10, 13)).toBe(false);
    expect(withinTolerance(20, 24)).toBe(true); // 20%
    expect(withinTolerance(20, 25)).toBe(false);
    expect(withinTolerance(0, 2)).toBe(true);
    expect(withinTolerance(0, 3)).toBe(false);
    expect(withinTolerance(100, 80)).toBe(true);
    expect(withinTolerance(100, 79)).toBe(false);
  });

  it("checks the total and every category", () => {
    const a = { ...emptyCounts(), plastic_bottle: 10, foam: 0 };
    const b = { ...emptyCounts(), plastic_bottle: 6, foam: 4 };
    // Totals agree (10 vs 10) but bottles 10 vs 6 do not.
    expect(countsAgree(a, b)).toBe(false);
    expect(countsAgree(a, { ...a, plastic_bottle: 12 })).toBe(true);
  });

  it("evaluates tile states from the latest row of each round", () => {
    expect(evaluateTile([]).state).toBe("uncounted");
    expect(evaluateTile([row(1, "alice", 0)]).state).toBe("needs_check");
    expect(
      evaluateTile([
        row(1, "alice", 0),
        row(2, "bob", 1, { plastic_bottle: 9 }),
      ]).state,
    ).toBe("disagree");
    // A correction by the first counter resolves the disagreement.
    const resolved = evaluateTile([
      row(1, "alice", 0),
      row(2, "bob", 1, { plastic_bottle: 9 }),
      row(1, "alice", 2, { plastic_bottle: 8 }),
    ]);
    expect(resolved.state).toBe("agreed");
    expect(resolved.counts?.plastic_bottle).toBe(9); // the check's values
    const unusable = { unusable: true, unusableReason: "Glare" };
    expect(
      evaluateTile([
        row(1, "alice", 0, {}, unusable),
        row(2, "bob", 1, {}, unusable),
      ]).state,
    ).toBe("agreed_unusable");
    expect(
      evaluateTile([row(1, "alice", 0, {}, unusable), row(2, "bob", 1)]).state,
    ).toBe("disagree");
    expect(
      evaluateTile([
        row(1, "alice", 0, {}, { noWaste: true }),
        row(2, "bob", 1, {}, { noWaste: true }),
      ]).state,
    ).toBe("agreed");
  });

  it("marks a flight counted only when every tile is resolved", () => {
    expect(flightStatusFromTiles([])).toBe("ready_for_counting");
    expect(flightStatusFromTiles(["uncounted", "uncounted"])).toBe(
      "ready_for_counting",
    );
    expect(flightStatusFromTiles(["agreed", "needs_check"])).toBe("counting");
    expect(flightStatusFromTiles(["agreed", "disagree"])).toBe("counting");
    expect(flightStatusFromTiles(["agreed", "agreed_unusable"])).toBe(
      "counted",
    );
  });
});
