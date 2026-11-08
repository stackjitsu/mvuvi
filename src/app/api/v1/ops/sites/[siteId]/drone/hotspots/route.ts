import { CELL_SIZE_DEG } from "@/server/application/drone/hotspots";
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

/**
 * Waste counted per 0.0005-degree cell for one flight. Densities are items
 * per approximate square metre from checked, agreeing tiles only; a cell
 * takes the maximum image density, never a sum of overlapping photos.
 */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "HOTSPOTS_UNAVAILABLE",
      message: "The waste counts could not be loaded.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const flightId = new URL(request.url).searchParams.get("flightId");
      if (!flightId)
        throw new DroneApiError(400, "FLIGHT_REQUIRED", "Choose a flight.");
      const flight = await requireFlight(siteId, flightId);
      const route = flight.route;
      const images = await loadEvaluatedImages(flight.id);
      const result = hotspotsFor(images);
      return json({
        flight: presentFlight(flight, {
          route: route
            ? { id: route.id, name: route.name, revision: route.revision }
            : null,
          imageCount: images.length,
        }),
        cellSizeDeg: CELL_SIZE_DEG,
        areaIsApproximate: true,
        cells: result.cells,
        unplacedImages: result.unplacedImages,
      });
    },
  );
}
