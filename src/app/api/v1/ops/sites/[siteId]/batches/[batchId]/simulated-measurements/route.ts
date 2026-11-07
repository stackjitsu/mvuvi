import { createHash } from "node:crypto";
import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; batchId: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, batchId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_attendant")) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing attendant access is required for this site.",
      );
    }
    if (process.env.NODE_ENV === "production") {
      return error(
        403,
        "LOCAL_SIMULATOR_DISABLED",
        "Local simulated readings are disabled in production.",
      );
    }

    const input: unknown = await request.json().catch(() => null);
    const reading = parseReading(input);
    if (!reading)
      return error(
        400,
        "INVALID_MEASUREMENT",
        "Provide a stable gross and tare measurement in kilograms.",
      );

    const batch = await prisma.landingBatch.findFirst({
      where: { id: batchId, isCurrent: true, landing: { siteId } },
      include: { landing: { select: { id: true, status: true } } },
    });
    if (!batch)
      return error(
        404,
        "BATCH_NOT_FOUND",
        "The selected batch was not found at this site.",
      );
    if (batch.landing.status !== "pending") {
      return error(
        409,
        "LANDING_LOCKED",
        "Verified landings cannot be changed by a new scale event.",
      );
    }

    const canonical = JSON.stringify(reading);
    const eventPayloadHash = createHash("sha256")
      .update(canonical)
      .digest("hex");
    if (batch.eventId) {
      if (
        batch.eventId === reading.eventId &&
        batch.eventPayloadHash === eventPayloadHash
      ) {
        return Response.json(
          {
            batchId,
            netKg: Number(batch.netKg),
            source: batch.measurementSource,
            replay: true,
          },
          { headers: privateHeaders },
        );
      }
      return error(
        409,
        "MEASUREMENT_CONFLICT",
        "This batch already has a different measurement event.",
      );
    }
    if (
      batch.grossKg !== null ||
      batch.tareKg !== null ||
      Number(batch.netKg) !== 0
    ) {
      return error(
        409,
        "BATCH_ALREADY_WEIGHTED",
        "This batch already has a weight; create a new correction instead.",
      );
    }

    const updated = await prisma.landingBatch.updateMany({
      where: {
        id: batchId,
        isCurrent: true,
        eventId: null,
        landing: { siteId, status: "pending" },
      },
      data: {
        grossKg: reading.grossKg,
        tareKg: reading.tareKg,
        netKg: reading.netKg,
        eventId: reading.eventId,
        eventPayloadHash,
        measurementSource: "simulated",
        recordedById: actor.userId,
      },
    });
    if (updated.count !== 1)
      return error(
        409,
        "MEASUREMENT_CONFLICT",
        "The batch changed while this reading was being saved.",
      );
    return Response.json(
      { batchId, netKg: reading.netKg, source: "simulated", replay: false },
      { status: 201, headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    }
    return error(
      500,
      "MEASUREMENT_SAVE_FAILED",
      "The scale reading could not be saved.",
    );
  }
}

function parseReading(value: unknown) {
  if (!isRecord(value)) return null;
  const { eventId, unit, stable, readingBasis } = value;
  const grossKg = parseKg(value.gross);
  const tareKg = parseKg(value.tare);
  if (
    typeof eventId !== "string" ||
    eventId.length < 8 ||
    eventId.length > 128 ||
    unit !== "kg" ||
    stable !== true ||
    readingBasis !== "gross_with_separate_tare" ||
    grossKg === null ||
    tareKg === null ||
    grossKg <= tareKg ||
    grossKg > 1000
  ) {
    return null;
  }
  return {
    eventId,
    unit: "kg",
    stable: true,
    readingBasis,
    grossKg,
    tareKg,
    netKg: roundKg(grossKg - tareKg),
  };
}

function parseKg(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^\d{1,4}(?:\.\d{1,3})?$/.test(value))
    return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? roundKg(parsed) : null;
}

function roundKg(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function error(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
