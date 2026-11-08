import { prisma } from "@/db/client";
import {
  ALERT_STATE_RANK,
  presentZoneAlert,
  zoneAlertSelect,
} from "@/server/application/protected-areas/alerts";
import { isZoneEligible } from "@/server/application/protected-areas/detection";
import {
  parseAreaGeometry,
  pointInGeometry,
} from "@/server/application/protected-areas/geometry";
import {
  BMU_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import { FRESH_POSITION_MAX_AGE_MS } from "@/server/application/trips/tracker-event";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; tripId: string }> };
const MAX_POINTS = 2000;

// Alerts for one trip with the area geometry and the reported fresh points
// inside it. Raw track data: home BMU users only, like the trip route.
export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "ZONE_ALERTS_UNAVAILABLE",
      message: "Protected-area alerts could not be loaded.",
    },
    async (actor) => {
      const { siteId, tripId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      const trip = await prisma.trip.findFirst({
        where: { id: tripId, siteId, vessel: { homeSiteId: siteId } },
        select: { id: true },
      });
      if (!trip)
        throw new TripApiError(
          404,
          "TRIP_NOT_FOUND",
          "The trip was not found at this BMU.",
        );
      const alerts = await prisma.tripZoneAlert.findMany({
        where: { tripId: trip.id },
        orderBy: [{ firstCapturedAt: "asc" }, { id: "asc" }],
        select: {
          ...zoneAlertSelect,
          protectedArea: {
            select: { ...zoneAlertSelect.protectedArea.select, geometry: true },
          },
        },
      });
      const events = alerts.length
        ? await prisma.trackerEvent.findMany({
            where: {
              tripId: trip.id,
              latitude: { not: null },
              longitude: { not: null },
              fixCapturedAt: { not: null },
              currentFix: true,
              positionAgeAtReceiptMs: { lte: FRESH_POSITION_MAX_AGE_MS },
            },
            orderBy: [{ fixCapturedAt: "asc" }, { id: "asc" }],
            take: MAX_POINTS,
            select: {
              id: true,
              eventId: true,
              tripId: true,
              latitude: true,
              longitude: true,
              fixCapturedAt: true,
              currentFix: true,
              positionAgeAtReceiptMs: true,
              simulated: true,
            },
          })
        : [];
      const items = alerts
        .map((alert) => {
          const { geometry, ...area } = alert.protectedArea;
          const parsed = parseAreaGeometry(geometry);
          const points = parsed.ok
            ? events
                .filter((event) => {
                  const point = { ...event, eventId: event.id };
                  return (
                    isZoneEligible(point) &&
                    pointInGeometry(
                      parsed.geometry,
                      point.latitude,
                      point.longitude,
                    )
                  );
                })
                .map((event) => ({
                  eventId: event.eventId,
                  latitude: event.latitude as number,
                  longitude: event.longitude as number,
                  fixCapturedAt: (event.fixCapturedAt as Date).toISOString(),
                  simulated: event.simulated,
                }))
            : [];
          return {
            ...presentZoneAlert({ ...alert, protectedArea: area }),
            geometry: parsed.ok ? parsed.geometry : null,
            points,
          };
        })
        .sort(
          (a, b) =>
            (ALERT_STATE_RANK[a.state] ?? 3) - (ALERT_STATE_RANK[b.state] ?? 3),
        );
      return json({
        items,
        pointsTruncated: events.length === MAX_POINTS,
        serverTime: new Date().toISOString(),
      });
    },
  );
}
