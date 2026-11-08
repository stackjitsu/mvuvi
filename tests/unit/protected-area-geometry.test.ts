import { describe, expect, it } from "vitest";
import {
  boundingBox,
  parseAreaGeometry,
  pointInGeometry,
  type AreaGeometry,
} from "@/server/application/protected-areas/geometry";

// Synthetic shapes only. Coordinates are [longitude, latitude].
const square: AreaGeometry = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ],
};
const withHole: AreaGeometry = {
  type: "Polygon",
  coordinates: [
    square.coordinates[0],
    [
      [4, 4],
      [6, 4],
      [6, 6],
      [4, 6],
      [4, 4],
    ],
  ],
};
// A "C" shape: concave, open to the east between y 3 and 7.
const concave: AreaGeometry = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [10, 0],
      [10, 3],
      [3, 3],
      [3, 7],
      [10, 7],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ],
};
const multi: AreaGeometry = {
  type: "MultiPolygon",
  coordinates: [
    withHole.coordinates,
    [
      [
        [20, 20],
        [30, 20],
        [25, 30],
        [20, 20],
      ],
    ],
  ],
};
// lat, lon helper: pointInGeometry takes (latitude, longitude).
const inside = (geometry: AreaGeometry, x: number, y: number) =>
  pointInGeometry(geometry, y, x);

describe("point in polygon", () => {
  it("separates inside and outside points", () => {
    expect(inside(square, 5, 5)).toBe(true);
    expect(inside(square, 0.0001, 9.9999)).toBe(true);
    expect(inside(square, -0.0001, 5)).toBe(false);
    expect(inside(square, 5, 10.0001)).toBe(false);
    expect(inside(square, 15, 5)).toBe(false);
  });

  it("counts points on an edge or vertex as inside", () => {
    expect(inside(square, 0, 5)).toBe(true);
    expect(inside(square, 10, 10)).toBe(true);
    expect(inside(square, 5, 0)).toBe(true);
    expect(inside(square, 0, 0)).toBe(true);
  });

  it("handles a ray passing exactly through vertices", () => {
    // y = 10 and y = 0 pass through two vertices each; y = 3 and 7 through
    // the concave notch's vertices.
    expect(inside(concave, 1, 3)).toBe(true);
    expect(inside(concave, 1, 7)).toBe(true);
    expect(inside(concave, -1, 3)).toBe(false);
    expect(inside(concave, -1, 10)).toBe(false);
  });

  it("handles concave polygons", () => {
    expect(inside(concave, 5, 5)).toBe(false); // in the notch
    expect(inside(concave, 2, 5)).toBe(true);
    expect(inside(concave, 5, 1.5)).toBe(true);
    expect(inside(concave, 5, 8.5)).toBe(true);
  });

  it("excludes holes but counts a hole's edge as the area boundary", () => {
    expect(inside(withHole, 5, 5)).toBe(false);
    expect(inside(withHole, 4.5, 5.9)).toBe(false);
    expect(inside(withHole, 2, 2)).toBe(true);
    expect(inside(withHole, 4, 5)).toBe(true); // on the hole edge
    expect(inside(withHole, 6, 6)).toBe(true); // on a hole vertex
  });

  it("checks every polygon of a MultiPolygon, holes included", () => {
    expect(inside(multi, 2, 2)).toBe(true);
    expect(inside(multi, 5, 5)).toBe(false); // hole of the first polygon
    expect(inside(multi, 25, 25)).toBe(true); // second polygon
    expect(inside(multi, 15, 15)).toBe(false); // between polygons
    expect(inside(multi, 21, 29)).toBe(false); // second polygon's bbox only
  });

  it("works at Kenyan coastal coordinates (southern hemisphere, east)", () => {
    const zone: AreaGeometry = {
      type: "Polygon",
      coordinates: [
        [
          [39.7, -4.07],
          [39.72, -4.07],
          [39.72, -4.05],
          [39.7, -4.05],
          [39.7, -4.07],
        ],
      ],
    };
    expect(pointInGeometry(zone, -4.05992, 39.71006)).toBe(true);
    expect(pointInGeometry(zone, -4.0435, 39.6682)).toBe(false);
  });
});

describe("geometry parsing and bbox", () => {
  it("returns the outer-ring bounding box", () => {
    expect(boundingBox(multi)).toEqual({
      minLatitude: 0,
      maxLatitude: 30,
      minLongitude: 0,
      maxLongitude: 30,
    });
  });

  it("accepts Polygon and MultiPolygon and drops extra dimensions", () => {
    const parsed = parseAreaGeometry({
      type: "Polygon",
      coordinates: [
        [
          [0, 0, 5],
          [1, 0, 5],
          [1, 1, 5],
          [0, 0, 5],
        ],
      ],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok)
      expect(parsed.geometry.coordinates[0]).toEqual([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
      ]);
    expect(parseAreaGeometry(multi).ok).toBe(true);
  });

  it("rejects points, open rings, short rings and out-of-range coordinates", () => {
    expect(parseAreaGeometry({ type: "Point", coordinates: [0, 0] }).ok).toBe(
      false,
    );
    expect(
      parseAreaGeometry({
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        ],
      }).ok,
    ).toBe(false);
    expect(
      parseAreaGeometry({
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      }).ok,
    ).toBe(false);
    expect(
      parseAreaGeometry({
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [200, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      }).ok,
    ).toBe(false);
    expect(parseAreaGeometry(null).ok).toBe(false);
    expect(
      parseAreaGeometry({ type: "MultiPolygon", coordinates: [] }).ok,
    ).toBe(false);
  });
});
