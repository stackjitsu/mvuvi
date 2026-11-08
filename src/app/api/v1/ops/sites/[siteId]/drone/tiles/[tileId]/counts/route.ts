import { prisma } from "@/db/client";
import type { Prisma } from "@/generated/prisma/client";
import {
  evaluateTile,
  flightStatusFromTiles,
  inferRound,
  parseCountInput,
} from "@/server/application/drone/counts";
import {
  DroneApiError,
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
import { countSelect } from "@/server/application/drone/repository";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; tileId: string }> };

const COUNTABLE = ["ready_for_counting", "counting", "counted"];

const COUNT_ERRORS: Record<string, string> = {
  INVALID_COUNT:
    "Counts must be whole numbers per category; 'no waste' and 'unusable' cannot carry items.",
  POINT_OUTSIDE_TILE: "Every point must be inside this tile.",
  POINTS_DO_NOT_MATCH_COUNTS:
    "The placed points must match the counts for each category.",
  COUNT_EMPTY: "Place at least one item, or mark the tile as 'no waste'.",
  UNUSABLE_REASON_REQUIRED:
    "Say why the tile is unusable (up to 300 characters).",
};

/**
 * Submit a count. The round is inferred: the first count is round 1 (its
 * author may correct it); anyone else records round 2, the check. Rows are
 * appended, never edited.
 */
export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    { code: "COUNT_SAVE_FAILED", message: "The count could not be saved." },
    async (actor) => {
      const { siteId, tileId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const idempotencyKey = requireIdempotencyKey(request);
      const body = await readJsonBody(request);
      const tile = await prisma.droneTile.findFirst({
        where: { id: tileId, image: { flight: { siteId } } },
        select: {
          id: true,
          x: true,
          y: true,
          widthPx: true,
          heightPx: true,
          image: {
            select: { flightId: true, flight: { select: { status: true } } },
          },
        },
      });
      if (!tile)
        throw new DroneApiError(
          404,
          "TILE_NOT_FOUND",
          "The tile was not found at this site.",
        );
      const parsed = parseCountInput(body, tile);
      if (!parsed.ok)
        throw new DroneApiError(400, parsed.error, COUNT_ERRORS[parsed.error]);
      const input = parsed.value;
      const hash = requestHash(`drone.count:${tile.id}`, input);
      const replay = async () => {
        const previous = await prisma.tileCount.findUnique({
          where: {
            countedById_idempotencyKey: {
              countedById: actor.userId,
              idempotencyKey,
            },
          },
          select: { id: true, round: true, createdAt: true, requestHash: true },
        });
        if (!previous) return null;
        if (previous.requestHash !== hash) throw idempotencyConflict();
        return json({
          count: {
            id: previous.id,
            round: previous.round,
            createdAt: previous.createdAt.toISOString(),
          },
          replay: true,
        });
      };
      const earlier = await replay();
      if (earlier) return earlier;
      if (!COUNTABLE.includes(tile.image.flight.status))
        throw new DroneApiError(
          409,
          "FLIGHT_NOT_READY",
          "Counting starts after the operator finishes uploading this flight.",
        );

      try {
        const result = await prisma.$transaction(async (tx) => {
          // One count at a time per tile, so the round is inferred from a
          // stable history.
          await tx.$queryRaw`SELECT "id" FROM "drone_tile" WHERE "id" = ${tile.id} FOR UPDATE`;
          const rows = await tx.tileCount.findMany({
            where: { tileId: tile.id },
            select: countSelect,
          });
          const round = inferRound(rows, actor.userId);
          const created = await tx.tileCount.create({
            data: {
              tileId: tile.id,
              countedById: actor.userId,
              round,
              categories: input.categories as Prisma.InputJsonValue,
              points: input.points as unknown as Prisma.InputJsonValue,
              noWaste: input.noWaste,
              unusable: input.unusable,
              unusableReason: input.unusableReason,
              idempotencyKey,
              requestHash: hash,
            },
            select: countSelect,
          });
          const tileState = evaluateTile([...rows, created]).state;
          const flightTiles = await tx.droneTile.findMany({
            where: { image: { flightId: tile.image.flightId } },
            select: { counts: { select: countSelect } },
          });
          const flightStatus = flightStatusFromTiles(
            flightTiles.map((row) => evaluateTile(row.counts).state),
          );
          await tx.droneFlight.updateMany({
            where: {
              id: tile.image.flightId,
              status: { in: COUNTABLE, not: flightStatus },
            },
            data: { status: flightStatus },
          });
          return { created, tileState, flightStatus };
        });
        return json(
          {
            count: {
              id: result.created.id,
              round: result.created.round,
              createdAt: result.created.createdAt.toISOString(),
            },
            tileState: result.tileState,
            flightStatus: result.flightStatus,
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
