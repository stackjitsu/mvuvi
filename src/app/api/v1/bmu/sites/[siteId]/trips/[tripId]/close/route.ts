import {
  BMU_WRITE_CAPABILITIES,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  runIdempotentMutation,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import { tripReference } from "@/server/application/trips/presenters";
import {
  parseCloseInput,
  requestHash,
} from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; tripId: string }> };

// Close an open trip without a landing. A reason is required; hours at sea
// and CPUE are never derived for such a trip.
export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "TRIP_CLOSE_FAILED", message: "The trip could not be closed." },
    async (actor) => {
      const { siteId, tripId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseCloseInput(await readJsonBody(request));
      if (!input)
        throw new TripApiError(
          400,
          "CLOSE_REASON_REQUIRED",
          "Give a reason (3–500 characters) for closing without a landing.",
        );
      await requireSiteCapability(
        siteId,
        actor.userId,
        BMU_WRITE_CAPABILITIES,
        "Landing attendant access is required for this site.",
      );
      return runIdempotentMutation(
        actor.userId,
        idempotencyKey,
        "trip.close",
        requestHash(`trip.close:${siteId}:${tripId}`, input),
        async (tx) => {
          const trip = await tx.trip.findFirst({
            where: { id: tripId, siteId },
            select: { id: true, recordNumber: true, createdAt: true },
          });
          if (!trip)
            throw new TripApiError(
              404,
              "TRIP_NOT_FOUND",
              "The trip was not found at this BMU.",
            );
          const closedAt = new Date();
          const updated = await tx.trip.updateMany({
            where: { id: trip.id, status: "dispatched" },
            data: {
              status: "closed_without_landing",
              closeReason: input.reason,
              closedAt,
              closedById: actor.userId,
            },
          });
          if (updated.count !== 1)
            throw new TripApiError(
              409,
              "TRIP_NOT_OPEN",
              "Only an open trip can be closed.",
            );
          return {
            status: 200,
            body: {
              tripId: trip.id,
              reference: tripReference(trip),
              status: "closed_without_landing",
              closedAt: closedAt.toISOString(),
            },
          };
        },
      );
    },
  );
}
