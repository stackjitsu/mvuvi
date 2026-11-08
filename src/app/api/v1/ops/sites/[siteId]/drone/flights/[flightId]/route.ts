import { prisma } from "@/db/client";
import { formatRecordNumber } from "@/lib/record-number";
import {
  ENV_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import {
  presentFlight,
  presentImage,
  presentPreset,
} from "@/server/application/drone/presenters";
import {
  loadEvaluatedImages,
  requireFlight,
} from "@/server/application/drone/repository";
import type { TileState } from "@/server/application/drone/counts";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "FLIGHT_UNAVAILABLE", message: "The flight could not be loaded." },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      const capabilities = await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_READ_CAPABILITIES,
      );
      const flight = await requireFlight(siteId, flightId);
      const { route, cameraPreset } = flight;
      const images = await loadEvaluatedImages(flight.id);
      const referrals = await prisma.environmentalReferral.findMany({
        where: { flightId: flight.id },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          recordNumber: true,
          hotspotCellKey: true,
          status: true,
          recipientCategory: true,
          summary: true,
          createdAt: true,
        },
      });
      const tileStates: Record<TileState, number> = {
        uncounted: 0,
        needs_check: 0,
        disagree: 0,
        agreed: 0,
        agreed_unusable: 0,
      };
      for (const image of images)
        for (const tile of image.tiles) tileStates[tile.evaluation.state] += 1;
      return json({
        flight: presentFlight(flight, {
          route: route
            ? { id: route.id, name: route.name, revision: route.revision }
            : null,
          imageCount: images.length,
        }),
        cameraPreset: presentPreset(cameraPreset),
        images: images.map((image) => ({
          ...presentImage(image),
          tiles: image.tiles.map((tile) => ({
            id: tile.id,
            row: tile.row,
            col: tile.col,
            state: tile.evaluation.state,
          })),
        })),
        tileStates,
        referrals: referrals.map((referral) => ({
          id: referral.id,
          officialNumber: formatRecordNumber(
            "referral",
            referral.recordNumber,
            referral.createdAt,
          ),
          cellKey: referral.hotspotCellKey,
          status: referral.status,
          recipientCategory: referral.recipientCategory,
          summary: referral.summary,
          createdAt: referral.createdAt.toISOString(),
        })),
        capabilities,
      });
    },
  );
}
