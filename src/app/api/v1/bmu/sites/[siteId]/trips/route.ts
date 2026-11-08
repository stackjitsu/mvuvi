import { prisma } from "@/db/client";
import {
  BMU_READ_CAPABILITIES,
  BMU_WRITE_CAPABILITIES,
  fail,
  isUniqueConflict,
  json,
  readJsonBody,
  requireIdempotencyKey,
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
  tripReference,
} from "@/server/application/trips/presenters";
import {
  checkDispatchTimes,
  parseDispatchInput,
  parseStatusFilter,
  requestHash,
  type TripStatusFilter,
} from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

const INCIDENT_RANK: Record<string, number> = {
  open: 0,
  acknowledged: 1,
  cancelled: 2,
};

function statusWhere(filter: TripStatusFilter, now: Date) {
  switch (filter) {
    case "open":
      return { status: "dispatched" };
    case "dispatched":
      return { status: "dispatched", expectedReturnAt: { gte: now } };
    case "overdue":
      return { status: "dispatched", expectedReturnAt: { lt: now } };
    case "returned":
    case "closed_without_landing":
      return { status: filter };
    default:
      return {};
  }
}

// Trips departing this BMU, plus the home-BMU SOS incidents (shown first in
// the UI) and tracker events not attached to any trip ("unassigned").
export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "TRIPS_UNAVAILABLE", message: "Trips could not be loaded." },
    async (actor) => {
      const { siteId } = await context.params;
      const capabilities = await requireSiteCapability(
        siteId,
        actor.userId,
        BMU_READ_CAPABILITIES,
      );
      const now = new Date();
      const filter = parseStatusFilter(
        new URL(request.url).searchParams.get("status"),
      );
      const trips = await prisma.trip.findMany({
        where: { siteId, ...statusWhere(filter, now) },
        orderBy: [{ dispatchedAt: "desc" }, { id: "desc" }],
        take: 100,
        include: {
          vessel: {
            select: {
              id: true,
              label: true,
              registrationRef: true,
              trackers: { where: { active: true }, select: { source: true } },
            },
          },
        },
      });
      const tripIds = trips.map((trip) => trip.id);
      const [lastPositions, openSos, incidents, siteVessels] =
        await Promise.all([
          tripIds.length
            ? prisma.trackerEvent.findMany({
                where: { tripId: { in: tripIds }, latitude: { not: null } },
                orderBy: [{ tripId: "asc" }, { capturedAt: "desc" }],
                distinct: ["tripId"],
                select: { ...positionSelect, tripId: true },
              })
            : Promise.resolve([]),
          tripIds.length
            ? prisma.tripSosIncident.groupBy({
                by: ["tripId"],
                where: { tripId: { in: tripIds }, state: "open" },
                _count: { _all: true },
              })
            : Promise.resolve([]),
          prisma.tripSosIncident.findMany({
            where: { vessel: { homeSiteId: siteId } },
            orderBy: [{ lastEventAt: "desc" }, { id: "desc" }],
            take: 50,
            select: incidentSelect,
          }),
          prisma.vessel.findMany({
            where: { homeSiteId: siteId },
            select: { id: true },
          }),
        ]);
      const vesselIds = siteVessels.map((vessel) => vessel.id);
      const [unassignedCount, unassigned] = vesselIds.length
        ? await Promise.all([
            prisma.trackerEvent.count({
              where: { vesselId: { in: vesselIds }, tripId: null },
            }),
            prisma.trackerEvent.findMany({
              where: { vesselId: { in: vesselIds }, tripId: null },
              orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
              take: 20,
              select: { ...positionSelect, deviceId: true, vesselId: true },
            }),
          ])
        : [0, []];

      const positionByTrip = new Map(
        lastPositions.map((event) => [event.tripId, presentPosition(event)]),
      );
      const sosByTrip = new Map(
        openSos.map((row) => [row.tripId, row._count._all]),
      );
      return json({
        items: trips.map((trip) => {
          const lastPosition = positionByTrip.get(trip.id) ?? null;
          return presentTrip(trip, now, {
            vessel: {
              id: trip.vessel.id,
              label: trip.vessel.label,
              registrationRef: trip.vessel.registrationRef,
            },
            simulated:
              lastPosition?.simulated === true ||
              trip.vessel.trackers.some(
                (tracker) => tracker.source === "wokwi_simulated",
              ),
            lastPosition,
            openSosCount: sosByTrip.get(trip.id) ?? 0,
          });
        }),
        incidents: incidents
          .map(presentIncident)
          .sort(
            (a, b) =>
              (INCIDENT_RANK[a.state] ?? 3) - (INCIDENT_RANK[b.state] ?? 3),
          ),
        unassigned: {
          count: unassignedCount,
          items: unassigned.map((event) => ({
            eventId: event.eventId,
            deviceId: event.deviceId,
            vesselId: event.vesselId,
            kind: event.kind,
            simulated: event.simulated,
            capturedAt: event.capturedAt?.toISOString() ?? null,
            receivedAt: event.receivedAt.toISOString(),
            position: presentPosition(event),
          })),
        },
        filter,
        capabilities,
        serverTime: now.toISOString(),
      });
    },
  );
}

export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "TRIP_SAVE_FAILED", message: "The trip could not be saved." },
    async (actor) => {
      const { siteId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseDispatchInput(await readJsonBody(request));
      if (!input)
        throw new TripApiError(
          400,
          "INVALID_TRIP",
          "Choose a vessel and an expected return time.",
        );
      await requireSiteCapability(
        siteId,
        actor.userId,
        BMU_WRITE_CAPABILITIES,
        "Landing attendant access is required for this site.",
      );
      const hash = requestHash(`trip.dispatch:${siteId}`, input);
      const replay = async () => {
        const previous = await prisma.trip.findUnique({
          where: {
            dispatchedById_idempotencyKey: {
              dispatchedById: actor.userId,
              idempotencyKey,
            },
          },
        });
        if (!previous) return null;
        if (previous.requestHash !== hash)
          return fail(
            409,
            "IDEMPOTENCY_CONFLICT",
            "This key was already used for a different trip.",
          );
        return json({ trip: presentTrip(previous, new Date()), replay: true });
      };
      const earlier = await replay();
      if (earlier) return earlier;

      const vessel = await prisma.vessel.findFirst({
        where: { id: input.vesselId, homeSiteId: siteId, active: true },
        select: { id: true, label: true, registrationRef: true },
      });
      if (!vessel)
        throw new TripApiError(
          404,
          "VESSEL_NOT_FOUND",
          "The vessel is not registered at this BMU.",
        );
      const now = new Date();
      const dispatchedAt = input.dispatchedAt
        ? new Date(input.dispatchedAt)
        : now;
      const expectedReturnAt = new Date(input.expectedReturnAt);
      const timeError = checkDispatchTimes(dispatchedAt, expectedReturnAt, now);
      if (timeError)
        throw new TripApiError(
          400,
          timeError,
          timeError === "DISPATCH_TIME_INVALID"
            ? "The departure time must be within the last 7 days and not in the future."
            : "The expected return must be after departure and within 14 days.",
        );

      try {
        const trip = await prisma.$transaction(async (tx) => {
          const open = await tx.trip.findFirst({
            where: { vesselId: vessel.id, status: "dispatched" },
            select: { id: true, recordNumber: true, createdAt: true },
          });
          if (open)
            throw new TripApiError(
              409,
              "TRIP_ALREADY_OPEN",
              `This vessel already has an open trip (${tripReference(open)}).`,
            );
          return tx.trip.create({
            data: {
              vesselId: vessel.id,
              siteId,
              dispatchedAt,
              expectedReturnAt,
              crewSize: input.crewSize,
              gearType: input.gearType,
              gearCount: input.gearCount,
              dispatchedById: actor.userId,
              idempotencyKey,
              requestHash: hash,
            },
          });
        });
        return json(
          { trip: presentTrip(trip, now, { vessel }), replay: false },
          201,
        );
      } catch (cause) {
        if (!isUniqueConflict(cause)) throw cause;
        // Either a concurrent request with the same key, or the one-open-trip
        // index caught a concurrent dispatch for the same vessel.
        const raced = await replay();
        if (raced) return raced;
        throw new TripApiError(
          409,
          "TRIP_ALREADY_OPEN",
          "This vessel already has an open trip.",
        );
      }
    },
  );
}
