import { prisma } from "@/db/client";
import {
  aggregateGrounds,
  parseGroundsQuery,
} from "@/server/application/trips/analytics";
import {
  BMU_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import { hoursAtSea } from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };
const MAX_TRIPS = 5000;
const MAX_POSITIONS = 200_000;

// Fishing-grounds grid (docs/contracts/trip-analytics-v1.md). Returns 0.01°
// cells only, never positions or tracks. The shared view (default) covers
// every returned trip departing this BMU and suppresses cells with fewer than
// 3 distinct vessels. minVessels below 3 is the home view: only this BMU's
// own vessels, whose tracks its assigned users may already see.
export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "ANALYTICS_UNAVAILABLE",
      message: "Fishing grounds could not be loaded.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      const now = new Date();
      const parsed = parseGroundsQuery(new URL(request.url).searchParams, now);
      if (!parsed.ok)
        throw new TripApiError(400, "INVALID_ANALYTICS_QUERY", parsed.message);
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      const { period, species, minVessels, scope } = parsed.query;
      const trips = await prisma.trip.findMany({
        where: {
          ...(scope === "home"
            ? { vessel: { homeSiteId: siteId } }
            : { siteId }),
          status: "returned",
          landingId: { not: null },
          dispatchedAt: { gte: period.fromAt, lt: period.toAt },
          ...(species
            ? {
                landing: {
                  batches: { some: { isCurrent: true, speciesName: species } },
                },
              }
            : {}),
        },
        orderBy: [{ dispatchedAt: "desc" }, { id: "desc" }],
        take: MAX_TRIPS,
        select: {
          id: true,
          vesselId: true,
          status: true,
          dispatchedAt: true,
          returnedAt: true,
        },
      });
      const tripHours = new Map<string, number>();
      const vesselByTrip = new Map<string, string>();
      for (const trip of trips) {
        const hours = hoursAtSea(trip);
        if (hours === null) continue;
        tripHours.set(trip.id, hours);
        vesselByTrip.set(trip.id, trip.vesselId);
      }
      const tripIds = [...tripHours.keys()];
      const events = tripIds.length
        ? await prisma.trackerEvent.findMany({
            where: {
              tripId: { in: tripIds },
              currentFix: true,
              latitude: { not: null },
              longitude: { not: null },
            },
            take: MAX_POSITIONS,
            select: {
              tripId: true,
              latitude: true,
              longitude: true,
              currentFix: true,
              simulated: true,
            },
          })
        : [];
      const grid = aggregateGrounds(
        events.flatMap((event) => {
          const vesselId = event.tripId && vesselByTrip.get(event.tripId);
          return vesselId &&
            event.tripId &&
            event.latitude !== null &&
            event.longitude !== null
            ? [
                {
                  tripId: event.tripId,
                  vesselId,
                  latitude: event.latitude,
                  longitude: event.longitude,
                  currentFix: event.currentFix,
                  simulated: event.simulated,
                },
              ]
            : [];
        }),
        tripHours,
        minVessels,
      );
      return json({
        period: { from: period.from, to: period.to },
        filters: { species },
        scope,
        ...grid,
        tripsInPeriod: tripHours.size,
        simulated: grid.simulatedPositions > 0,
        truncated:
          trips.length === MAX_TRIPS || events.length === MAX_POSITIONS,
        serverTime: now.toISOString(),
      });
    },
  );
}
