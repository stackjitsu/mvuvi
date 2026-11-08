import { prisma } from "@/db/client";
import {
  DroneApiError,
  ENV_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { presentRoute } from "@/server/application/drone/presenters";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; routeId: string }> };

/** One route revision plus every revision of the same route. */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "ROUTE_UNAVAILABLE", message: "The route could not be loaded." },
    async (actor) => {
      const { siteId, routeId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const route = await prisma.droneRoute.findFirst({
        where: { id: routeId, siteId },
      });
      if (!route)
        throw new DroneApiError(
          404,
          "ROUTE_NOT_FOUND",
          "The route was not found at this site.",
        );
      const revisions = await prisma.droneRoute.findMany({
        where: { lineageId: route.lineageId, siteId },
        orderBy: { revision: "desc" },
        include: { _count: { select: { flights: true } } },
      });
      return json({
        route: presentRoute(route),
        revisions: revisions.map(({ _count, ...revision }) => ({
          ...presentRoute(revision),
          flightCount: _count.flights,
        })),
      });
    },
  );
}
