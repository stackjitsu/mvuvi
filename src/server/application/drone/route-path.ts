// Saved drone route paths: GeoJSON LineString validation, pasted-coordinate
// parsing for the route editor, and KML export for flight-planning apps.

export type LineString = {
  type: "LineString";
  /** [longitude, latitude] positions, GeoJSON order. */
  coordinates: Array<[number, number]>;
};

export const MIN_ROUTE_POINTS = 2;
export const MAX_ROUTE_POINTS = 500;

export function parseLineString(value: unknown): LineString | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as { type?: unknown; coordinates?: unknown };
  if (record.type !== "LineString" || !Array.isArray(record.coordinates))
    return null;
  const coordinates: Array<[number, number]> = [];
  if (
    record.coordinates.length < MIN_ROUTE_POINTS ||
    record.coordinates.length > MAX_ROUTE_POINTS
  )
    return null;
  for (const position of record.coordinates) {
    if (!Array.isArray(position) || position.length < 2 || position.length > 3)
      return null;
    const [lon, lat] = position;
    if (
      typeof lon !== "number" ||
      typeof lat !== "number" ||
      !Number.isFinite(lon) ||
      !Number.isFinite(lat) ||
      Math.abs(lon) > 180 ||
      Math.abs(lat) > 90
    )
      return null;
    coordinates.push([round7(lon), round7(lat)]);
  }
  return { type: "LineString", coordinates };
}

/**
 * Pasted text, one "latitude, longitude" pair per line (the order people
 * read from a phone map). Returns null when any non-empty line is invalid.
 */
export function parsePastedCoordinates(text: string): LineString | null {
  const coordinates: Array<[number, number]> = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match =
      /^(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(trimmed);
    if (!match) return null;
    const lat = Number(match[1]);
    const lon = Number(match[2]);
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    coordinates.push([lon, lat]);
  }
  return parseLineString({ type: "LineString", coordinates });
}

export function formatPastedCoordinates(path: LineString): string {
  return path.coordinates.map(([lon, lat]) => `${lat}, ${lon}`).join("\n");
}

/** Approximate path length in metres (haversine). */
export function pathLengthM(path: LineString): number {
  let total = 0;
  for (let i = 1; i < path.coordinates.length; i += 1) {
    const [lon1, lat1] = path.coordinates[i - 1];
    const [lon2, lat2] = path.coordinates[i];
    const toRad = (value: number) => (value * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    total += 2 * 6_371_008.8 * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  return total;
}

/**
 * KML 2.2 document with one LineString at the route altitude above the
 * take-off point (relativeToGround), for import into flight-planning apps.
 */
export function routeKml(route: {
  name: string;
  description: string | null;
  revision: number;
  altitudeM: number;
  frontOverlapPct: number;
  sideOverlapPct: number;
  path: LineString;
}): string {
  const coordinates = route.path.coordinates
    .map(([lon, lat]) => `${lon},${lat},${route.altitudeM}`)
    .join(" ");
  const description = [
    route.description ?? "",
    `Revision ${route.revision}. Altitude ${route.altitudeM} m above take-off. Front overlap ${route.frontOverlapPct}%, side overlap ${route.sideOverlapPct}%.`,
    "Exported from Mvuvi. Flights in Kenya need KCAA authorisation, and KWS permission over marine parks and reserves.",
  ]
    .filter(Boolean)
    .join("\n");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2">',
    "  <Document>",
    `    <name>${escapeXml(route.name)}</name>`,
    "    <Placemark>",
    `      <name>${escapeXml(`${route.name} (revision ${route.revision})`)}</name>`,
    `      <description>${escapeXml(description)}</description>`,
    "      <LineString>",
    "        <tessellate>1</tessellate>",
    "        <altitudeMode>relativeToGround</altitudeMode>",
    `        <coordinates>${coordinates}</coordinates>`,
    "      </LineString>",
    "    </Placemark>",
    "  </Document>",
    "</kml>",
    "",
  ].join("\n");
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function round7(value: number): number {
  return Math.round(value * 1e7) / 1e7;
}
