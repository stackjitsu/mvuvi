import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseTrackerEvent } from "@/server/application/trips/tracker-event";

// Keeps docs/contracts/vessel-trips-v1.md, the Prisma schema and the routes in
// step. Analytics (B) and protected-area alerts (C) read these tables.
const root = resolve(import.meta.dirname, "../..");
const contract = readFileSync(
  resolve(root, "docs/contracts/vessel-trips-v1.md"),
  "utf8",
);
const schema = readFileSync(resolve(root, "prisma/schema.prisma"), "utf8");

function routeFile(path: string) {
  const relative = path
    .replace(/^\/api\//, "src/app/api/")
    .replace("{siteId}", "[siteId]")
    .replace("{vesselId}", "[vesselId]")
    .replace("{tripId}", "[tripId]")
    .replace("{incidentId}", "[incidentId]");
  return resolve(root, relative, "route.ts");
}

function modelBlock(name: string) {
  const match = new RegExp(`model ${name} \\{([\\s\\S]*?)\\n\\}`).exec(schema);
  if (!match) throw new Error(`model ${name} missing`);
  return match[1];
}

describe("vessel-trips-v1 contract", () => {
  it("implements every endpoint in the contract table with its methods", () => {
    const rows = [
      ...contract.matchAll(
        /^\| `((?:GET|POST)(?:\/POST)?) (\/api\/[^`]+)` \|/gm,
      ),
    ];
    expect(rows.length).toBe(8);
    for (const [, methods, path] of rows) {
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
      Vessel: [
        "homeSiteId",
        "label",
        "registrationRef",
        "vesselType",
        "ownerParticipantId",
        "active",
      ],
      TrackerDevice: [
        "deviceId",
        "vesselId",
        "credentialHash",
        "source",
        "active",
        "pairedAt",
      ],
      Trip: [
        "recordNumber",
        "vesselId",
        "siteId",
        "status",
        "dispatchedAt",
        "expectedReturnAt",
        "returnedAt",
        "landingId",
        "crewSize",
        "gearType",
        "gearCount",
        "dispatchedById",
        "closedById",
        "idempotencyKey",
        "requestHash",
      ],
      TrackerEvent: [
        "tripId",
        "deviceId",
        "eventId",
        "kind",
        "capturedAt",
        "receivedAt",
        "latitude",
        "longitude",
        "fixCapturedAt",
        "positionAgeAtReceiptMs",
        "currentFix",
        "sosActive",
        "incidentId",
        "payload",
        "payloadSha256",
      ],
      TripSosIncident: [
        "tripId",
        "vesselId",
        "incidentId",
        "openedAt",
        "lastEventAt",
        "lastLatitude",
        "lastLongitude",
        "lastPositionAgeMs",
        "acknowledgedAt",
        "acknowledgedById",
        "cancelledAt",
        "state",
      ],
    };
    for (const [model, fields] of Object.entries(records)) {
      expect(contract).toContain(`\`${model}\``);
      const block = modelBlock(model);
      for (const field of fields)
        expect(block, `${model}.${field}`).toMatch(
          new RegExp(`\\n  ${field}\\s`),
        );
    }
    expect(modelBlock("Trip")).toMatch(
      /recordNumber\s+Int\s+@unique @default\(autoincrement\(\)\)/,
    );
    expect(modelBlock("Trip")).toMatch(/landingId\s+String\?\s+@unique/);
    expect(modelBlock("TrackerEvent")).toContain(
      "@@unique([deviceId, eventId])",
    );
    expect(modelBlock("TripSosIncident")).toContain(
      "@@unique([deviceId, incidentId])",
    );
  });

  it("enforces one open trip per vessel in the migration", () => {
    const migration = readFileSync(
      resolve(
        root,
        "prisma/migrations/20261108100000_vessel_trips/migration.sql",
      ),
      "utf8",
    );
    expect(migration).toMatch(
      /CREATE UNIQUE INDEX "trip_one_open_per_vessel" ON "trip"\("vesselId"\) WHERE "status" = 'dispatched'/,
    );
  });

  it("uses the contract error codes", () => {
    const sources = [
      "src/app/api/v1/bmu/sites/[siteId]/trips/route.ts",
      "src/server/application/trips/http.ts",
      "src/server/application/trips/ingest.ts",
    ]
      .map((path) => readFileSync(resolve(root, path), "utf8"))
      .join("\n");
    for (const code of [
      "TRIP_ALREADY_OPEN",
      "IDEMPOTENCY_CONFLICT",
      "DEVICE_MISMATCH",
      "EVENT_CONFLICT",
    ]) {
      expect(contract).toContain(code);
      expect(sources).toContain(`"${code}"`);
    }
  });

  it("accepts the committed firmware fixture named by the contract", () => {
    const path =
      /`(integrations\/iot\/wokwi-gps\/fixtures\/[^`]+\.jsonl)`/.exec(
        contract,
      )?.[1];
    expect(path).toBeDefined();
    const lines = readFileSync(resolve(root, path!), "utf8")
      .split(/\r?\n/)
      .filter(Boolean);
    const kinds = new Set<string>();
    for (const line of lines) {
      const result = parseTrackerEvent(JSON.parse(line));
      expect(result.ok, line).toBe(true);
      if (result.ok) kinds.add(result.event.kind);
    }
    expect([...kinds].sort()).toEqual(["position", "sos", "sos_cancelled"]);
  });
});
