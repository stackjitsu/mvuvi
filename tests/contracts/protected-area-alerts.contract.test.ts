import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  zoneAlertEnglish,
  zoneAlertSwahili,
} from "@/features/protected-areas/zone-alert-messages";
import { pointInGeometry } from "@/server/application/protected-areas/geometry";
import { mapSyntheticFeature } from "@/server/application/protected-areas/wdpa";

// Keeps docs/contracts/protected-area-alerts-v1.md, the schema, migration,
// routes and UI wording in step.
const root = resolve(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
const contract = read("docs/contracts/protected-area-alerts-v1.md");
const schema = read("prisma/schema.prisma");

function modelBlock(name: string) {
  const match = new RegExp(`model ${name} \\{([\\s\\S]*?)\\n\\}`).exec(schema);
  if (!match) throw new Error(`model ${name} missing`);
  return match[1];
}

function routeFile(path: string) {
  return resolve(
    root,
    path
      .replace(/^\/api\//, "src/app/api/")
      .replace("{siteId}", "[siteId]")
      .replace("{tripId}", "[tripId]")
      .replace("{alertId}", "[alertId]"),
    "route.ts",
  );
}

// Claims the UI must never make (contract: "What the UI may and may not claim").
const FORBIDDEN =
  /illegal|unlawful|violat|offen[cs]e|\bfined?\b|penalt|poach|enforce|\bKWS\b|\bKeFS\b|Kenya Wildlife|arrest|report(ed)? to/i;

describe("protected-area-alerts-v1 contract", () => {
  it("implements every endpoint in the contract table", () => {
    const rows = [
      ...contract.matchAll(/^\| `(GET|POST) (\/api\/[^`]+)`\s+\|/gm),
    ];
    expect(rows.length).toBe(3);
    for (const [, method, path] of rows) {
      const file = routeFile(path);
      expect(existsSync(file), path).toBe(true);
      expect(readFileSync(file, "utf8"), `${method} ${path}`).toMatch(
        new RegExp(`export async function ${method}\\b`),
      );
    }
  });

  it("has the contract records and fields in the schema", () => {
    const area = modelBlock("ProtectedArea");
    for (const field of [
      "name",
      "wdpaId",
      "designation",
      "iucnCategory",
      "source",
      "sourceVersion",
      "licence",
      "attribution",
      "synthetic",
      "geometry",
      "minLatitude",
      "maxLatitude",
      "minLongitude",
      "maxLongitude",
    ])
      expect(area, `ProtectedArea.${field}`).toMatch(
        new RegExp(`\\n\\s+${field}\\s`),
      );
    expect(area).toMatch(/geometry\s+Json/);
    const alert = modelBlock("TripZoneAlert");
    for (const field of [
      "tripId",
      "protectedAreaId",
      "firstEventId",
      "firstCapturedAt",
      "lastCapturedAt",
      "pointCount",
      "state",
      "acknowledgedById",
      "acknowledgedAt",
      "reason",
    ])
      expect(alert, `TripZoneAlert.${field}`).toMatch(
        new RegExp(`\\n\\s+${field}\\s`),
      );
    expect(alert).toMatch(/@@unique\(\[tripId, protectedAreaId\]\)/);
  });

  it("adds one additive migration with the state and synthetic checks", () => {
    const dirs = readdirSync(resolve(root, "prisma/migrations")).filter(
      (name) => name.endsWith("_protected_area_alerts"),
    );
    expect(dirs).toHaveLength(1);
    const sql = read(`prisma/migrations/${dirs[0]}/migration.sql`);
    expect(sql).not.toMatch(/\b(DROP|ALTER TABLE "(trip|tracker_event)")\b/);
    expect(sql).not.toMatch(/CREATE EXTENSION/i);
    for (const state of ["open", "acknowledged", "dismissed_with_reason"])
      expect(sql).toContain(`'${state}'`);
    expect(sql).toContain(`"synthetic" = ("source" = 'synthetic_demo')`);
    expect(sql).toMatch(/trip_zone_alert_tripId_protectedAreaId_key/);
  });

  it("uses only the allowed wording in both languages", () => {
    expect(zoneAlertEnglish["Reported positions inside {area}"]).toBe(
      "Reported positions inside {area}",
    );
    for (const [key, value] of Object.entries(zoneAlertEnglish)) {
      // "does not send this to anyone" style negations are allowed; claims are not.
      expect(value, key).not.toMatch(FORBIDDEN);
      expect(
        zoneAlertSwahili[key as keyof typeof zoneAlertSwahili],
        key,
      ).toBeTruthy();
    }
    for (const value of Object.values(zoneAlertSwahili))
      expect(value).not.toMatch(/haramu|kinyume cha sheria|KWS|KeFS/i);
    for (const file of [
      "src/features/protected-areas/zone-alerts.tsx",
      "src/features/protected-areas/zone-alert-map.tsx",
    ])
      // Code comments may name what the UI must not claim; rendered text may not.
      expect(
        read(file)
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/^\s*\/\/.*$/gm, ""),
      ).not.toMatch(FORBIDDEN);
  });

  it("ships a synthetic demo zone around the simulator position, labelled synthetic", () => {
    const zone = mapSyntheticFeature(
      JSON.parse(
        read("tests/fixtures/protected-areas/synthetic-demo-zone.geojson"),
      ),
    );
    expect(zone.synthetic).toBe(true);
    expect(zone.name).toMatch(/\(synthetic\)$/);
    const first = JSON.parse(
      read(
        "integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl",
      ).split(/\r?\n/)[0],
    ).event.lastPosition;
    expect(
      pointInGeometry(zone.geometry, first.latitude, first.longitude),
    ).toBe(true);
    expect(read("src/features/protected-areas/zone-alerts.tsx")).toContain(
      't("Synthetic")',
    );
  });

  it("never commits a WDPA dataset", () => {
    const tracked = readdirSync(
      resolve(root, "tests/fixtures/protected-areas"),
    );
    expect(tracked).toEqual(["synthetic-demo-zone.geojson"]);
  });
});
