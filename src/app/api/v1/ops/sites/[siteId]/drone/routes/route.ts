import { randomUUID } from "node:crypto";
import { prisma } from "@/db/client";
import {
  DroneApiError,
  ENV_OPERATOR_CAPABILITIES,
  ENV_READ_CAPABILITIES,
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
type RouteContext = { params: Promise<{ siteId: string }> };

/** Saved routes at this site: the latest (active) revision of each. */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "ROUTES_UNAVAILABLE", message: "Routes could not be loaded." },
    async (actor) => {
      const { siteId } = await context.params;
      const capabilities = await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_READ_CAPABILITIES,
      );
      const routes = await prisma.droneRoute.findMany({
        where: { siteId, active: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        take: 200,
      });
      return json({ items: routes.map(presentRoute), capabilities });
    },
  );
}

export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "ROUTE_SAVE_FAILED", message: "The route could not be saved." },
    async (actor) => {
      const { siteId } = await context.params;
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
      const hash = requestHash(`drone.route.create:${siteId}`, input);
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
      const id = randomUUID();
      try {
        const route = await prisma.droneRoute.create({
          data: {
            id,
            lineageId: id,
            siteId,
            name: input.name,
            description: input.description,
            path: input.path,
            altitudeM: input.altitudeM,
            frontOverlapPct: input.frontOverlapPct,
            sideOverlapPct: input.sideOverlapPct,
            cameraPresetId: input.cameraPresetId,
            createdById: actor.userId,
            revision: 1,
            active: true,
            idempotencyKey,
            requestHash: hash,
          },
        });
        return json({ route: presentRoute(route), replay: false }, 201);
      } catch (cause) {
        if (!isUniqueConflict(cause)) throw cause;
        const raced = await replay();
        if (raced) return raced;
        throw cause;
      }
    },
  );
}
