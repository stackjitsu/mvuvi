import { randomUUID } from "node:crypto";
import { prisma } from "@/db/client";
import {
  DroneApiError,
  ENV_OPERATOR_CAPABILITIES,
  idempotencyConflict,
  isUniqueConflict,
  json,
  readJsonBody,
  requestHash,
  requireIdempotencyKey,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { parseRouteInput } from "@/server/application/drone/inputs";
import { presentRoute } from "@/server/application/drone/presenters";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; routeId: string }> };

/**
 * Edits a route by adding a new revision. Earlier revisions stay unchanged
 * (and inactive) so flights keep the revision they used.
 */
export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "ROUTE_REVISION_FAILED",
      message: "The route revision could not be saved.",
    },
    async (actor) => {
      const { siteId, routeId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_OPERATOR_CAPABILITIES,
        "Environmental operator access is required for this site.",
      );
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseRouteInput(await readJsonBody(request));
      if (!input)
        throw new DroneApiError(
          400,
          "INVALID_ROUTE",
          "Give the route a name, at least two valid points, an altitude (1-500 m), overlaps (0-95%) and a camera preset.",
        );
      const hash = requestHash(
        `drone.route.revise:${siteId}:${routeId}`,
        input,
      );
      const replay = async () => {
        const previous = await prisma.droneRoute.findUnique({
          where: {
            createdById_idempotencyKey: {
              createdById: actor.userId,
              idempotencyKey,
            },
          },
        });
        if (!previous) return null;
        if (previous.requestHash !== hash) throw idempotencyConflict();
        return json({ route: presentRoute(previous), replay: true });
      };
      const earlier = await replay();
      if (earlier) return earlier;
      const base = await prisma.droneRoute.findFirst({
        where: { id: routeId, siteId },
        select: { lineageId: true },
      });
      if (!base)
        throw new DroneApiError(
          404,
          "ROUTE_NOT_FOUND",
          "The route was not found at this site.",
        );
      const preset = await prisma.droneCameraPreset.findUnique({
        where: { id: input.cameraPresetId },
        select: { id: true },
      });
      if (!preset)
        throw new DroneApiError(
          400,
          "PRESET_NOT_FOUND",
          "Choose a camera preset from the list.",
        );
      try {
        const route = await prisma.$transaction(async (tx) => {
          const latest = await tx.droneRoute.findFirst({
            where: { lineageId: base.lineageId },
            orderBy: { revision: "desc" },
            select: { revision: true },
          });
          await tx.droneRoute.updateMany({
            where: { lineageId: base.lineageId, active: true },
            data: { active: false },
          });
          return tx.droneRoute.create({
            data: {
              id: randomUUID(),
              lineageId: base.lineageId,
              siteId,
              name: input.name,
              description: input.description,
              path: input.path,
              altitudeM: input.altitudeM,
              frontOverlapPct: input.frontOverlapPct,
              sideOverlapPct: input.sideOverlapPct,
              cameraPresetId: input.cameraPresetId,
              createdById: actor.userId,
              // (lineageId, revision) is unique, so concurrent edits cannot
              // both take the same number.
              revision: (latest?.revision ?? 0) + 1,
              active: true,
              idempotencyKey,
              requestHash: hash,
            },
          });
        });
        return json({ route: presentRoute(route), replay: false }, 201);
      } catch (cause) {
        if (!isUniqueConflict(cause)) throw cause;
        const raced = await replay();
        if (raced) return raced;
        throw new DroneApiError(
          409,
          "ROUTE_CHANGED",
          "The route was revised by someone else; refresh and try again.",
        );
      }
    },
  );
}
