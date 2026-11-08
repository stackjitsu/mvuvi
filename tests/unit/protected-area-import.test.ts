import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  mapSyntheticFeature,
  mapWdpaFeatures,
  wdpaAttribution,
} from "@/server/application/protected-areas/wdpa";

// WDPA-shaped records with synthetic names and shapes: they exercise the
// attribute filter, not real boundaries.
const ring = (x: number, y: number) => [
  [
    [x, y],
    [x + 0.1, y],
    [x + 0.1, y + 0.1],
    [x, y + 0.1],
    [x, y],
  ],
];
const feature = (properties: Record<string, unknown>, geometry?: unknown) => ({
  type: "Feature",
  properties,
  geometry: geometry ?? { type: "Polygon", coordinates: ring(39.7, -4.1) },
});
const collection = {
  type: "FeatureCollection",
  features: [
    feature({
      WDPAID: 1001,
      WDPA_PID: "1001",
      NAME: "Synthetic marine test area",
      DESIG_ENG: "Marine National Park",
      DESIG_TYPE: "National",
      IUCN_CAT: "II",
      MARINE: "2",
      ISO3: "KEN",
      STATUS: "Designated",
    }),
    feature(
      {
        WDPAID: 1002,
        WDPA_PID: "1002_A",
        NAME: "Synthetic coastal test area",
        DESIG: "Marine National Reserve",
        IUCN_CAT: "VI",
        MARINE: "1",
        ISO3: "KEN",
        STATUS: "Designated",
      },
      { type: "MultiPolygon", coordinates: [ring(40, -2), ring(40.2, -2)] },
    ),
    feature({
      WDPAID: 1003,
      NAME: "Synthetic terrestrial test area",
      MARINE: "0",
      ISO3: "KEN",
    }),
    feature({
      WDPAID: 1004,
      NAME: "Synthetic other-country test area",
      MARINE: "2",
      ISO3: "TZA",
    }),
    feature({
      WDPAID: 1005,
      NAME: "Synthetic proposed test area",
      MARINE: "2",
      ISO3: "KEN",
      STATUS: "Proposed",
    }),
    feature(
      {
        WDPAID: 1006,
        NAME: "Synthetic point record",
        MARINE: "2",
        ISO3: "KEN",
      },
      { type: "Point", coordinates: [39.7, -4.1] },
    ),
    feature({
      SITE_ID: 1007,
      SITE_PID: "1007",
      NAME_ENG: "Synthetic transboundary test area (new schema)",
      REALM: "Marine",
      ISO3: "KEN;TZA",
    }),
    feature({ NAME: "Synthetic no-id test area", MARINE: "2", ISO3: "KEN" }),
    { type: "NotAFeature" },
  ],
};

describe("WDPA import mapping", () => {
  it("keeps only Kenyan marine/coastal, non-proposed polygons", () => {
    const { records, skipped } = mapWdpaFeatures(collection, {
      version: "WDPA_Nov2026",
    });
    expect(records.map((record) => record.sourceId)).toEqual([
      "1001",
      "1002_A",
      "1007",
    ]);
    expect(skipped).toEqual({
      not_feature: 1,
      not_country: 1,
      not_marine: 1,
      proposed: 1,
      no_id: 1,
      no_name: 0,
      invalid_geometry: 1,
    });
  });

  it("stores name, WDPA id, designation, IUCN category, version, licence and attribution", () => {
    const [marine, coastal, newer] = mapWdpaFeatures(collection, {
      version: "WDPA_Nov2026",
    }).records;
    expect(marine).toMatchObject({
      source: "wdpa",
      synthetic: false,
      wdpaId: "1001",
      name: "Synthetic marine test area",
      designation: "Marine National Park",
      designationType: "National",
      iucnCategory: "II",
      realm: "marine",
      iso3: "KEN",
      sourceVersion: "WDPA_Nov2026",
      minLatitude: -4.1,
      minLongitude: 39.7,
    });
    expect(marine.maxLongitude).toBeCloseTo(39.8, 9);
    expect(marine.licence).toMatch(/non-commercial/i);
    expect(marine.attribution).toBe(wdpaAttribution("WDPA_Nov2026"));
    expect(marine.attribution).toMatch(
      /UNEP-WCMC and IUCN \(2026\), Protected Planet/,
    );
    expect(coastal).toMatchObject({
      realm: "coastal",
      designation: "Marine National Reserve",
      wdpaParcelId: "1002_A",
    });
    expect(coastal.geometry.type).toBe("MultiPolygon");
    expect(newer).toMatchObject({ wdpaId: "1007", realm: "marine" });
  });

  it("rejects input that is not a FeatureCollection", () => {
    expect(() =>
      mapWdpaFeatures({ type: "Feature" }, { version: "WDPA_Nov2026" }),
    ).toThrow(/FeatureCollection/);
  });
});

describe("synthetic demo zone fixture", () => {
  const fixture = JSON.parse(
    readFileSync(
      resolve(
        import.meta.dirname,
        "../fixtures/protected-areas/synthetic-demo-zone.geojson",
      ),
      "utf8",
    ),
  );

  it("is flagged and named synthetic, never WDPA", () => {
    const record = mapSyntheticFeature(fixture);
    expect(record).toMatchObject({
      source: "synthetic_demo",
      synthetic: true,
      name: "Demo protected zone (synthetic)",
      wdpaId: null,
    });
    expect(record.attribution).toMatch(/not from WDPA/);
  });

  it("refuses to load an unmarked feature as synthetic", () => {
    expect(() =>
      mapSyntheticFeature({
        ...fixture,
        properties: { ...fixture.properties, synthetic: false },
      }),
    ).toThrow();
    expect(() =>
      mapSyntheticFeature({
        ...fixture,
        properties: { ...fixture.properties, name: "Mombasa Marine Park" },
      }),
    ).toThrow(/synthetic/);
  });
});
