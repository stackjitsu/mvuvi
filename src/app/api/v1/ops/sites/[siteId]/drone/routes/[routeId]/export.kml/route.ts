import { prisma } from "@/db/client";
import {
  DroneApiError,
  ENV_READ_CAPABILITIES,
  privateHeaders,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import {
  parseLineString,
  routeKml,
} from "@/server/application/drone/route-path";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; routeId: string }> };

/** KML LineString with altitude, for import into flight-planning apps. */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "ROUTE_EXPORT_FAILED",
      message: "The route could not be exported.",
    },
    async (actor) => {
      const { siteId, routeId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const route = await prisma.droneRoute.findFirst({
        where: { id: routeId, siteId },
      });
      const path = route ? parseLineString(route.path) : null;
      if (!route || !path)
        throw new DroneApiError(
          404,
          "ROUTE_NOT_FOUND",
          "The route was not found at this site.",
        );
      const safeName =
        route.name.replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 60) || "route";
      return new Response(
        routeKml({
          name: route.name,
          description: route.description,
          revision: route.revision,
          altitudeM: route.altitudeM,
          frontOverlapPct: route.frontOverlapPct,
          sideOverlapPct: route.sideOverlapPct,
          path,
        }),
        {
          status: 200,
          headers: {
            ...privateHeaders,
            "Content-Type":
              "application/vnd.google-earth.kml+xml; charset=utf-8",
            "Content-Disposition": `attachment; filename="mvuvi-route-${safeName}-r${route.revision}.kml"`,
          },
        },
      );
    },
  );
}
