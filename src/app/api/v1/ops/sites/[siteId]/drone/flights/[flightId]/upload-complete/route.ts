import { prisma } from "@/db/client";
import {
  DroneApiError,
  ENV_OPERATOR_CAPABILITIES,
  json,
  requireIdempotencyKey,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { presentFlight } from "@/server/application/drone/presenters";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

/** The operator finished uploading: uploading -> ready_for_counting. */
export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "FLIGHT_UPDATE_FAILED",
      message: "The flight could not be updated.",
    },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_OPERATOR_CAPABILITIES,
        "Environmental operator access is required for this site.",
      );
      requireIdempotencyKey(request);
      const flight = await prisma.droneFlight.findFirst({
        where: { id: flightId, siteId },
        include: { _count: { select: { images: true } } },
      });
      if (!flight)
        throw new DroneApiError(
          404,
          "FLIGHT_NOT_FOUND",
          "The flight was not found at this site.",
        );
      const { _count, ...row } = flight;
      // Already past uploading: same outcome, so a retry is harmless.
      if (row.status !== "uploading")
        return json({
          flight: presentFlight(row, { imageCount: _count.images }),
          replay: true,
        });
      if (_count.images === 0)
        throw new DroneApiError(
          409,
          "NO_IMAGES",
          "Upload at least one image before counting starts.",
        );
      const moved = await prisma.droneFlight.updateMany({
        where: { id: row.id, status: "uploading" },
        data: { status: "ready_for_counting" },
      });
      return json({
        flight: presentFlight(
          { ...row, status: "ready_for_counting" },
          { imageCount: _count.images },
        ),
        replay: moved.count === 0,
      });
    },
  );
}
