import { prisma } from "@/db/client";
import {
  inferRound,
  latestOfRound,
  readCounts,
  type TileState,
} from "@/server/application/drone/counts";
import {
  DroneApiError,
  ENV_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import {
  countSelect,
  loadEvaluatedImages,
  requireFlight,
} from "@/server/application/drone/repository";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

const QUEUE_STATES = ["uncounted", "needs_check", "disagree"] as const;
type QueueState = (typeof QUEUE_STATES)[number];
const MAX_QUEUE = 200;

/**
 * Counting queue. "needs_check" lists only tiles the caller did not count
 * first (the check must be a different person) and never shows the first
 * count, so the check is blind. "disagree" shows both counts to resolve.
 */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "TILES_UNAVAILABLE", message: "Tiles could not be loaded." },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const raw = new URL(request.url).searchParams.get("state");
      if (raw !== null && !QUEUE_STATES.includes(raw as QueueState))
        throw new DroneApiError(
          400,
          "INVALID_STATE",
          "State must be uncounted, needs_check or disagree.",
        );
      const wanted = raw as QueueState | null;
      const flight = await requireFlight(siteId, flightId);
      const images = await loadEvaluatedImages(flight.id);
      const items: Array<Record<string, unknown>> = [];
      let total = 0;
      const disagreeIds: string[] = [];
      for (const image of images) {
        for (const tile of image.tiles) {
          const state: TileState = tile.evaluation.state;
          if (wanted && state !== wanted) continue;
          if (
            state === "needs_check" &&
            tile.evaluation.firstCountedById === actor.userId &&
            wanted === "needs_check"
          )
            continue;
          total += 1;
          if (items.length >= MAX_QUEUE) continue;
          if (state === "disagree") disagreeIds.push(tile.id);
          items.push({
            id: tile.id,
            imageId: image.id,
            row: tile.row,
            col: tile.col,
            x: tile.x,
            y: tile.y,
            widthPx: tile.widthPx,
            heightPx: tile.heightPx,
            areaSqm: tile.areaSqm,
            state,
            countedByMe:
              tile.evaluation.firstCountedById === actor.userId ||
              tile.evaluation.checkCountedById === actor.userId,
            image: {
              id: image.id,
              widthPx: image.widthPx,
              heightPx: image.heightPx,
              gsdCmPerPx: image.gsdCmPerPx,
              metadataSource: image.metadataSource,
              capturedAt: image.capturedAt?.toISOString() ?? null,
            },
          });
        }
      }
      // Both rounds for disagreeing tiles, so people can resolve them.
      if (disagreeIds.length > 0) {
        const counts = await prisma.tileCount.findMany({
          where: { tileId: { in: disagreeIds } },
          orderBy: { createdAt: "asc" },
          select: { ...countSelect, tileId: true },
        });
        for (const item of items) {
          if (item.state !== "disagree") continue;
          const rows = counts.filter((row) => row.tileId === item.id);
          const first = latestOfRound(rows, 1);
          const check = latestOfRound(rows, 2);
          const present = (row: typeof first) =>
            row && {
              categories: readCounts(row.categories),
              noWaste: row.noWaste,
              unusable: row.unusable,
              unusableReason: row.unusableReason,
              mine: row.countedById === actor.userId,
            };
          item.rounds = { first: present(first), check: present(check) };
          item.nextRound = inferRound(rows, actor.userId);
        }
      }
      return json({
        flightStatus: flight.status,
        state: wanted,
        total,
        items,
      });
    },
  );
}
