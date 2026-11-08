import {
  BMU_READ_CAPABILITIES,
  requireIdempotencyKey,
  requireSiteCapability,
  runIdempotentMutation,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import {
  incidentSelect,
  presentIncident,
} from "@/server/application/trips/presenters";
import { requestHash } from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; incidentId: string }> };

// Records that a person at the vessel's home BMU has seen the alert. It does
// not cancel the SOS, contact anyone or mean that help is on the way.
// `incidentId` is the server incident id returned by the trips API.
export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "SOS_ACKNOWLEDGE_FAILED",
      message: "The acknowledgement could not be saved.",
    },
    async (actor) => {
      const { siteId, incidentId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      return runIdempotentMutation(
        actor.userId,
        idempotencyKey,
        "sos.acknowledge",
        requestHash(`sos.acknowledge:${siteId}:${incidentId}`, {}),
        async (tx) => {
          const incident = await tx.tripSosIncident.findFirst({
            where: { id: incidentId, vessel: { homeSiteId: siteId } },
            select: { id: true, acknowledgedAt: true, cancelledAt: true },
          });
          if (!incident)
            throw new TripApiError(
              404,
              "SOS_NOT_FOUND",
              "The SOS incident was not found for a vessel of this BMU.",
            );
          if (!incident.acknowledgedAt) {
            await tx.tripSosIncident.updateMany({
              where: { id: incident.id, acknowledgedAt: null },
              data: {
                acknowledgedAt: new Date(),
                acknowledgedById: actor.userId,
                ...(incident.cancelledAt ? {} : { state: "acknowledged" }),
              },
            });
          }
          const updated = await tx.tripSosIncident.findUniqueOrThrow({
            where: { id: incident.id },
            select: incidentSelect,
          });
          return { status: 200, body: { incident: presentIncident(updated) } };
        },
      );
    },
  );
}
