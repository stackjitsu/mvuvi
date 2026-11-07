import { createHash } from "node:crypto";
import { prisma } from "@/db/client";
import { parseWokwiBinTelemetry } from "@/server/application/ops/bin-telemetry";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
const MAX_EVENT_BYTES = 16 * 1024;
type RouteContext = { params: Promise<{ siteId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    if (!(await hasEnvironmentAccess(siteId, actor.userId))) {
      return fail(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental access is required for this site.",
      );
    }
    const items = await prisma.wasteBinTelemetry.findMany({
      where: { siteId },
      orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
      take: 30,
      select: {
        id: true,
        source: true,
        deviceId: true,
        assetRef: true,
        eventId: true,
        sequence: true,
        sensorType: true,
        distanceCm: true,
        fillPercent: true,
        quality: true,
        calibration: true,
        payloadSha256: true,
        capturedAt: true,
        receivedAt: true,
      },
    });
    return Response.json({ items }, { headers });
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError)
      return fail(cause.status, "AUTHENTICATION_REQUIRED", cause.message);
    return fail(
      500,
      "BIN_TELEMETRY_LIST_FAILED",
      "Bin readings could not be loaded.",
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("environment_operator")) {
      return fail(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental operator access is required for this site.",
      );
    }
    if (process.env.NODE_ENV === "production") {
      return fail(
        403,
        "SIMULATOR_DISABLED",
        "Wokwi telemetry import is disabled in production.",
      );
    }

    const text = await request.text();
    if (
      text.length === 0 ||
      new TextEncoder().encode(text).byteLength > MAX_EVENT_BYTES
    ) {
      return fail(
        413,
        "EVENT_TOO_LARGE",
        "Provide one Wokwi event smaller than 16 KiB.",
      );
    }
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return fail(
        400,
        "INVALID_JSON",
        "Paste one valid Wokwi telemetry JSON event.",
      );
    }
    const event = parseWokwiBinTelemetry(raw);
    if (!event) {
      return fail(
        400,
        "INVALID_WOKWI_EVENT",
        "The event does not match the synthetic bin telemetry contract.",
      );
    }

    const canonical = JSON.stringify(event);
    const payloadSha256 = createHash("sha256").update(canonical).digest("hex");
    const where = {
      siteId_deviceId_eventId: {
        siteId,
        deviceId: event.deviceId,
        eventId: event.eventId,
      },
    };
    const previous = await prisma.wasteBinTelemetry.findUnique({
      where,
      select: { id: true, payloadSha256: true, receivedAt: true },
    });
    if (previous) {
      if (previous.payloadSha256 !== payloadSha256)
        return fail(
          409,
          "EVENT_ID_CONFLICT",
          "This event ID was already used for different telemetry.",
        );
      return Response.json({ item: previous, replay: true }, { headers });
    }

    const measurement = event.measurement;
    try {
      const item = await prisma.wasteBinTelemetry.create({
        data: {
          siteId,
          recordedById: actor.userId,
          source: "wokwi_simulated",
          deviceId: event.deviceId,
          assetRef: event.assetRef,
          eventId: event.eventId,
          sequence: event.sequence,
          sensorType: measurement.sensorType,
          distanceCm: measurement.distanceCm,
          fillPercent: measurement.fillPercent,
          quality: measurement.quality,
          calibration: event.calibration,
          payload: JSON.parse(canonical),
          payloadSha256,
          capturedAt: null,
        },
        select: {
          id: true,
          source: true,
          deviceId: true,
          assetRef: true,
          eventId: true,
          sequence: true,
          sensorType: true,
          distanceCm: true,
          fillPercent: true,
          quality: true,
          calibration: true,
          payloadSha256: true,
          capturedAt: true,
          receivedAt: true,
        },
      });
      return Response.json({ item, replay: false }, { status: 201, headers });
    } catch (cause) {
      if (!isUniqueConflict(cause)) throw cause;
      const replay = await prisma.wasteBinTelemetry.findUnique({
        where,
        select: { id: true, payloadSha256: true, receivedAt: true },
      });
      if (replay?.payloadSha256 === payloadSha256)
        return Response.json({ item: replay, replay: true }, { headers });
      if (replay)
        return fail(
          409,
          "EVENT_ID_CONFLICT",
          "This event ID was already used for different telemetry.",
        );
      throw cause;
    }
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError)
      return fail(cause.status, "AUTHENTICATION_REQUIRED", cause.message);
    if (isUniqueConflict(cause)) {
      return fail(
        409,
        "EVENT_ID_CONFLICT",
        "This event ID was already recorded; reload readings before retrying.",
      );
    }
    return fail(
      500,
      "BIN_TELEMETRY_SAVE_FAILED",
      "The Wokwi event could not be saved.",
    );
  }
}

async function hasEnvironmentAccess(siteId: string, userId: string) {
  const assignment = await prisma.siteAssignment.findUnique({
    where: { siteId_userId: { siteId, userId } },
    select: { capabilities: true },
  });
  return Boolean(
    assignment?.capabilities.some((capability) =>
      ["environment_operator", "environment_reviewer"].includes(capability),
    ),
  );
}

function isUniqueConflict(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "P2002"
  );
}

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
