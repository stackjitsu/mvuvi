// Point-in-polygon for protected-area alerts
// (docs/contracts/protected-area-alerts-v1.md). GeoJSON [longitude, latitude]
// in WGS 84, Polygon or MultiPolygon. The first ring of a polygon is the
// outer boundary; later rings are holes. A point on any edge or vertex counts
// as inside. Antimeridian-crossing polygons are not supported.

export type Position = [number, number];
export type Ring = Position[];
export type PolygonCoordinates = Ring[];

export type AreaGeometry =
  | { type: "Polygon"; coordinates: PolygonCoordinates }
  | { type: "MultiPolygon"; coordinates: PolygonCoordinates[] };

export type BoundingBox = {
  minLatitude: number;
  maxLatitude: number;
  minLongitude: number;
  maxLongitude: number;
};

export type GeometryParseResult =
  | { ok: true; geometry: AreaGeometry; bbox: BoundingBox }
  | { ok: false; message: string };

function isPosition(value: unknown): value is Position {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

function parseRing(value: unknown): Ring | string {
  if (!Array.isArray(value) || value.length < 4)
    return "Each ring needs at least four positions.";
  const ring: Ring = [];
  for (const position of value) {
    if (!isPosition(position))
      return "Ring positions must be [longitude, latitude] in range.";
    ring.push([position[0], position[1]]);
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1])
    return "Each ring must be closed (first position equals last).";
  return ring;
}

function parsePolygon(value: unknown): PolygonCoordinates | string {
  if (!Array.isArray(value) || value.length === 0)
    return "A polygon needs an outer ring.";
  const rings: PolygonCoordinates = [];
  for (const candidate of value) {
    const ring = parseRing(candidate);
    if (typeof ring === "string") return ring;
    rings.push(ring);
  }
  return rings;
}

/**
 * Validates a GeoJSON Polygon or MultiPolygon (geometry object, not Feature)
 * and returns a normalised copy with its bounding box. Extra coordinate
 * dimensions (altitude) are dropped.
 */
export function parseAreaGeometry(value: unknown): GeometryParseResult {
  if (typeof value !== "object" || value === null)
    return { ok: false, message: "Geometry must be an object." };
  const { type, coordinates } = value as {
    type?: unknown;
    coordinates?: unknown;
  };
  let geometry: AreaGeometry;
  if (type === "Polygon") {
    const polygon = parsePolygon(coordinates);
    if (typeof polygon === "string") return { ok: false, message: polygon };
    geometry = { type, coordinates: polygon };
  } else if (type === "MultiPolygon") {
    if (!Array.isArray(coordinates) || coordinates.length === 0)
      return { ok: false, message: "A MultiPolygon needs polygons." };
    const polygons: PolygonCoordinates[] = [];
    for (const candidate of coordinates) {
      const polygon = parsePolygon(candidate);
      if (typeof polygon === "string") return { ok: false, message: polygon };
      polygons.push(polygon);
    }
    geometry = { type, coordinates: polygons };
  } else {
    return { ok: false, message: "Geometry must be Polygon or MultiPolygon." };
  }
  return { ok: true, geometry, bbox: boundingBox(geometry) };
}

export function polygonsOf(geometry: AreaGeometry): PolygonCoordinates[] {
  return geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.coordinates;
}

/** Bounding box of the outer rings (holes are inside them by definition). */
export function boundingBox(geometry: AreaGeometry): BoundingBox {
  const box = {
    minLatitude: Infinity,
    maxLatitude: -Infinity,
    minLongitude: Infinity,
    maxLongitude: -Infinity,
  };
  for (const polygon of polygonsOf(geometry)) {
    for (const [longitude, latitude] of polygon[0]) {
      box.minLatitude = Math.min(box.minLatitude, latitude);
      box.maxLatitude = Math.max(box.maxLatitude, latitude);
      box.minLongitude = Math.min(box.minLongitude, longitude);
      box.maxLongitude = Math.max(box.maxLongitude, longitude);
    }
  }
  return box;
}

export function inBoundingBox(
  box: BoundingBox,
  latitude: number,
  longitude: number,
): boolean {
  return (
    latitude >= box.minLatitude &&
    latitude <= box.maxLatitude &&
    longitude >= box.minLongitude &&
    longitude <= box.maxLongitude
  );
}

// Tolerance for "on the edge", in degrees (~1 mm). Only used for the
// boundary test; ray casting itself is exact.
const EPSILON = 1e-9;

function onSegment(x: number, y: number, a: Position, b: Position): boolean {
  const [ax, ay] = a;
  const [bx, by] = b;
  const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const length = Math.hypot(bx - ax, by - ay);
  if (Math.abs(cross) > EPSILON * Math.max(length, 1)) return false;
  return (
    x >= Math.min(ax, bx) - EPSILON &&
    x <= Math.max(ax, bx) + EPSILON &&
    y >= Math.min(ay, by) - EPSILON &&
    y <= Math.max(ay, by) + EPSILON
  );
}

export function onRingBoundary(x: number, y: number, ring: Ring): boolean {
  for (let i = 0; i < ring.length - 1; i += 1)
    if (onSegment(x, y, ring[i], ring[i + 1])) return true;
  return false;
}

/** Even–odd ray casting (ray towards +x). Boundary points are not decided here. */
export function rayCastInside(x: number, y: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

function pointInPolygon(x: number, y: number, polygon: PolygonCoordinates) {
  const [outer, ...holes] = polygon;
  if (onRingBoundary(x, y, outer)) return true;
  if (!rayCastInside(x, y, outer)) return false;
  for (const hole of holes) {
    if (onRingBoundary(x, y, hole)) return true;
    if (rayCastInside(x, y, hole)) return false;
  }
  return true;
}

/** True when (latitude, longitude) is inside the area, holes excluded. */
export function pointInGeometry(
  geometry: AreaGeometry,
  latitude: number,
  longitude: number,
): boolean {
  return polygonsOf(geometry).some((polygon) =>
    pointInPolygon(longitude, latitude, polygon),
  );
}
