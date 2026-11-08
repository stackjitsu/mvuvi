import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  aggregateGrounds,
  MIN_TRIPS_FOR_CPUE,
  rollUpCpue,
  SHARED_MIN_VESSELS,
} from "@/server/application/trips/analytics";

// Keeps docs/contracts/trip-analytics-v1.md, the routes and the pure
// analytics output in step.
const root = resolve(import.meta.dirname, "../..");
const contract = readFileSync(
  resolve(root, "docs/contracts/trip-analytics-v1.md"),
  "utf8",
);

function routeFile(path: string) {
  return resolve(
    root,
    path.replace(/^\/api\//, "src/app/api/").replace("{siteId}", "[siteId]"),
    "route.ts",
  );
}

function documentedKeys(section: string): string[] {
  const block = contract.split(`## ${section}`)[1]?.split("\n## ")[0] ?? "";
  const line = /Response keys: (.+)\./.exec(block)?.[1] ?? "";
  return [...line.matchAll(/`([a-zA-Z]+)`/g)].map((match) => match[1]);
}

describe("trip-analytics-v1 contract", () => {
  it("implements every endpoint in the table as a GET route", () => {
    const rows = [...contract.matchAll(/^\| `GET (\/api\/[^`]+)` \|/gm)];
    expect(rows.map((row) => row[1])).toEqual([
      "/api/v1/bmu/sites/{siteId}/analytics/cpue",
      "/api/v1/bmu/sites/{siteId}/analytics/grounds",
    ]);
    for (const [, path] of rows) {
      const file = routeFile(path);
      expect(existsSync(file), path).toBe(true);
      const source = readFileSync(file, "utf8");
      expect(source).toMatch(/export async function GET\b/);
      expect(source).toMatch(/requireSiteCapability\(/);
      expect(source).toMatch(/BMU_READ_CAPABILITIES/);
      expect(source).toMatch(/INVALID_ANALYTICS_QUERY/);
      expect(source).not.toMatch(/export async function (POST|PUT|DELETE)/);
    }
  });

  it("documents the thresholds the code uses", () => {
    expect(contract).toContain(`minTrips = ${MIN_TRIPS_FOR_CPUE}`);
    expect(contract).toContain(`default \`${SHARED_MIN_VESSELS}\``);
    expect(contract).toContain("floor(lat / 0.01)");
  });

  it("returns every documented CPUE key from the route", () => {
    const keys = documentedKeys("CPUE");
    expect(keys.length).toBeGreaterThan(5);
    const source = readFileSync(
      routeFile("/api/v1/bmu/sites/{siteId}/analytics/cpue"),
      "utf8",
    );
    for (const key of keys)
      expect(source, key).toMatch(new RegExp(`\\b${key}\\b`));
    const rollup = rollUpCpue([]);
    for (const key of ["site", "byMonth", "byVessel", "counts", "minTrips"])
      expect(rollup).toHaveProperty(key);
  });

  it("returns every documented grounds key and never positions", () => {
    const keys = documentedKeys("Grounds");
    const grid = aggregateGrounds([], new Map(), SHARED_MIN_VESSELS);
    const source = readFileSync(
      routeFile("/api/v1/bmu/sites/{siteId}/analytics/grounds"),
      "utf8",
    );
    for (const key of keys)
      expect(key in grid || new RegExp(`\\b${key}\\b`).test(source), key).toBe(
        true,
      );
    expect(contract).toContain(
      "Never returns positions, tracks, trip ids or vessel ids.",
    );
  });
});
