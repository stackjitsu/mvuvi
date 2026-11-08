import {
  nextZoneAlertState,
  parseZoneReviewInput,
  presentZoneAlert,
  zoneAlertSelect,
  type ZoneAlertState,
} from "@/server/application/protected-areas/alerts";
import {
  BMU_READ_CAPABILITIES,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  runIdempotentMutation,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import { requestHash } from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; alertId: string }> };

// A person at the vessel's home BMU acknowledges the evidence, or dismisses
// it with a reason (e.g. "boat was transiting", "GPS error"). Nothing is
// reported to anyone outside this BMU.
export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "ZONE_ALERT_REVIEW_FAILED",
      message: "The review could not be saved.",
    },
    async (actor) => {
      const { siteId, alertId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseZoneReviewInput(await readJsonBody(request));
      if (!input)
        throw new TripApiError(
          400,
          "INVALID_ZONE_REVIEW",
          "Acknowledge, or dismiss with a reason (3–500 characters).",
        );
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      return runIdempotentMutation(
        actor.userId,
        idempotencyKey,
        `zone_alert.${input.action}`,
        requestHash(`zone_alert.review:${siteId}:${alertId}`, input),
        async (tx) => {
          const alert = await tx.tripZoneAlert.findFirst({
            where: { id: alertId, trip: { vessel: { homeSiteId: siteId } } },
            select: { id: true, state: true },
          });
          if (!alert)
            throw new TripApiError(
              404,
              "ZONE_ALERT_NOT_FOUND",
              "The alert was not found for a vessel of this BMU.",
            );
          const next = nextZoneAlertState(alert.state as ZoneAlertState, input);
          if ("error" in next)
            throw new TripApiError(
              409,
              next.error,
              "This alert was already dismissed.",
            );
          if (next.changed) {
            const updated = await tx.tripZoneAlert.updateMany({
              where: { id: alert.id, state: alert.state },
              data: {
                state: next.state,
                acknowledgedAt: new Date(),
                acknowledgedById: actor.userId,
                reason: input.action === "dismiss" ? input.reason : null,
              },
            });
            if (updated.count !== 1)
              throw new TripApiError(
                409,
                "ZONE_ALERT_CHANGED",
                "The alert changed while saving. Reload and try again.",
              );
          }
          const saved = await tx.tripZoneAlert.findUniqueOrThrow({
            where: { id: alert.id },
            select: zoneAlertSelect,
          });
          return { status: 200, body: { alert: presentZoneAlert(saved) } };
        },
      );
    },
  );
}
