// Tile counting rules (drone-waste-surveys-v1, TileCount and hotspot
// derivation). Round 1 is the first count; round 2 is the check by a
// different person, like the landing recorder/checker rule. Corrections
// append rows; the latest row of each round is the one that counts.

export const WASTE_CATEGORIES = [
  "plastic_bottle",
  "plastic_bag",
  "fishing_gear",
  "foam",
  "other",
] as const;
export type WasteCategory = (typeof WASTE_CATEGORIES)[number];
export type CategoryCounts = Record<WasteCategory, number>;
export type CountPoint = { x: number; y: number; category: WasteCategory };

export const MAX_ITEMS_PER_CATEGORY = 5000;
export const MAX_POINTS = 2000;
/** Agreement: within +-20% of the first count, or within 2 items. */
export const AGREEMENT_RELATIVE = 0.2;
export const AGREEMENT_ABSOLUTE = 2;

export function isWasteCategory(value: unknown): value is WasteCategory {
  return (WASTE_CATEGORIES as readonly unknown[]).includes(value);
}

export function emptyCounts(): CategoryCounts {
  return {
    plastic_bottle: 0,
    plastic_bag: 0,
    fishing_gear: 0,
    foam: 0,
    other: 0,
  };
}

export function totalItems(counts: CategoryCounts): number {
  return WASTE_CATEGORIES.reduce((sum, key) => sum + counts[key], 0);
}

export type CountInput = {
  categories: CategoryCounts;
  points: CountPoint[];
  noWaste: boolean;
  unusable: boolean;
  unusableReason: string | null;
};

export type CountParseError =
  | "INVALID_COUNT"
  | "POINT_OUTSIDE_TILE"
  | "POINTS_DO_NOT_MATCH_COUNTS"
  | "COUNT_EMPTY"
  | "UNUSABLE_REASON_REQUIRED";

/**
 * Validates a submitted count against its tile rectangle (image pixels).
 * Points are optional; when given, they must match the category counts.
 */
export function parseCountInput(
  body: unknown,
  tile: { x: number; y: number; widthPx: number; heightPx: number },
): { ok: true; value: CountInput } | { ok: false; error: CountParseError } {
  if (!isRecord(body)) return { ok: false, error: "INVALID_COUNT" };
  const noWaste = body.noWaste === true;
  const unusable = body.unusable === true;
  if (
    (body.noWaste !== undefined && typeof body.noWaste !== "boolean") ||
    (body.unusable !== undefined && typeof body.unusable !== "boolean") ||
    (noWaste && unusable)
  )
    return { ok: false, error: "INVALID_COUNT" };

  const categories = emptyCounts();
  if (body.categories !== undefined) {
    if (!isRecord(body.categories))
      return { ok: false, error: "INVALID_COUNT" };
    for (const [key, value] of Object.entries(body.categories)) {
      if (
        !isWasteCategory(key) ||
        typeof value !== "number" ||
        !Number.isInteger(value) ||
        value < 0 ||
        value > MAX_ITEMS_PER_CATEGORY
      )
        return { ok: false, error: "INVALID_COUNT" };
      categories[key] = value;
    }
  }

  const points: CountPoint[] = [];
  if (body.points !== undefined) {
    if (!Array.isArray(body.points) || body.points.length > MAX_POINTS)
      return { ok: false, error: "INVALID_COUNT" };
    for (const point of body.points) {
      if (
        !isRecord(point) ||
        typeof point.x !== "number" ||
        typeof point.y !== "number" ||
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        !isWasteCategory(point.category)
      )
        return { ok: false, error: "INVALID_COUNT" };
      if (
        point.x < tile.x ||
        point.y < tile.y ||
        point.x >= tile.x + tile.widthPx ||
        point.y >= tile.y + tile.heightPx
      )
        return { ok: false, error: "POINT_OUTSIDE_TILE" };
      points.push({
        x: Math.round(point.x * 10) / 10,
        y: Math.round(point.y * 10) / 10,
        category: point.category,
      });
    }
  }

  const total = totalItems(categories);
  let unusableReason: string | null = null;
  if (unusable) {
    unusableReason =
      typeof body.unusableReason === "string" ? body.unusableReason.trim() : "";
    if (!unusableReason || unusableReason.length > 300)
      return { ok: false, error: "UNUSABLE_REASON_REQUIRED" };
    if (total > 0 || points.length > 0)
      return { ok: false, error: "INVALID_COUNT" };
  } else if (noWaste) {
    if (total > 0 || points.length > 0)
      return { ok: false, error: "INVALID_COUNT" };
  } else if (total === 0) {
    // An empty tile must be stated explicitly as "no waste".
    return { ok: false, error: "COUNT_EMPTY" };
  }
  if (points.length > 0) {
    const fromPoints = emptyCounts();
    for (const point of points) fromPoints[point.category] += 1;
    if (WASTE_CATEGORIES.some((key) => fromPoints[key] !== categories[key]))
      return { ok: false, error: "POINTS_DO_NOT_MATCH_COUNTS" };
  }
  return {
    ok: true,
    value: { categories, points, noWaste, unusable, unusableReason },
  };
}

export type StoredCount = {
  round: number;
  countedById: string;
  categories: unknown;
  points?: unknown;
  noWaste: boolean;
  unusable: boolean;
  unusableReason?: string | null;
  createdAt: Date | string;
};

/** Latest row of a round (rows may arrive in any order). */
export function latestOfRound<T extends StoredCount>(
  rows: T[],
  round: 1 | 2,
): T | null {
  let latest: T | null = null;
  for (const row of rows) {
    if (row.round !== round) continue;
    if (
      !latest ||
      new Date(row.createdAt).getTime() >= new Date(latest.createdAt).getTime()
    )
      latest = row;
  }
  return latest;
}

/**
 * Round for a new count by `actorId`: 1 when the tile has no count or the
 * actor made the first count (a correction); otherwise 2, the check.
 * The first counter can never record the check.
 */
export function inferRound(rows: StoredCount[], actorId: string): 1 | 2 {
  const first = latestOfRound(rows, 1);
  if (!first || first.countedById === actorId) return 1;
  return 2;
}

export function readCounts(value: unknown): CategoryCounts {
  const counts = emptyCounts();
  if (!isRecord(value)) return counts;
  for (const key of WASTE_CATEGORIES) {
    const raw = value[key];
    if (typeof raw === "number" && Number.isInteger(raw) && raw >= 0)
      counts[key] = raw;
  }
  return counts;
}

export function readPoints(value: unknown): CountPoint[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (point): point is CountPoint =>
      isRecord(point) &&
      typeof point.x === "number" &&
      typeof point.y === "number" &&
      isWasteCategory(point.category),
  );
}

/** Within +-20% of the first count, or within 2 items. */
export function withinTolerance(first: number, check: number): boolean {
  const difference = Math.abs(first - check);
  return (
    difference <= AGREEMENT_ABSOLUTE ||
    difference <= AGREEMENT_RELATIVE * first + 1e-9
  );
}

/** Agreement on the total and on every category. */
export function countsAgree(
  first: CategoryCounts,
  check: CategoryCounts,
): boolean {
  if (!withinTolerance(totalItems(first), totalItems(check))) return false;
  return WASTE_CATEGORIES.every((key) =>
    withinTolerance(first[key], check[key]),
  );
}

export type TileState =
  "uncounted" | "needs_check" | "disagree" | "agreed" | "agreed_unusable";

export type TileEvaluation = {
  state: TileState;
  /** The check's counts when agreed; null otherwise. */
  counts: CategoryCounts | null;
  points: CountPoint[];
  firstCountedById: string | null;
  checkCountedById: string | null;
};

/**
 * A tile is "agreed" when the latest check (round 2) agrees with the latest
 * first count; the check's values are then used. Disagreeing tiles are
 * excluded until a correction resolves them.
 */
export function evaluateTile(rows: StoredCount[]): TileEvaluation {
  const first = latestOfRound(rows, 1);
  const check = latestOfRound(rows, 2);
  const base = {
    counts: null,
    points: [],
    firstCountedById: first?.countedById ?? null,
    checkCountedById: check?.countedById ?? null,
  };
  if (!first) return { ...base, state: "uncounted" };
  if (!check) return { ...base, state: "needs_check" };
  if (first.unusable || check.unusable) {
    return {
      ...base,
      state: first.unusable && check.unusable ? "agreed_unusable" : "disagree",
    };
  }
  const firstCounts = readCounts(first.categories);
  const checkCounts = readCounts(check.categories);
  if (!countsAgree(firstCounts, checkCounts))
    return { ...base, state: "disagree" };
  return {
    ...base,
    state: "agreed",
    counts: checkCounts,
    points: readPoints(check.points),
  };
}

export function isResolved(state: TileState): boolean {
  return state === "agreed" || state === "agreed_unusable";
}

/** Flight status after counting activity. */
export function flightStatusFromTiles(
  states: TileState[],
): "ready_for_counting" | "counting" | "counted" {
  if (states.length === 0) return "ready_for_counting";
  if (states.every(isResolved)) return "counted";
  if (states.every((state) => state === "uncounted"))
    return "ready_for_counting";
  return "counting";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
