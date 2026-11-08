import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  groundSampleDistanceM,
  imageGroundArea,
  isNadir,
  tileGrid,
} from "@/server/application/drone/area";
import { emptyCounts } from "@/server/application/drone/counts";
import {
  cellBounds,
  cellIndex,
  cellKey,
  compareHotspots,
  deriveHotspots,
  flightsComparable,
  imageDensity,
  parseCellKey,
  samePath,
  type HotspotImage,
} from "@/server/application/drone/hotspots";

const phantom = {
  sensorWidthMm: 13.2,
  sensorHeightMm: 8.8,
  focalLengthMm: 8.8,
  imageWidthPx: 5472,
  imageHeightPx: 3648,
};

describe("ground area (approximate)", () => {
  it("computes GSD = sensorWidth x altitude / (focal x imageWidth)", () => {
    const gsd = groundSampleDistanceM(phantom, 40, 5472);
    expect(gsd).toBeCloseTo((13.2 * 40) / (8.8 * 5472), 12);
    expect(gsd).toBeCloseTo(0.010965, 5); // about 1.1 cm per pixel
  });

  it("computes footprint = (w x GSD) x (h x GSD) for a nadir photo", () => {
    const area = imageGroundArea({
      preset: phantom,
      widthPx: 5472,
      heightPx: 3648,
      relativeAltitudeM: 40,
      gimbalPitchDeg: -90,
    });
    const gsd = (13.2 * 40) / (8.8 * 5472);
    expect(area.reason).toBeNull();
    expect(area.footprintSqm).toBeCloseTo(5472 * gsd * 3648 * gsd, 6);
    expect(area.footprintSqm).toBeCloseTo(2400, 0); // 60 m x 40 m
  });

  it("treats -80 to -90 degrees as nadir, inclusive", () => {
    expect(isNadir(-90)).toBe(true);
    expect(isNadir(-80)).toBe(true);
    expect(isNadir(-85)).toBe(true);
    expect(isNadir(-79.9)).toBe(false);
    expect(isNadir(-90.1)).toBe(false);
    expect(isNadir(0)).toBe(false);
    expect(isNadir(null)).toBe(false);
  });

  it("returns null area for oblique, missing pitch, missing altitude or preset, or a cropped frame", () => {
    const base = {
      preset: phantom,
      widthPx: 5472,
      heightPx: 3648,
      relativeAltitudeM: 40,
      gimbalPitchDeg: -90,
    };
    expect(imageGroundArea({ ...base, gimbalPitchDeg: -45 })).toMatchObject({
      footprintSqm: null,
      gsdM: null,
      reason: "not_nadir",
    });
    expect(imageGroundArea({ ...base, gimbalPitchDeg: null }).reason).toBe(
      "not_nadir",
    );
    expect(imageGroundArea({ ...base, relativeAltitudeM: null }).reason).toBe(
      "no_altitude",
    );
    expect(imageGroundArea({ ...base, relativeAltitudeM: -2 }).reason).toBe(
      "no_altitude",
    );
    expect(imageGroundArea({ ...base, preset: null }).reason).toBe("no_preset");
    expect(imageGroundArea({ ...base, heightPx: 3000 }).reason).toBe(
      "aspect_mismatch",
    );
  });

  it("uses the photo's own width so a downscaled full frame keeps its footprint", () => {
    const full = imageGroundArea({
      preset: phantom,
      widthPx: 5472,
      heightPx: 3648,
      relativeAltitudeM: 40,
      gimbalPitchDeg: -90,
    });
    const half = imageGroundArea({
      preset: phantom,
      widthPx: 2736,
      heightPx: 1824,
      relativeAltitudeM: 40,
      gimbalPitchDeg: -90,
    });
    expect(half.footprintSqm).toBeCloseTo(full.footprintSqm as number, 6);
  });

  it("makes a 4 x 3 tile grid that covers every pixel once", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 4, max: 9000 }),
        fc.integer({ min: 3, max: 9000 }),
        (width, height) => {
          const tiles = tileGrid(width, height, 0.01);
          expect(tiles).toHaveLength(12);
          const pixels = tiles.reduce(
            (sum, tile) => sum + tile.widthPx * tile.heightPx,
            0,
          );
          expect(pixels).toBe(width * height);
          const last = tiles[tiles.length - 1];
          expect(last.x + last.widthPx).toBe(width);
          expect(last.y + last.heightPx).toBe(height);
          const area = tiles.reduce(
            (sum, tile) => sum + (tile.areaSqm ?? 0),
            0,
          );
          expect(area).toBeCloseTo(width * height * 0.0001, 6);
        },
      ),
    );
    expect(
      tileGrid(100, 100, null).every((tile) => tile.areaSqm === null),
    ).toBe(true);
  });
});

describe("hotspot cells", () => {
  it("keys 0.0005-degree cells with floor at negative latitudes", () => {
    expect(cellIndex(-4.0435)).toBe(-8087); // exactly on an edge
    expect(cellIndex(-4.04351)).toBe(-8088);
    expect(cellIndex(-4.04349)).toBe(-8087);
    expect(cellIndex(-0.0001)).toBe(-1);
    expect(cellIndex(0)).toBe(0);
    expect(cellIndex(39.6682)).toBe(79336);
    expect(cellKey(-4.0438, 39.6682)).toBe("-8088:79336");
    expect(cellBounds("-8088:79336")).toEqual({
      south: -4.044,
      north: -4.0435,
      west: 39.668,
      east: 39.6685,
    });
    expect(parseCellKey("1:2:3")).toBeNull();
    expect(parseCellKey("999999:0")).toBeNull();
  });

  it("puts every position inside its own cell bounds", () => {
    fc.assert(
      fc.property(
        fc.double({ min: -89.9, max: 89.9, noNaN: true }),
        fc.double({ min: -179.9, max: 179.9, noNaN: true }),
        (lat, lon) => {
          const snappedLat = Math.round(lat * 1e7) / 1e7;
          const snappedLon = Math.round(lon * 1e7) / 1e7;
          const bounds = cellBounds(cellKey(lat, lon));
          expect(bounds).not.toBeNull();
          expect(snappedLat).toBeGreaterThanOrEqual(
            (bounds?.south ?? 0) - 1e-9,
          );
          expect(snappedLat).toBeLessThan((bounds?.north ?? 0) + 1e-9);
          expect(snappedLon).toBeGreaterThanOrEqual((bounds?.west ?? 0) - 1e-9);
          expect(snappedLon).toBeLessThan((bounds?.east ?? 0) + 1e-9);
        },
      ),
    );
  });

  const counts = (bottles: number, other = 0) => ({
    ...emptyCounts(),
    plastic_bottle: bottles,
    other,
  });
  const agreed = (bottles: number, area: number | null, other = 0) => ({
    state: "agreed" as const,
    areaSqm: area,
    counts: counts(bottles, other),
  });

  it("uses one image's agreed tiles only for its density", () => {
    const density = imageDensity({
      id: "a",
      latitude: -4.0436,
      longitude: 39.6683,
      tiles: [
        agreed(10, 100),
        agreed(0, 100),
        { state: "disagree", areaSqm: 100, counts: null },
        { state: "needs_check", areaSqm: 100, counts: null },
        { state: "agreed_unusable", areaSqm: 100, counts: null },
      ],
    });
    expect(density.density?.total).toBeCloseTo(10 / 200, 9);
    expect(density.countedTiles).toBe(2);
    expect(density.disagreeTiles).toBe(1);
    expect(density.uncheckedTiles).toBe(1);
    expect(density.unusableTiles).toBe(1);
  });

  it("takes the maximum, never the sum, of overlapping images in a cell", () => {
    const images: HotspotImage[] = [
      {
        id: "a",
        latitude: -4.0436,
        longitude: 39.6683,
        tiles: [agreed(10, 100)],
      },
      {
        id: "b",
        latitude: -4.0437,
        longitude: 39.6684,
        tiles: [agreed(4, 100, 6)],
      },
    ];
    const result = deriveHotspots(images);
    expect(result.cells).toHaveLength(1);
    const [cell] = result.cells;
    expect(cell.imageCount).toBe(2);
    expect(cell.density?.total).toBeCloseTo(0.1, 9); // max(0.1, 0.1), not 0.2
    expect(cell.density?.plastic_bottle).toBeCloseTo(0.1, 9);
    expect(cell.density?.other).toBeCloseTo(0.06, 9);
    expect(cell.maxItemsInOneImage.total).toBe(10);
    expect(cell.countedTiles).toBe(2);
  });

  it("counts items only for images without area, and skips unplaced images", () => {
    const result = deriveHotspots([
      {
        id: "a",
        latitude: -4.0436,
        longitude: 39.6683,
        tiles: [agreed(7, null)],
      },
      { id: "b", latitude: null, longitude: null, tiles: [agreed(3, 50)] },
    ]);
    expect(result.unplacedImages).toBe(1);
    expect(result.cells[0].density).toBeNull();
    expect(result.cells[0].itemsOnly).toBe(true);
    expect(result.cells[0].maxItemsInOneImage.plastic_bottle).toBe(7);
  });

  it("compares cell by cell and marks cells not covered by either flight", () => {
    const before = deriveHotspots([
      {
        id: "a",
        latitude: -4.0436,
        longitude: 39.6683,
        tiles: [agreed(10, 100)],
      },
      {
        id: "b",
        latitude: -4.0446,
        longitude: 39.6683,
        tiles: [agreed(2, 100)],
      },
    ]).cells;
    const after = deriveHotspots([
      {
        id: "c",
        latitude: -4.0436,
        longitude: 39.6683,
        tiles: [agreed(4, 100)],
      },
      {
        id: "d",
        latitude: -4.0456,
        longitude: 39.6683,
        tiles: [agreed(1, 100)],
      },
    ]).cells;
    const rows = compareHotspots(before, after);
    expect(rows).toHaveLength(3);
    const shared = rows.find(
      (row) => row.cellKey === cellKey(-4.0436, 39.6683),
    );
    expect(shared?.status).toBe("compared");
    expect(shared?.change?.total).toBeCloseTo(-0.06, 9);
    expect(rows.filter((row) => row.status === "not_covered")).toHaveLength(2);
    expect(
      rows.find((row) => row.cellKey === cellKey(-4.0446, 39.6683))?.after,
    ).toBeNull();
  });

  it("compares only counted flights on the same route revision or path", () => {
    const path = {
      type: "LineString",
      coordinates: [
        [39.66, -4.04],
        [39.67, -4.05],
      ],
    };
    const flight = (overrides: object) => ({
      status: "counted",
      routeId: "r1",
      routeRevision: 1,
      route: { lineageId: "L", path },
      ...overrides,
    });
    expect(flightsComparable(flight({}), flight({}))).toEqual({ ok: true });
    expect(
      flightsComparable(
        flight({}),
        flight({
          routeId: "r2",
          routeRevision: 2,
          route: { lineageId: "L", path },
        }),
      ),
    ).toEqual({ ok: true });
    expect(
      flightsComparable(
        flight({}),
        flight({
          routeId: "r2",
          routeRevision: 2,
          route: {
            lineageId: "L",
            path: {
              type: "LineString",
              coordinates: [
                [39.66, -4.04],
                [39.68, -4.05],
              ],
            },
          },
        }),
      ),
    ).toEqual({ ok: false, code: "ROUTE_MISMATCH" });
    expect(
      flightsComparable(
        flight({}),
        flight({ route: { lineageId: "M", path } }),
      ),
    ).toEqual({ ok: false, code: "ROUTE_MISMATCH" });
    expect(
      flightsComparable(flight({}), flight({ routeId: null, route: null })),
    ).toEqual({ ok: false, code: "AD_HOC_FLIGHT" });
    expect(
      flightsComparable(flight({ status: "counting" }), flight({})),
    ).toEqual({ ok: false, code: "FLIGHT_NOT_COUNTED" });
    expect(samePath(path, { ...path })).toBe(true);
    expect(samePath(path, null)).toBe(false);
  });
});
