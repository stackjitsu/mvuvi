// Hotspot cells and before/after comparison (drone-waste-surveys-v1,
// "Hotspot derivation"). Pure functions over evaluated tiles.
//
// Overlapping photos see the same ground, so a cell never sums images: its
// density is the maximum density among images whose centre falls in it.

import {
  emptyCounts,
  totalItems,
  WASTE_CATEGORIES,
  type CategoryCounts,
  type TileState,
} from "./counts";

export const CELL_SIZE_DEG = 0.0005;
/** Coordinates are snapped to 1e-7 degrees so cell edges are exact integers. */
const UNITS_PER_DEG = 10_000_000;
const UNITS_PER_CELL = 5_000;

export function cellIndex(degrees: number): number {
  return Math.floor(Math.round(degrees * UNITS_PER_DEG) / UNITS_PER_CELL);
}

/** "latIndex:lonIndex", e.g. "-8088:79336" for -4.0438, 39.6682. */
export function cellKey(latitude: number, longitude: number): string {
  return `${cellIndex(latitude)}:${cellIndex(longitude)}`;
}

export function parseCellKey(
  key: string,
): { latIndex: number; lonIndex: number } | null {
  const match = /^(-?\d{1,7}):(-?\d{1,7})$/.exec(key);
  if (!match) return null;
  const latIndex = Number(match[1]);
  const lonIndex = Number(match[2]);
  if (
    Math.abs(latIndex * CELL_SIZE_DEG) > 90 ||
    Math.abs(lonIndex * CELL_SIZE_DEG) > 180
  )
    return null;
  return { latIndex, lonIndex };
}

export type CellBounds = {
  south: number;
  west: number;
  north: number;
  east: number;
};

export function cellBounds(key: string): CellBounds | null {
  const parsed = parseCellKey(key);
  if (!parsed) return null;
  const edge = (index: number) => (index * UNITS_PER_CELL) / UNITS_PER_DEG;
  return {
    south: edge(parsed.latIndex),
    north: edge(parsed.latIndex + 1),
    west: edge(parsed.lonIndex),
    east: edge(parsed.lonIndex + 1),
  };
}

export type EvaluatedTile = {
  areaSqm: number | null;
  state: TileState;
  counts: CategoryCounts | null;
};

export type HotspotImage = {
  id: string;
  latitude: number | null;
  longitude: number | null;
  tiles: EvaluatedTile[];
};

export type ImageDensity = {
  imageId: string;
  /** Items on agreed tiles. */
  items: CategoryCounts;
  /** Approximate area of agreed tiles; null when any of them has no area. */
  areaSqm: number | null;
  /** Items per m2, or null when area is unknown or zero. */
  density: (CategoryCounts & { total: number }) | null;
  countedTiles: number;
  unusableTiles: number;
  disagreeTiles: number;
  uncheckedTiles: number;
};

/** Density for one image uses that image's agreed tiles only. */
export function imageDensity(image: HotspotImage): ImageDensity {
  const items = emptyCounts();
  let area = 0;
  let areaKnown = true;
  let countedTiles = 0;
  let unusableTiles = 0;
  let disagreeTiles = 0;
  let uncheckedTiles = 0;
  for (const tile of image.tiles) {
    if (tile.state === "agreed" && tile.counts) {
      countedTiles += 1;
      for (const key of WASTE_CATEGORIES) items[key] += tile.counts[key];
      if (tile.areaSqm === null || !(tile.areaSqm > 0)) areaKnown = false;
      else area += tile.areaSqm;
    } else if (tile.state === "agreed_unusable") unusableTiles += 1;
    else if (tile.state === "disagree") disagreeTiles += 1;
    else uncheckedTiles += 1;
  }
  const areaSqm = countedTiles > 0 && areaKnown ? area : null;
  let density: ImageDensity["density"] = null;
  if (areaSqm !== null && areaSqm > 0) {
    const perCategory = emptyCounts();
    for (const key of WASTE_CATEGORIES) perCategory[key] = items[key] / areaSqm;
    density = { ...perCategory, total: totalItems(items) / areaSqm };
  }
  return {
    imageId: image.id,
    items,
    areaSqm,
    density,
    countedTiles,
    unusableTiles,
    disagreeTiles,
    uncheckedTiles,
  };
}

export type HotspotCell = {
  cellKey: string;
  bounds: CellBounds;
  imageCount: number;
  countedTiles: number;
  unusableTiles: number;
  disagreeTiles: number;
  uncheckedTiles: number;
  /** Largest number of items counted in any one image in the cell. */
  maxItemsInOneImage: CategoryCounts & { total: number };
  /** Max items/m2 among images in the cell; null when no image has area. */
  density: (CategoryCounts & { total: number }) | null;
  /** True when items were counted but no image had an approximate area. */
  itemsOnly: boolean;
};

export type HotspotResult = {
  cells: HotspotCell[];
  /** Images without a position; their counts are not placed on the grid. */
  unplacedImages: number;
};

export function deriveHotspots(images: HotspotImage[]): HotspotResult {
  const cells = new Map<string, HotspotCell>();
  let unplacedImages = 0;
  for (const image of images) {
    if (image.latitude === null || image.longitude === null) {
      unplacedImages += 1;
      continue;
    }
    const key = cellKey(image.latitude, image.longitude);
    const bounds = cellBounds(key);
    if (!bounds) {
      unplacedImages += 1;
      continue;
    }
    const value = imageDensity(image);
    const cell = cells.get(key) ?? {
      cellKey: key,
      bounds,
      imageCount: 0,
      countedTiles: 0,
      unusableTiles: 0,
      disagreeTiles: 0,
      uncheckedTiles: 0,
      maxItemsInOneImage: { ...emptyCounts(), total: 0 },
      density: null,
      itemsOnly: false,
    };
    cell.imageCount += 1;
    cell.countedTiles += value.countedTiles;
    cell.unusableTiles += value.unusableTiles;
    cell.disagreeTiles += value.disagreeTiles;
    cell.uncheckedTiles += value.uncheckedTiles;
    for (const key of WASTE_CATEGORIES)
      cell.maxItemsInOneImage[key] = Math.max(
        cell.maxItemsInOneImage[key],
        value.items[key],
      );
    cell.maxItemsInOneImage.total = Math.max(
      cell.maxItemsInOneImage.total,
      totalItems(value.items),
    );
    if (value.density) {
      const current = cell.density ?? { ...emptyCounts(), total: 0 };
      for (const key of WASTE_CATEGORIES)
        current[key] = Math.max(current[key], value.density[key]);
      current.total = Math.max(current.total, value.density.total);
      cell.density = current;
    }
    cells.set(key, cell);
  }
  for (const cell of cells.values())
    cell.itemsOnly = cell.density === null && cell.countedTiles > 0;
  return {
    cells: [...cells.values()].sort((a, b) =>
      a.cellKey < b.cellKey ? -1 : a.cellKey > b.cellKey ? 1 : 0,
    ),
    unplacedImages,
  };
}

/** A cell has data when it has at least one agreed tile with approximate area. */
export function cellHasDensity(cell: HotspotCell | undefined): boolean {
  return Boolean(cell?.density);
}

export type CompareRow = {
  cellKey: string;
  bounds: CellBounds;
  status: "compared" | "not_covered";
  before: (CategoryCounts & { total: number }) | null;
  after: (CategoryCounts & { total: number }) | null;
  /** after - before, per category and total; null when not covered. */
  change: (CategoryCounts & { total: number }) | null;
};

/** Cell by cell; "not covered" where either flight lacks density there. */
export function compareHotspots(
  before: HotspotCell[],
  after: HotspotCell[],
): CompareRow[] {
  const beforeByKey = new Map(before.map((cell) => [cell.cellKey, cell]));
  const afterByKey = new Map(after.map((cell) => [cell.cellKey, cell]));
  const keys = [...new Set([...beforeByKey.keys(), ...afterByKey.keys()])];
  keys.sort();
  const rows: CompareRow[] = [];
  for (const key of keys) {
    const bounds = cellBounds(key);
    if (!bounds) continue;
    const b = beforeByKey.get(key)?.density ?? null;
    const a = afterByKey.get(key)?.density ?? null;
    if (!a || !b) {
      rows.push({
        cellKey: key,
        bounds,
        status: "not_covered",
        before: b,
        after: a,
        change: null,
      });
      continue;
    }
    const change = { ...emptyCounts(), total: a.total - b.total };
    for (const category of WASTE_CATEGORIES)
      change[category] = a[category] - b[category];
    rows.push({
      cellKey: key,
      bounds,
      status: "compared",
      before: b,
      after: a,
      change,
    });
  }
  return rows;
}

type RoutedFlight = {
  status: string;
  routeId: string | null;
  routeRevision: number | null;
  route: { lineageId: string; path: unknown } | null;
};

export type ComparableResult =
  | { ok: true }
  | {
      ok: false;
      code: "FLIGHT_NOT_COUNTED" | "AD_HOC_FLIGHT" | "ROUTE_MISMATCH";
    };

/**
 * Two counted flights on the same route: the same revision, or another
 * revision of the same route with an identical path.
 */
export function flightsComparable(
  before: RoutedFlight,
  after: RoutedFlight,
): ComparableResult {
  if (before.status !== "counted" || after.status !== "counted")
    return { ok: false, code: "FLIGHT_NOT_COUNTED" };
  if (!before.route || !after.route || !before.routeId || !after.routeId)
    return { ok: false, code: "AD_HOC_FLIGHT" };
  if (before.route.lineageId !== after.route.lineageId)
    return { ok: false, code: "ROUTE_MISMATCH" };
  if (before.routeRevision === after.routeRevision) return { ok: true };
  return samePath(before.route.path, after.route.path)
    ? { ok: true }
    : { ok: false, code: "ROUTE_MISMATCH" };
}

export function samePath(a: unknown, b: unknown): boolean {
  const left = lineCoordinates(a);
  const right = lineCoordinates(b);
  if (!left || !right || left.length !== right.length) return false;
  return left.every(
    ([lon, lat], index) =>
      Math.abs(lon - right[index][0]) < 1e-9 &&
      Math.abs(lat - right[index][1]) < 1e-9,
  );
}

function lineCoordinates(value: unknown): Array<[number, number]> | null {
  if (
    typeof value !== "object" ||
    value === null ||
    (value as { type?: unknown }).type !== "LineString"
  )
    return null;
  const coordinates = (value as { coordinates?: unknown }).coordinates;
  if (!Array.isArray(coordinates)) return null;
  const result: Array<[number, number]> = [];
  for (const position of coordinates) {
    if (
      !Array.isArray(position) ||
      typeof position[0] !== "number" ||
      typeof position[1] !== "number"
    )
      return null;
    result.push([position[0], position[1]]);
  }
  return result;
}
