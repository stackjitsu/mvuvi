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
import { parseFlightInput } from "@/server/application/drone/inputs";
import { presentFlight } from "@/server/application/drone/presenters";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

const routeSummary = { select: { id: true, name: true, revision: true } };

export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "FLIGHTS_UNAVAILABLE", message: "Flights could not be loaded." },
    async (actor) => {
      const { siteId } = await context.params;
      const capabilities = await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_READ_CAPABILITIES,
      );
      const flights = await prisma.droneFlight.findMany({
        where: { siteId },
        orderBy: [{ flownAt: "desc" }, { id: "desc" }],
        take: 100,
        include: { route: routeSummary, _count: { select: { images: true } } },
      });
      return json({
        items: flights.map(({ route, _count, ...flight }) =>
          presentFlight(flight, { route, imageCount: _count.images }),
        ),
        capabilities,
      });
    },
  );
}

export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "FLIGHT_SAVE_FAILED", message: "The flight could not be saved." },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_OPERATOR_CAPABILITIES,
        "Environmental operator access is required for this site.",
      );
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseFlightInput(await readJsonBody(request), new Date());
      if (input === "FLOWN_AT_INVALID")
        throw new DroneApiError(
          400,
          "FLOWN_AT_INVALID",
          "The flight time must be within the last year and not in the future.",
        );
      if (!input)
        throw new DroneApiError(
          400,
          "INVALID_FLIGHT",
          "Enter the flight time, the pilot's name, and a saved route or a camera preset.",
        );
      const hash = requestHash(`drone.flight.create:${siteId}`, input);
      const replay = async () => {
        const previous = await prisma.droneFlight.findUnique({
          where: {
            uploadedById_idempotencyKey: {
              uploadedById: actor.userId,
              idempotencyKey,
            },
          },
          include: { route: routeSummary },
        });
        if (!previous) return null;
        if (previous.requestHash !== hash) throw idempotencyConflict();
        const { route, ...flight } = previous;
        return json({
          flight: presentFlight(flight, { route, imageCount: 0 }),
          replay: true,
        });
      };
      const earlier = await replay();
      if (earlier) return earlier;

      let route: { id: string; name: string; revision: number } | null = null;
      let cameraPresetId = input.cameraPresetId;
      if (input.routeId) {
        const found = await prisma.droneRoute.findFirst({
          where: { id: input.routeId, siteId },
          select: {
            id: true,
            name: true,
            revision: true,
            cameraPresetId: true,
          },
        });
        if (!found)
          throw new DroneApiError(
            404,
            "ROUTE_NOT_FOUND",
            "The route was not found at this site.",
          );
        route = { id: found.id, name: found.name, revision: found.revision };
        cameraPresetId ??= found.cameraPresetId;
      }
      const preset = cameraPresetId
        ? await prisma.droneCameraPreset.findUnique({
            where: { id: cameraPresetId },
            select: { id: true },
          })
        : null;
      if (!preset)
        throw new DroneApiError(
          400,
          "PRESET_NOT_FOUND",
          "Choose a camera preset from the list.",
        );
      try {
        const flight = await prisma.droneFlight.create({
          data: {
            siteId,
            routeId: route?.id ?? null,
            routeRevision: route?.revision ?? null,
            cameraPresetId: preset.id,
            flownAt: new Date(input.flownAt),
            pilotName: input.pilotName,
            permitReference: input.permitReference,
            weatherNote: input.weatherNote,
            status: "uploading",
            uploadedById: actor.userId,
            idempotencyKey,
            requestHash: hash,
          },
        });
        return json(
          {
            flight: presentFlight(flight, { route, imageCount: 0 }),
            replay: false,
          },
          201,
        );
      } catch (cause) {
        if (!isUniqueConflict(cause)) throw cause;
        const raced = await replay();
        if (raced) return raced;
        throw cause;
      }
    },
  );
}
