import { prisma } from "@/db/client";
import { formatRecordNumber } from "@/lib/record-number";
import {
  BMU_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import {
  incidentSelect,
  positionSelect,
  presentIncident,
  presentPosition,
  presentTrip,
} from "@/server/application/trips/presenters";
import {
  cpueBySpecies,
  hoursAtSea,
} from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; tripId: string }> };
const MAX_ROUTE_POINTS = 2000;

// Raw tracks are restricted to users assigned to the vessel's home BMU.
export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "TRIP_UNAVAILABLE", message: "The trip could not be loaded." },
    async (actor) => {
      const { siteId, tripId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      const trip = await prisma.trip.findFirst({
        where: { id: tripId, siteId, vessel: { homeSiteId: siteId } },
        include: {
          vessel: {
            select: {
              id: true,
              label: true,
              registrationRef: true,
              trackers: {
                where: { active: true },
                select: { deviceId: true, source: true },
              },
            },
          },
          landing: {
            select: {
              id: true,
              recordNumber: true,
              createdAt: true,
              occurredAt: true,
              status: true,
              participant: { select: { displayName: true } },
              batches: {
                where: { isCurrent: true },
                select: { speciesName: true, netKg: true },
              },
            },
          },
        },
      });
      if (!trip)
        throw new TripApiError(
          404,
          "TRIP_NOT_FOUND",
          "The trip was not found at this BMU.",
        );
      const now = new Date();
      const [events, incidents, eventCount] = await Promise.all([
        prisma.trackerEvent.findMany({
          where: { tripId: trip.id, latitude: { not: null } },
          orderBy: [{ fixCapturedAt: "asc" }, { capturedAt: "asc" }],
          take: MAX_ROUTE_POINTS,
          select: positionSelect,
        }),
        prisma.tripSosIncident.findMany({
          where: { tripId: trip.id },
          orderBy: [{ openedAt: "desc" }],
          select: incidentSelect,
        }),
        prisma.trackerEvent.count({ where: { tripId: trip.id } }),
      ]);
      const route = events
        .map(presentPosition)
        .filter((point) => point !== null);
      const hours = hoursAtSea(trip);
      const batches =
        trip.landing?.batches.map((batch) => ({
          speciesName: batch.speciesName,
          netKg: Number(batch.netKg),
        })) ?? null;
      const simulated =
        route.some((point) => point.simulated) ||
        incidents.some((incident) => incident.simulated) ||
        trip.vessel.trackers.some(
          (tracker) => tracker.source === "wokwi_simulated",
        );
      return json({
        trip: presentTrip(trip, now, {
          vessel: {
            id: trip.vessel.id,
            label: trip.vessel.label,
            registrationRef: trip.vessel.registrationRef,
          },
          simulated,
          lastPosition: route.at(-1) ?? null,
          openSosCount: incidents.filter(
            (incident) => incident.state === "open",
          ).length,
        }),
        route,
        routeTruncated: events.length === MAX_ROUTE_POINTS,
        eventCount,
        incidents: incidents.map(presentIncident),
        landing: trip.landing
          ? {
              id: trip.landing.id,
              reference: formatRecordNumber(
                "landing",
                trip.landing.recordNumber,
                trip.landing.createdAt,
              ),
              occurredAt: trip.landing.occurredAt.toISOString(),
              status: trip.landing.status,
              participantName: trip.landing.participant.displayName,
              batches,
            }
          : null,
        cpue: trip.landing ? cpueBySpecies(batches, hours) : null,
        serverTime: now.toISOString(),
      });
    },
  );
}
