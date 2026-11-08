import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  droneEnglish,
  droneSwahili,
} from "@/features/environment/drone-messages";
import { localeMessages } from "@/features/locale/messages";
import { formatRecordNumber } from "@/lib/record-number";
import { WASTE_CATEGORIES } from "@/server/application/drone/counts";
import { CELL_SIZE_DEG } from "@/server/application/drone/hotspots";
import {
  DEFAULT_TILE_COLUMNS,
  DEFAULT_TILE_ROWS,
  NADIR_PITCH_MAX_DEG,
  NADIR_PITCH_MIN_DEG,
} from "@/server/application/drone/area";

// Keeps docs/contracts/drone-waste-surveys-v1.md, the Prisma schema, the
// migration, the routes and the UI wording in step.
const root = resolve(import.meta.dirname, "../..");
const contract = readFileSync(
  resolve(root, "docs/contracts/drone-waste-surveys-v1.md"),
  "utf8",
);
const schema = readFileSync(resolve(root, "prisma/schema.prisma"), "utf8");
const base = "src/app/api/v1/ops/sites/[siteId]/drone";

function routeFile(path: string) {
  const relative = path
    .replace(/\?.*$/, "")
    .replace(/^routes\/\{id\}/, "routes/[routeId]")
    .replace(/^flights\/\{id\}/, "flights/[flightId]")
    .replace("{imageId}", "[imageId]")
    .replace("{tileId}", "[tileId]");
  return resolve(root, base, relative, "route.ts");
}

function modelBlock(name: string) {
  const match = new RegExp(`model ${name} \\{([\\s\\S]*?)\\n\\}`).exec(schema);
  if (!match) throw new Error(`model ${name} missing`);
  return match[1];
}

describe("drone-waste-surveys-v1 contract", () => {
  it("implements every endpoint in the contract table with its methods", () => {
    const section = contract.slice(
      contract.indexOf("## Endpoints"),
      contract.indexOf("## UI"),
    );
    const endpoints = [
      ...section.matchAll(/`((?:GET|POST)(?:\/POST)?) ([^`\s]+)`/g),
    ];
    expect(endpoints.length).toBe(14);
    for (const [, methods, path] of endpoints) {
      const file = routeFile(path);
      expect(existsSync(file), path).toBe(true);
      const source = readFileSync(file, "utf8");
      for (const method of methods.split("/"))
        expect(source, `${method} ${path}`).toMatch(
          new RegExp(`export async function ${method}\\b`),
        );
    }
  });

  it("has every record and key field from the contract in the schema", () => {
    const records: Record<string, string[]> = {
      DroneRoute: [
        "siteId",
        "name",
        "description",
        "path",
        "altitudeM",
        "frontOverlapPct",
        "sideOverlapPct",
        "cameraPresetId",
        "createdById",
        "active",
        "revision",
      ],
      DroneCameraPreset: [
        "label",
        "sensorWidthMm",
        "sensorHeightMm",
        "focalLengthMm",
        "imageWidthPx",
        "imageHeightPx",
        "source",
      ],
      DroneFlight: [
        "recordNumber",
        "siteId",
        "routeId",
        "routeRevision",
        "cameraPresetId",
        "flownAt",
        "pilotName",
        "permitReference",
        "weatherNote",
        "status",
        "uploadedById",
        "idempotencyKey",
        "requestHash",
      ],
      DroneImage: [
        "flightId",
        "storageKey",
        "sha256",
        "mediaType",
        "bytes",
        "widthPx",
        "heightPx",
        "capturedAt",
        "latitude",
        "longitude",
        "relativeAltitudeM",
        "gimbalPitchDeg",
        "yawDeg",
        "metadataSource",
        "footprintSqm",
        "gsdCmPerPx",
      ],
      DroneTile: [
        "imageId",
        "row",
        "col",
        "x",
        "y",
        "widthPx",
        "heightPx",
        "areaSqm",
      ],
      TileCount: [
        "tileId",
        "countedById",
        "round",
        "categories",
        "points",
        "noWaste",
        "unusable",
        "unusableReason",
        "createdAt",
      ],
      EnvironmentalReferral: ["surveyId", "flightId", "hotspotCellKey"],
    };
    for (const [model, fields] of Object.entries(records)) {
      const block = modelBlock(model);
      for (const field of fields)
        expect(block, `${model}.${field}`).toMatch(
          new RegExp(`\\n\\s+${field}\\s`),
        );
    }
    expect(modelBlock("DroneImage")).toMatch(/storageKey\s+String\s+@unique/);
    expect(modelBlock("DroneImage")).toContain("@@unique([flightId, sha256])");
    expect(modelBlock("EnvironmentalReferral")).toMatch(/surveyId\s+String\?/);
  });

  it("migrates additively with a one-source CHECK on referrals and seeded presets", () => {
    const dir = resolve(root, "prisma/migrations");
    const name = readdirSync(dir).find((entry) =>
      entry.endsWith("_drone_waste_surveys"),
    );
    expect(name).toBeDefined();
    const sql = readFileSync(
      resolve(dir, name as string, "migration.sql"),
      "utf8",
    );
    expect(sql).toContain('ALTER COLUMN "surveyId" DROP NOT NULL');
    expect(sql).toMatch(/environmental_referral_one_source_check/);
    expect(sql).toMatch(
      /"surveyId" IS NOT NULL AND "flightId" IS NULL AND "hotspotCellKey" IS NULL/,
    );
    expect(sql).toMatch(/INSERT INTO "drone_camera_preset"/);
    expect(sql).toMatch(/'manufacturer_spec'/);
    expect(sql).not.toMatch(/DROP TABLE|DROP COLUMN/);
  });

  it("uses the contract's numbers", () => {
    expect(CELL_SIZE_DEG).toBe(0.0005);
    expect([DEFAULT_TILE_COLUMNS, DEFAULT_TILE_ROWS]).toEqual([4, 3]);
    expect([NADIR_PITCH_MIN_DEG, NADIR_PITCH_MAX_DEG]).toEqual([-90, -80]);
    expect(
      readFileSync(
        resolve(root, "src/server/application/drone/multipart.ts"),
        "utf8",
      ),
    ).toContain("MAX_DRONE_IMAGE_BYTES = 25 * 1024 * 1024;");
    expect([...WASTE_CATEGORIES]).toEqual([
      "plastic_bottle",
      "plastic_bag",
      "fishing_gear",
      "foam",
      "other",
    ]);
    expect(formatRecordNumber("flight", 12, "2026-11-01T00:00:00Z")).toBe(
      "FLT-2026-00012",
    );
  });

  it("registers English and Kiswahili strings and keeps the wording rules", () => {
    for (const key of Object.keys(droneEnglish) as Array<
      keyof typeof droneEnglish
    >) {
      expect(localeMessages.en[key]).toBe(droneEnglish[key]);
      expect(localeMessages.sw[key]).toBe(droneSwahili[key]);
      expect(droneSwahili[key].trim().length, key).toBeGreaterThan(0);
    }
    const sources = [
      "src/features/environment/drone-messages.ts",
      "src/features/environment/drone-surveys.tsx",
      "src/features/environment/drone-counting.tsx",
      "src/features/environment/drone-hotspots.tsx",
      `${base}/flights/[flightId]/referral/route.ts`,
    ].map((file) => readFileSync(resolve(root, file), "utf8"));
    for (const source of sources) {
      expect(source).not.toMatch(
        /pollution source|polluter|caused by|responsible party/i,
      );
      expect(source).not.toMatch(
        /has been notified|authority (was|has been) (notified|informed)/i,
      );
    }
    expect(droneEnglish).toHaveProperty("Waste counted in this area");
    expect(Object.keys(droneEnglish).join(" ")).toMatch(/KCAA/);
    expect(Object.keys(droneEnglish).join(" ")).toMatch(/KWS/);
  });

  it("does not call the ML service from drone code", () => {
    const files = [
      ...readdirSync(resolve(root, "src/server/application/drone")).map(
        (file) => `src/server/application/drone/${file}`,
      ),
    ];
    for (const file of files) {
      const source = readFileSync(resolve(root, file), "utf8");
      expect(source, file).not.toMatch(/ml-adapter|classify\(/);
    }
  });
});
