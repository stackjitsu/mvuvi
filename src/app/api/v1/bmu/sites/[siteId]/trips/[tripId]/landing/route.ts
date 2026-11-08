import { formatRecordNumber } from "@/lib/record-number";
import {
  BMU_READ_CAPABILITIES,
  BMU_WRITE_CAPABILITIES,
  isUniqueConflict,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  runIdempotentMutation,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import { tripReference } from "@/server/application/trips/presenters";
import {
  parseLandingLinkInput,
  requestHash,
} from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; tripId: string }> };

// Explicit link chosen by an attendant; the trip becomes `returned` at the
// landing time. Never auto-linked. A closed trip is not edited in place.
export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "TRIP_LINK_FAILED", message: "The landing could not be linked." },
    async (actor) => {
      const { siteId, tripId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseLandingLinkInput(await readJsonBody(request));
      if (!input)
        throw new TripApiError(
          400,
          "INVALID_LANDING_LINK",
          "Choose a landing.",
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
        "trip.link_landing",
        requestHash(`trip.landing:${siteId}:${tripId}`, input),
        async (tx) => {
          const trip = await tx.trip.findFirst({
            where: { id: tripId, siteId },
            select: {
              id: true,
              status: true,
              dispatchedAt: true,
              recordNumber: true,
              createdAt: true,
            },
          });
          if (!trip)
            throw new TripApiError(
              404,
              "TRIP_NOT_FOUND",
              "The trip was not found at this BMU.",
            );
          if (trip.status !== "dispatched")
            throw new TripApiError(
              409,
              "TRIP_NOT_OPEN",
              "Only an open trip can be linked to a landing.",
            );
          const landing = await tx.landing.findUnique({
            where: { id: input.landingId },
            select: {
              id: true,
              siteId: true,
              occurredAt: true,
              recordNumber: true,
              createdAt: true,
              trip: { select: { id: true } },
            },
          });
          const notFound = new TripApiError(
            404,
            "LANDING_NOT_FOUND",
            "The landing was not found at a BMU you are assigned to.",
          );
          if (!landing) throw notFound;
          if (landing.siteId !== siteId) {
            // Same site or another site this user is assigned to.
            await requireSiteCapability(
              landing.siteId,
              actor.userId,
              BMU_READ_CAPABILITIES,
            ).catch(() => {
              throw notFound;
            });
          }
          if (landing.trip)
            throw new TripApiError(
              409,
              "LANDING_ALREADY_LINKED",
              "This landing is already linked to another trip.",
            );
          if (landing.occurredAt < trip.dispatchedAt)
            throw new TripApiError(
              409,
              "LANDING_BEFORE_DISPATCH",
              "The landing time is before this trip departed.",
            );
          let updated;
          try {
            updated = await tx.trip.updateMany({
              where: { id: trip.id, status: "dispatched" },
              data: {
                status: "returned",
                landingId: landing.id,
                returnedAt: landing.occurredAt,
                closedAt: new Date(),
                closedById: actor.userId,
              },
            });
          } catch (cause) {
            if (isUniqueConflict(cause))
              throw new TripApiError(
                409,
                "LANDING_ALREADY_LINKED",
                "This landing is already linked to another trip.",
              );
            throw cause;
          }
          if (updated.count !== 1)
            throw new TripApiError(
              409,
              "TRIP_NOT_OPEN",
              "Only an open trip can be linked to a landing.",
            );
          return {
            status: 200,
            body: {
              tripId: trip.id,
              reference: tripReference(trip),
              status: "returned",
              returnedAt: landing.occurredAt.toISOString(),
              landingId: landing.id,
              landingReference: formatRecordNumber(
                "landing",
                landing.recordNumber,
                landing.createdAt,
              ),
            },
          };
        },
      );
    },
  );
}
