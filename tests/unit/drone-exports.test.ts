import { describe, expect, it } from "vitest";
import {
  LABEL_BOX_PX,
  planLabelExport,
  yoloLine,
} from "@/server/application/drone/labels";
import {
  parseLineString,
  parsePastedCoordinates,
  pathLengthM,
  routeKml,
} from "@/server/application/drone/route-path";
import { crc32, createStoredZip } from "@/server/application/drone/zip";

/** Reads a stored zip back: entries from the central directory. */
function readZip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = bytes.length - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const entries: Array<{ name: string; data: Uint8Array }> = [];
  for (let i = 0; i < count; i += 1) {
    expect(view.getUint32(offset, true)).toBe(0x02014b50);
    expect(view.getUint16(offset + 10, true)).toBe(0); // stored
    const crc = view.getUint32(offset + 16, true);
    const size = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const local = view.getUint32(offset + 42, true);
    const name = decoder.decode(
      bytes.subarray(offset + 46, offset + 46 + nameLength),
    );
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    const localName = view.getUint16(local + 26, true);
    const start = local + 30 + localName;
    const data = bytes.subarray(start, start + size);
    expect(crc32(data)).toBe(crc);
    entries.push({ name, data });
    offset += 46 + nameLength;
  }
  return entries;
}

describe("stored zip writer", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it("writes entries that read back with matching names, sizes and CRCs", () => {
    const encoder = new TextEncoder();
    const binary = new Uint8Array(1000).map((_, index) => index % 256);
    const zip = createStoredZip([
      { name: "README.txt", data: encoder.encode("hello") },
      { name: "labels/a.txt", data: encoder.encode("0 0.5 0.5 0.1 0.1\n") },
      { name: "images/ünï.jpg", data: binary },
      { name: "empty.txt", data: new Uint8Array() },
    ]);
    const entries = readZip(zip);
    expect(entries.map((entry) => entry.name)).toEqual([
      "README.txt",
      "labels/a.txt",
      "images/ünï.jpg",
      "empty.txt",
    ]);
    expect(new TextDecoder().decode(entries[0].data)).toBe("hello");
    expect(entries[2].data).toEqual(binary);
    expect(entries[3].data.length).toBe(0);
  });

  it("refuses unsafe or duplicate names", () => {
    const data = new Uint8Array([1]);
    expect(() => createStoredZip([{ name: "../x", data }])).toThrow();
    expect(() => createStoredZip([{ name: "/x", data }])).toThrow();
    expect(() =>
      createStoredZip([
        { name: "a", data },
        { name: "a", data },
      ]),
    ).toThrow();
  });
});

describe("YOLO labels", () => {
  it("writes normalised class/centre/size lines, clipped to the image", () => {
    expect(yoloLine({ x: 500, y: 250, category: "foam" }, 1000, 500)).toBe(
      `3 0.500000 0.500000 ${(LABEL_BOX_PX / 1000).toFixed(6)} ${(LABEL_BOX_PX / 500).toFixed(6)}`,
    );
    const corner = yoloLine(
      { x: 0, y: 0, category: "plastic_bottle" },
      1000,
      500,
    );
    expect(corner).toBe(
      `0 ${(8 / 1000).toFixed(6)} ${(8 / 500).toFixed(6)} ${(16 / 1000).toFixed(6)} ${(16 / 500).toFixed(6)}`,
    );
  });

  it("exports only images whose every tile is checked and agreed", () => {
    const point = { x: 10, y: 10, category: "other" as const };
    const plan = planLabelExport([
      {
        id: "ok",
        sha256: "a",
        widthPx: 100,
        heightPx: 100,
        tiles: [
          { state: "agreed", points: [point], hasCounts: true },
          { state: "agreed", points: [], hasCounts: false },
        ],
      },
      {
        id: "partial",
        sha256: "b",
        widthPx: 100,
        heightPx: 100,
        tiles: [
          { state: "agreed", points: [point], hasCounts: true },
          { state: "needs_check", points: [], hasCounts: false },
        ],
      },
      {
        id: "unusable",
        sha256: "c",
        widthPx: 100,
        heightPx: 100,
        tiles: [{ state: "agreed_unusable", points: [], hasCounts: false }],
      },
      {
        id: "no-points",
        sha256: "d",
        widthPx: 100,
        heightPx: 100,
        tiles: [{ state: "agreed", points: [], hasCounts: true }],
      },
    ]);
    expect(plan.included.map((item) => item.imageId)).toEqual(["ok"]);
    expect(plan.included[0].lines).toHaveLength(1);
    expect(plan.excluded.map((item) => [item.imageId, item.reason])).toEqual([
      ["partial", "not_fully_checked"],
      ["unusable", "unusable_tile"],
      ["no-points", "counts_without_points"],
    ]);
  });
});

describe("route paths and KML", () => {
  // SYNTHETIC route near the demo site.
  const pasted = "-4.0435, 39.6682\n-4.0440, 39.6690\n\n-4.0446 39.6697\n";

  it("parses pasted latitude, longitude lines into a GeoJSON LineString", () => {
    const path = parsePastedCoordinates(pasted);
    expect(path).toEqual({
      type: "LineString",
      coordinates: [
        [39.6682, -4.0435],
        [39.669, -4.044],
        [39.6697, -4.0446],
      ],
    });
    expect(pathLengthM(path!)).toBeGreaterThan(150);
    expect(pathLengthM(path!)).toBeLessThan(250);
    expect(parsePastedCoordinates("-4.0435, 39.6682")).toBeNull();
    expect(parsePastedCoordinates("-4.0435, 39.6682\nnot a point")).toBeNull();
    expect(parsePastedCoordinates("-95, 39\n-4, 39")).toBeNull();
  });

  it("validates stored LineStrings", () => {
    expect(parseLineString({ type: "Point", coordinates: [1, 2] })).toBeNull();
    expect(
      parseLineString({
        type: "LineString",
        coordinates: [
          [200, 0],
          [0, 0],
        ],
      }),
    ).toBeNull();
    expect(
      parseLineString({
        type: "LineString",
        coordinates: [
          [1, 2, 30],
          [3, 4],
        ],
      }),
    ).toEqual({
      type: "LineString",
      coordinates: [
        [1, 2],
        [3, 4],
      ],
    });
  });

  it("exports a KML LineString at the route altitude, escaped", () => {
    const kml = routeKml({
      name: "Shore <north> & bay",
      description: null,
      revision: 2,
      altitudeM: 40,
      frontOverlapPct: 75,
      sideOverlapPct: 65,
      path: parsePastedCoordinates(pasted)!,
    });
    expect(kml).toContain('<kml xmlns="http://www.opengis.net/kml/2.2">');
    expect(kml).toContain("<altitudeMode>relativeToGround</altitudeMode>");
    expect(kml).toContain(
      "<coordinates>39.6682,-4.0435,40 39.669,-4.044,40 39.6697,-4.0446,40</coordinates>",
    );
    expect(kml).toContain("Shore &lt;north&gt; &amp; bay");
    expect(kml).toContain("KCAA");
    expect(kml).not.toContain("<north>");
  });
});
