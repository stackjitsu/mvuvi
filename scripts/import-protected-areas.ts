// Imports protected-area boundaries (docs/contracts/protected-area-alerts-v1.md).
//
//   npm run protected-areas:import -- --file <wdpa-polygons.geojson> --version WDPA_Nov2026
//   npm run protected-areas:import -- --synthetic-demo
//
// Official data: download Kenya's WDPA polygons from Protected Planet
// (https://www.protectedplanet.net/country/KEN; non-commercial use with
// attribution under the WDPA Terms of Use) and convert to GeoJSON, e.g.
//   ogr2ogr -f GeoJSON -where "ISO3 LIKE '%KEN%'" ken.geojson WDPA_..._shp-polygons.shp
// Only marine/coastal, non-proposed Polygon/MultiPolygon features for ISO3 KEN
// are kept. Never commit the downloaded dataset.
//
// --synthetic-demo loads the clearly labelled synthetic fixture zone near the
// Wokwi simulator for local demos. It is stored with synthetic = true.
//
// Options:
//   --iso3 <code>     Country filter (default KEN)
//   --dry-run         Parse and report; write nothing
//   --no-backfill     Skip recomputing alerts from stored trip events
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { Prisma } from "@/generated/prisma/client";
import { backfillTripZoneAlerts } from "@/server/application/protected-areas/detection";
import {
  mapSyntheticFeature,
  mapWdpaFeatures,
  type ProtectedAreaRecord,
} from "@/server/application/protected-areas/wdpa";

const SYNTHETIC_FIXTURE = resolve(
  import.meta.dirname,
  "../tests/fixtures/protected-areas/synthetic-demo-zone.geojson",
);

async function main() {
  const { values } = parseArgs({
    options: {
      file: { type: "string" },
      version: { type: "string" },
      iso3: { type: "string", default: "KEN" },
      "synthetic-demo": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      "no-backfill": { type: "boolean", default: false },
    },
  });
  const records: ProtectedAreaRecord[] = [];
  if (values.file) {
    if (!values.version) {
      console.error(
        "Give the WDPA release with --version (for example WDPA_Nov2026); it is stored with every area and shown in the attribution.",
      );
      process.exit(2);
    }
    const collection: unknown = JSON.parse(
      await readFile(resolve(values.file), "utf8"),
    );
    const result = mapWdpaFeatures(collection, {
      version: values.version,
      iso3: values.iso3,
    });
    console.log(
      `WDPA ${values.version}: ${result.records.length} marine/coastal areas for ${values.iso3}; skipped ${JSON.stringify(result.skipped)}`,
    );
    records.push(...result.records);
  }
  if (values["synthetic-demo"]) {
    const record = mapSyntheticFeature(
      JSON.parse(await readFile(SYNTHETIC_FIXTURE, "utf8")),
    );
    console.log(`SYNTHETIC demo zone: ${record.name}`);
    records.push(record);
  }
  if (records.length === 0) {
    console.error(
      "Nothing to import. Use --file <geojson> and/or --synthetic-demo.",
    );
    process.exit(2);
  }
  for (const record of records)
    console.log(
      `  ${record.synthetic ? "[SYNTHETIC] " : ""}${record.name} (${record.source}:${record.sourceId}) ${record.designation ?? ""} ${record.iucnCategory ?? ""}`.trimEnd(),
    );
  if (values["dry-run"]) return;

  const { prisma } = await import("@/db/client");
  try {
    for (const record of records) {
      const data = {
        ...record,
        geometry: record.geometry as unknown as Prisma.InputJsonValue,
        active: true,
        importedAt: new Date(),
      };
      await prisma.protectedArea.upsert({
        where: {
          source_sourceId: { source: record.source, sourceId: record.sourceId },
        },
        create: data,
        update: data,
      });
    }
    console.log(`Saved ${records.length} protected areas.`);
    if (!values["no-backfill"]) {
      const result = await backfillTripZoneAlerts(prisma);
      console.log(
        `Backfill: ${result.eventsScanned} fresh trip positions checked, ${result.alertsWritten} alerts written.`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((cause: unknown) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
