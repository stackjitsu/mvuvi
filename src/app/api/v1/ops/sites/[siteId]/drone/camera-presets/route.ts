import { prisma } from "@/db/client";
import {
  DroneApiError,
  ENV_OPERATOR_CAPABILITIES,
  ENV_READ_CAPABILITIES,
  idempotencyConflict,
  json,
  readJsonBody,
  requestHash,
  requireIdempotencyKey,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { parsePresetInput } from "@/server/application/drone/inputs";
import { presentPreset } from "@/server/application/drone/presenters";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

// Camera presets are shared reference data: seeded manufacturer specs plus
// presets entered by operators (source user_entered).
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "PRESETS_UNAVAILABLE",
      message: "Camera presets could not be loaded.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const presets = await prisma.droneCameraPreset.findMany({
        orderBy: [{ source: "asc" }, { label: "asc" }],
        take: 200,
      });
      return json({ items: presets.map(presentPreset) });
    },
  );
}

export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "PRESET_SAVE_FAILED",
      message: "The camera preset could not be saved.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_OPERATOR_CAPABILITIES,
        "Environmental operator access is required for this site.",
      );
      const key = requireIdempotencyKey(request);
      const input = parsePresetInput(await readJsonBody(request));
      if (!input)
        throw new DroneApiError(
          400,
          "INVALID_PRESET",
          "Enter the sensor size (mm), focal length (mm) and image size (px) for the camera.",
        );
      // Presets carry no idempotency column; the key is folded into a
      // deterministic id so a retry returns the same preset.
      const id = `user-${requestHash(`preset:${actor.userId}`, key).slice(0, 32)}`;
      const existing = await prisma.droneCameraPreset.findUnique({
        where: { id },
      });
      if (existing) {
        if (
          existing.sourceNote !== (input.sourceNote ?? null) ||
          existing.label !== input.label ||
          existing.sensorWidthMm !== input.sensorWidthMm ||
          existing.sensorHeightMm !== input.sensorHeightMm ||
          existing.focalLengthMm !== input.focalLengthMm ||
          existing.imageWidthPx !== input.imageWidthPx ||
          existing.imageHeightPx !== input.imageHeightPx
        )
          throw idempotencyConflict();
        return json({ preset: presentPreset(existing), replay: true });
      }
      const preset = await prisma.droneCameraPreset.create({
        data: {
          id,
          ...input,
          source: "user_entered",
          createdById: actor.userId,
        },
      });
      return json({ preset: presentPreset(preset), replay: false }, 201);
    },
  );
}
