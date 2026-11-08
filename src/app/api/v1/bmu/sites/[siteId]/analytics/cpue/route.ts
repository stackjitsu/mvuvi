import { prisma } from "@/db/client";
import {
  parseCpueQuery,
  rollUpCpue,
  type AnalyticsTrip,
} from "@/server/application/trips/analytics";
import {
  BMU_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };
const MAX_TRIPS = 5000;

// CPUE roll-ups for trips departing this BMU (docs/contracts/trip-analytics-v1.md).
// Sums only; no positions or tracks are returned.
export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "ANALYTICS_UNAVAILABLE",
      message: "Trip analytics could not be loaded.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      const now = new Date();
      const parsed = parseCpueQuery(new URL(request.url).searchParams, now);
      if (!parsed.ok)
        throw new TripApiError(400, "INVALID_ANALYTICS_QUERY", parsed.message);
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      const { period, species, vesselId } = parsed.query;
      const trips = await prisma.trip.findMany({
        where: {
          siteId,
          dispatchedAt: { gte: period.fromAt, lt: period.toAt },
          ...(vesselId ? { vesselId } : {}),
        },
        orderBy: [{ dispatchedAt: "desc" }, { id: "desc" }],
        take: MAX_TRIPS,
        select: {
          id: true,
          vesselId: true,
          status: true,
          dispatchedAt: true,
          returnedAt: true,
          vessel: {
            select: {
              label: true,
              registrationRef: true,
              trackers: { where: { active: true }, select: { source: true } },
            },
          },
          landing: {
            select: {
              status: true,
              batches: {
                where: { isCurrent: true },
                select: { speciesName: true, netKg: true },
              },
            },
          },
        },
      });
      const tripIds = trips.map((trip) => trip.id);
      const simulatedEvents = tripIds.length
        ? await prisma.trackerEvent.groupBy({
            by: ["tripId"],
            where: { tripId: { in: tripIds }, simulated: true },
            _count: { _all: true },
          })
        : [];
      const simulatedTripIds = new Set(
        simulatedEvents.map((row) => row.tripId),
      );
      const rows: AnalyticsTrip[] = trips.map((trip) => ({
        id: trip.id,
        vesselId: trip.vesselId,
        status: trip.status,
        dispatchedAt: trip.dispatchedAt,
        returnedAt: trip.returnedAt,
        simulated:
          simulatedTripIds.has(trip.id) ||
          trip.vessel.trackers.some(
            (tracker) => tracker.source === "wokwi_simulated",
          ),
        landing: trip.landing
          ? {
              status: trip.landing.status,
              batches: trip.landing.batches.map((batch) => ({
                speciesName: batch.speciesName,
                netKg: Number(batch.netKg),
              })),
            }
          : null,
      }));
      const rollup = rollUpCpue(rows, { species });
      const vessels = new Map(
        trips.map((trip) => [
          trip.vesselId,
          {
            label: trip.vessel.label,
            registrationRef: trip.vessel.registrationRef,
          },
        ]),
      );
      const speciesOptions = [
        ...new Set(
          rows.flatMap(
            (trip) =>
              trip.landing?.batches.map((batch) => batch.speciesName) ?? [],
          ),
        ),
      ].sort((a, b) => a.localeCompare(b));
      return json({
        period: { from: period.from, to: period.to },
        filters: { species, vesselId },
        site: rollup.site,
        byMonth: rollup.byMonth,
        byVessel: rollup.byVessel.map((row) => ({
          ...row,
          vessel: vessels.get(row.vesselId) ?? null,
        })),
        counts: rollup.counts,
        minTrips: rollup.minTrips,
        speciesOptions,
        simulated: rollup.counts.simulatedTrips > 0,
        truncated: trips.length === MAX_TRIPS,
        serverTime: now.toISOString(),
      });
    },
  );
}
