import {
  CELL_SIZE_DEG,
  compareHotspots,
  flightsComparable,
} from "@/server/application/drone/hotspots";
import {
  DroneApiError,
  ENV_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { presentFlight } from "@/server/application/drone/presenters";
import {
  hotspotsFor,
  loadEvaluatedImages,
  requireFlight,
} from "@/server/application/drone/repository";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

const MISMATCH: Record<string, [number, string]> = {
  FLIGHT_NOT_COUNTED: [409, "Both flights must be fully counted and checked."],
  AD_HOC_FLIGHT: [
    409,
    "Ad hoc flights (flown without a saved route) are not compared.",
  ],
  ROUTE_MISMATCH: [
    409,
    "Compare flights on the same saved route: the same revision, or a revision with the same path.",
  ],
};

/** Before/after per cell for two counted flights on the same route. */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "COMPARE_UNAVAILABLE",
      message: "The comparison could not be loaded.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const params = new URL(request.url).searchParams;
      const beforeId = params.get("before");
      const afterId = params.get("after");
      if (!beforeId || !afterId || beforeId === afterId)
        throw new DroneApiError(
          400,
          "FLIGHTS_REQUIRED",
          "Choose two different flights to compare.",
        );
      const [before, after] = await Promise.all([
        requireFlight(siteId, beforeId),
        requireFlight(siteId, afterId),
      ]);
      const comparable = flightsComparable(before, after);
      if (!comparable.ok) {
        const [status, message] = MISMATCH[comparable.code];
        throw new DroneApiError(status, comparable.code, message);
      }
      const [beforeImages, afterImages] = await Promise.all([
        loadEvaluatedImages(before.id),
        loadEvaluatedImages(after.id),
      ]);
      const rows = compareHotspots(
        hotspotsFor(beforeImages).cells,
        hotspotsFor(afterImages).cells,
      );
      const summary = (flight: typeof before, imageCount: number) =>
        presentFlight(flight, {
          route: flight.route
            ? {
                id: flight.route.id,
                name: flight.route.name,
                revision: flight.route.revision,
              }
            : null,
          imageCount,
        });
      return json({
        before: summary(before, beforeImages.length),
        after: summary(after, afterImages.length),
        cellSizeDeg: CELL_SIZE_DEG,
        areaIsApproximate: true,
        cells: rows,
      });
    },
  );
}
