import {
  parseAreaGeometry,
  type AreaGeometry,
  type BoundingBox,
} from "./geometry";

// Maps WDPA (Protected Planet) GeoJSON features to ProtectedArea records
// (docs/contracts/protected-area-alerts-v1.md). Pure: no I/O. Accepts the
// classic WDPA attribute names (WDPAID, WDPA_PID, MARINE, ISO3, PARENT_ISO3)
// and the newer ones (SITE_ID, SITE_PID, REALM, PRNT_ISO3) where they differ.

export const WDPA_LICENCE =
  "WDPA Terms of Use: non-commercial use with attribution; commercial use requires permission from UNEP-WCMC.";

export const SYNTHETIC_LICENCE =
  "Synthetic test geometry made for Mvuvi tests and the local demo. Not a real protected-area boundary.";

export function wdpaAttribution(version: string): string {
  const year = /(\d{4})/.exec(version)?.[1] ?? "n.d.";
  return `UNEP-WCMC and IUCN (${year}), Protected Planet: The World Database on Protected Areas (WDPA), ${version}, Cambridge, UK: UNEP-WCMC and IUCN. Available at: www.protectedplanet.net.`;
}

export type ProtectedAreaRecord = {
  source: "wdpa" | "synthetic_demo";
  sourceId: string;
  wdpaId: string | null;
  wdpaParcelId: string | null;
  name: string;
  designation: string | null;
  designationType: string | null;
  iucnCategory: string | null;
  realm: "marine" | "coastal" | null;
  iso3: string;
  status: string | null;
  sourceVersion: string;
  licence: string;
  attribution: string;
  synthetic: boolean;
  geometry: AreaGeometry;
} & BoundingBox;

export type SkipReason =
  | "not_feature"
  | "not_country"
  | "not_marine"
  | "proposed"
  | "no_id"
  | "no_name"
  | "invalid_geometry";

export type WdpaImportResult = {
  records: ProtectedAreaRecord[];
  skipped: Record<SkipReason, number>;
};

type Properties = Record<string, unknown>;

function text(properties: Properties, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === "number" && Number.isFinite(value))
      return String(value);
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return null;
}

function countryCodes(properties: Properties): string[] {
  return [
    text(properties, "ISO3"),
    text(properties, "PARENT_ISO3", "PARENT_ISO", "PRNT_ISO3"),
  ]
    .filter((value): value is string => value !== null)
    .flatMap((value) => value.split(/[;,\s]+/))
    .map((value) => value.toUpperCase())
    .filter(Boolean);
}

/** WDPA MARINE: 0 terrestrial, 1 coastal, 2 marine; or REALM by name. */
export function wdpaRealm(properties: Properties): "marine" | "coastal" | null {
  const marine = text(properties, "MARINE");
  if (marine === "2") return "marine";
  if (marine === "1") return "coastal";
  const realm = text(properties, "REALM")?.toLowerCase();
  if (realm === "marine") return "marine";
  if (realm === "coastal") return "coastal";
  return null;
}

function emptySkips(): Record<SkipReason, number> {
  return {
    not_feature: 0,
    not_country: 0,
    not_marine: 0,
    proposed: 0,
    no_id: 0,
    no_name: 0,
    invalid_geometry: 0,
  };
}

/**
 * Keeps marine/coastal Polygon/MultiPolygon features for one country (ISO3,
 * default KEN) that are not merely proposed. Every kept record carries the
 * WDPA version, licence and attribution.
 */
export function mapWdpaFeatures(
  collection: unknown,
  options: { version: string; iso3?: string },
): WdpaImportResult {
  const iso3 = (options.iso3 ?? "KEN").toUpperCase();
  const skipped = emptySkips();
  const records: ProtectedAreaRecord[] = [];
  const features =
    typeof collection === "object" &&
    collection !== null &&
    (collection as { type?: unknown }).type === "FeatureCollection" &&
    Array.isArray((collection as { features?: unknown }).features)
      ? ((collection as { features: unknown[] }).features ?? [])
      : null;
  if (!features)
    throw new Error("Expected a GeoJSON FeatureCollection of WDPA polygons.");
  const attribution = wdpaAttribution(options.version);
  for (const feature of features) {
    if (
      typeof feature !== "object" ||
      feature === null ||
      (feature as { type?: unknown }).type !== "Feature"
    ) {
      skipped.not_feature += 1;
      continue;
    }
    const properties = ((feature as { properties?: unknown }).properties ??
      {}) as Properties;
    if (!countryCodes(properties).includes(iso3)) {
      skipped.not_country += 1;
      continue;
    }
    const realm = wdpaRealm(properties);
    if (!realm) {
      skipped.not_marine += 1;
      continue;
    }
    const status = text(properties, "STATUS");
    if (status?.toLowerCase() === "proposed") {
      skipped.proposed += 1;
      continue;
    }
    const wdpaId = text(properties, "WDPAID", "SITE_ID");
    const wdpaParcelId = text(properties, "WDPA_PID", "SITE_PID");
    const sourceId = wdpaParcelId ?? wdpaId;
    if (!sourceId) {
      skipped.no_id += 1;
      continue;
    }
    const name = text(properties, "NAME", "NAME_ENG", "ORIG_NAME");
    if (!name) {
      skipped.no_name += 1;
      continue;
    }
    const parsed = parseAreaGeometry(
      (feature as { geometry?: unknown }).geometry,
    );
    if (!parsed.ok) {
      skipped.invalid_geometry += 1;
      continue;
    }
    records.push({
      source: "wdpa",
      sourceId,
      wdpaId,
      wdpaParcelId,
      name,
      designation: text(properties, "DESIG_ENG", "DESIG"),
      designationType: text(properties, "DESIG_TYPE"),
      iucnCategory: text(properties, "IUCN_CAT"),
      realm,
      iso3,
      status,
      sourceVersion: options.version,
      licence: WDPA_LICENCE,
      attribution,
      synthetic: false,
      geometry: parsed.geometry,
      ...parsed.bbox,
    });
  }
  return { records, skipped };
}

/**
 * The clearly labelled synthetic demo zone. The fixture is a Feature with
 * `properties.synthetic === true`; anything else is rejected so a real
 * boundary cannot be loaded as "synthetic" or vice versa.
 */
export function mapSyntheticFeature(feature: unknown): ProtectedAreaRecord {
  const value = feature as {
    type?: unknown;
    properties?: Properties;
    geometry?: unknown;
  };
  const properties = value?.properties ?? {};
  if (value?.type !== "Feature" || properties.synthetic !== true)
    throw new Error(
      "The synthetic fixture must be a Feature marked synthetic.",
    );
  const id = text(properties, "id");
  const name = text(properties, "name");
  if (!id || !name || !/\(synthetic\)/i.test(name))
    throw new Error(
      'The synthetic fixture needs an id and a name ending in "(synthetic)".',
    );
  const parsed = parseAreaGeometry(value.geometry);
  if (!parsed.ok) throw new Error(parsed.message);
  return {
    source: "synthetic_demo",
    sourceId: id,
    wdpaId: null,
    wdpaParcelId: null,
    name,
    designation: "Synthetic demo zone",
    designationType: null,
    iucnCategory: null,
    realm: "marine",
    iso3: "KEN",
    status: null,
    sourceVersion: text(properties, "version") ?? "fixture-v1",
    licence: SYNTHETIC_LICENCE,
    attribution: "Synthetic — made for Mvuvi tests; not from WDPA.",
    synthetic: true,
    geometry: parsed.geometry,
    ...parsed.bbox,
  };
}
