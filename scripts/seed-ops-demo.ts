/**
 * Seeds demo reports so the development ops console has live pipeline work to
 * show. It uses the real submission path (photo storage, report row, queued
 * classification job) so the worker behaves exactly as it does for reporters.
 *
 * Usage:
 *   npm run ops:seed -- --image <photo> [--count 3] [--email ops-demo@localhost]
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import { detectPhotoMediaType } from "@/server/application/reports/photo-signature";
import { PrismaReportRepository } from "@/server/application/reports/repository";
import { ReportService } from "@/server/application/reports/service";

const DEMO_LATITUDE = -4.0435;
const DEMO_LONGITUDE = 39.6682;

function argValue(name: string): string | null {
  const index = process.argv.indexOf(`--${name}`);
  if (index < 0) return null;
  return process.argv[index + 1] ?? null;
}

const imageArgument = argValue("image") ?? process.env.OPS_DEMO_IMAGE ?? null;
const count = Number(argValue("count") ?? "3");
const email = argValue("email") ?? "ops-demo@localhost";

if (!imageArgument) {
  console.error(
    "ops.seed.no_image\nProvide a photo with --image <path> or the OPS_DEMO_IMAGE environment variable.",
  );
  process.exit(1);
}

const imagePath = resolve(imageArgument);
const bytes = new Uint8Array(await readFile(imagePath));
const mediaType = detectPhotoMediaType(bytes);

if (!mediaType) {
  console.error(
    "ops.seed.unsupported_image\nThe demo photo must be a JPEG, PNG, or WebP image.",
  );
  process.exit(1);
}

if (!Number.isFinite(count) || count < 1) {
  console.error("ops.seed.invalid_count\n--count must be a positive number.");
  process.exit(1);
}

const { prisma } = await import("@/db/client");

const user = await prisma.user.upsert({
  where: { email },
  update: {},
  create: {
    id: randomUUID(),
    name: "Ops demo reporter",
    email,
    emailVerified: true,
    role: "reporter",
  },
});

const service = new ReportService(
  new PrismaReportRepository(),
  getRuntimePhotoStorage(),
);

const seeded: string[] = [];

for (let index = 0; index < count; index += 1) {
  const result = await service.submit(user.id, {
    report: {
      observedAt: new Date(Date.now() - index * 60_000),
      latitude: DEMO_LATITUDE + index * 0.0005,
      longitude: DEMO_LONGITUDE + index * 0.0005,
      locationSource: "manual_entry",
      locationAccuracyMeters: null,
      description: `Ops console demo report ${index + 1}`,
    },
    photo: { bytes, mediaType },
    idempotencyKey: randomUUID(),
  });

  seeded.push(result.report.id);
  console.info(
    `ops.seed.report id=${result.report.id} status=${result.report.classification.status}`,
  );
}

await prisma.$disconnect();

console.info(
  `ops.seed.done reporter=${email} reports=${seeded.length}\n` +
    "Next: start the worker (npm run worker) and open the ops console at /ops.",
);
