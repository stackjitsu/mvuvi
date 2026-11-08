import { prisma } from "@/db/client";
import {
  BMU_READ_CAPABILITIES,
  BMU_WRITE_CAPABILITIES,
  isUniqueConflict,
  json,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  runIdempotentMutation,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import {
  parseVesselInput,
  requestHash,
} from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

const vesselSelect = {
  id: true,
  label: true,
  registrationRef: true,
  vesselType: true,
  active: true,
  createdAt: true,
  ownerParticipant: { select: { id: true, displayName: true } },
  trackers: {
    where: { active: true },
    select: { deviceId: true, source: true, pairedAt: true },
    take: 1,
  },
  trips: {
    where: { status: "dispatched" },
    select: { id: true },
    take: 1,
  },
} as const;

type VesselRow = {
  id: string;
  label: string;
  registrationRef: string;
  vesselType: string | null;
  active: boolean;
  createdAt: Date;
  ownerParticipant: { id: string; displayName: string } | null;
  trackers: Array<{ deviceId: string; source: string; pairedAt: Date }>;
  trips: Array<{ id: string }>;
};

function presentVessel(vessel: VesselRow) {
  const tracker = vessel.trackers[0] ?? null;
  return {
    id: vessel.id,
    label: vessel.label,
    registrationRef: vessel.registrationRef,
    vesselType: vessel.vesselType,
    active: vessel.active,
    createdAt: vessel.createdAt.toISOString(),
    owner: vessel.ownerParticipant,
    tracker: tracker
      ? {
          deviceId: tracker.deviceId,
          source: tracker.source,
          simulated: tracker.source === "wokwi_simulated",
          pairedAt: tracker.pairedAt.toISOString(),
        }
      : null,
    openTripId: vessel.trips[0]?.id ?? null,
  };
}

export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "VESSELS_UNAVAILABLE", message: "Vessels could not be loaded." },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      const vessels = await prisma.vessel.findMany({
        where: { homeSiteId: siteId },
        orderBy: [{ label: "asc" }, { id: "asc" }],
        take: 200,
        select: vesselSelect,
      });
      return json({ items: vessels.map(presentVessel) });
    },
  );
}

export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    { code: "VESSEL_SAVE_FAILED", message: "The vessel could not be saved." },
    async (actor) => {
      const { siteId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parseVesselInput(await readJsonBody(request));
      if (!input)
        throw new TripApiError(
          400,
          "INVALID_VESSEL",
          "Give the vessel a label and registration reference.",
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
        "vessel.register",
        requestHash(`vessel.register:${siteId}`, input),
        async (tx) => {
          if (input.ownerParticipantId) {
            const owner = await tx.landingParticipant.findFirst({
              where: { id: input.ownerParticipantId, siteId },
              select: { id: true },
            });
            if (!owner)
              throw new TripApiError(
                404,
                "PARTICIPANT_NOT_FOUND",
                "The owner is not a participant at this site.",
              );
          }
          const existing = await tx.vessel.findUnique({
            where: {
              homeSiteId_registrationRef: {
                homeSiteId: siteId,
                registrationRef: input.registrationRef,
              },
            },
            select: { id: true },
          });
          if (existing)
            throw new TripApiError(
              409,
              "VESSEL_ALREADY_REGISTERED",
              "A vessel with this registration reference is already registered here.",
            );
          try {
            const vessel = await tx.vessel.create({
              data: {
                homeSiteId: siteId,
                label: input.label,
                registrationRef: input.registrationRef,
                vesselType: input.vesselType,
                ownerParticipantId: input.ownerParticipantId,
                registeredById: actor.userId,
              },
              select: vesselSelect,
            });
            return { status: 201, body: { vessel: presentVessel(vessel) } };
          } catch (cause) {
            if (isUniqueConflict(cause))
              throw new TripApiError(
                409,
                "VESSEL_ALREADY_REGISTERED",
                "A vessel with this registration reference is already registered here.",
              );
            throw cause;
          }
        },
      );
    },
  );
}
