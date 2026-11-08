import { formatRecordNumber } from "@/lib/record-number";
import { isPositionFresh } from "./tracker-event";
import { deriveTripStatus, hoursAtSea } from "./trip-rules";

// JSON shapes returned by the BMU trip API. Dates are ISO strings; the
// `simulated` flag is carried everywhere so the UI can label it.

export function tripReference(trip: { recordNumber: number; createdAt: Date }) {
  return formatRecordNumber("trip", trip.recordNumber, trip.createdAt);
}

type TripRow = {
  id: string;
  recordNumber: number;
  createdAt: Date;
  vesselId: string;
  siteId: string;
  status: string;
  dispatchedAt: Date;
  expectedReturnAt: Date;
  returnedAt: Date | null;
  closedAt: Date | null;
  closeReason: string | null;
  landingId: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
};

export function presentTrip(
  trip: TripRow,
  now: Date,
  extra: {
    vessel?: { id: string; label: string; registrationRef: string };
    simulated?: boolean;
    lastPosition?: PresentedPosition | null;
    openSosCount?: number;
  } = {},
) {
  return {
    id: trip.id,
    reference: tripReference(trip),
    vesselId: trip.vesselId,
    vessel: extra.vessel ?? null,
    siteId: trip.siteId,
    status: deriveTripStatus(trip, now),
    dispatchedAt: trip.dispatchedAt.toISOString(),
    expectedReturnAt: trip.expectedReturnAt.toISOString(),
    returnedAt: trip.returnedAt?.toISOString() ?? null,
    closedAt: trip.closedAt?.toISOString() ?? null,
    closeReason: trip.closeReason,
    landingId: trip.landingId,
    crewSize: trip.crewSize,
    gearType: trip.gearType,
    gearCount: trip.gearCount,
    hoursAtSea: hoursAtSea(trip),
    simulated: extra.simulated ?? false,
    lastPosition: extra.lastPosition ?? null,
    openSosCount: extra.openSosCount ?? 0,
  };
}

export type PresentedPosition = {
  eventId: string;
  kind: string;
  latitude: number;
  longitude: number;
  fixCapturedAt: string | null;
  capturedAt: string | null;
  receivedAt: string;
  positionAgeAtReceiptMs: number | null;
  /** True only for a current fix that was fresh when received. */
  fresh: boolean;
  simulated: boolean;
};

export function presentPosition(event: {
  eventId: string;
  kind: string;
  latitude: number | null;
  longitude: number | null;
  fixCapturedAt: Date | null;
  capturedAt: Date | null;
  receivedAt: Date;
  positionAgeAtReceiptMs: number | null;
  currentFix: boolean;
  simulated: boolean;
}): PresentedPosition | null {
  if (event.latitude === null || event.longitude === null) return null;
  return {
    eventId: event.eventId,
    kind: event.kind,
    latitude: event.latitude,
    longitude: event.longitude,
    fixCapturedAt: event.fixCapturedAt?.toISOString() ?? null,
    capturedAt: event.capturedAt?.toISOString() ?? null,
    receivedAt: event.receivedAt.toISOString(),
    positionAgeAtReceiptMs: event.positionAgeAtReceiptMs,
    fresh: isPositionFresh(event.currentFix, event.positionAgeAtReceiptMs),
    simulated: event.simulated,
  };
}

export function presentIncident(incident: {
  id: string;
  tripId: string | null;
  vesselId: string;
  deviceId: string;
  incidentId: string;
  state: string;
  simulated: boolean;
  openedAt: Date;
  lastEventAt: Date;
  lastLatitude: number | null;
  lastLongitude: number | null;
  lastFixCapturedAt: Date | null;
  lastPositionAgeMs: number | null;
  acknowledgedAt: Date | null;
  cancelledAt: Date | null;
  vessel?: { label: string; registrationRef: string };
  acknowledgedBy?: { name: string } | null;
}) {
  return {
    id: incident.id,
    tripId: incident.tripId,
    vesselId: incident.vesselId,
    vessel: incident.vessel
      ? {
          label: incident.vessel.label,
          registrationRef: incident.vessel.registrationRef,
        }
      : null,
    deviceId: incident.deviceId,
    incidentId: incident.incidentId,
    state: incident.state,
    simulated: incident.simulated,
    openedAt: incident.openedAt.toISOString(),
    lastEventAt: incident.lastEventAt.toISOString(),
    lastPosition:
      incident.lastLatitude === null || incident.lastLongitude === null
        ? null
        : {
            latitude: incident.lastLatitude,
            longitude: incident.lastLongitude,
            fixCapturedAt: incident.lastFixCapturedAt?.toISOString() ?? null,
            positionAgeAtReceiptMs: incident.lastPositionAgeMs,
          },
    acknowledgedAt: incident.acknowledgedAt?.toISOString() ?? null,
    acknowledgedByName: incident.acknowledgedBy?.name ?? null,
    cancelledAt: incident.cancelledAt?.toISOString() ?? null,
  };
}

export const incidentSelect = {
  id: true,
  tripId: true,
  vesselId: true,
  deviceId: true,
  incidentId: true,
  state: true,
  simulated: true,
  openedAt: true,
  lastEventAt: true,
  lastLatitude: true,
  lastLongitude: true,
  lastFixCapturedAt: true,
  lastPositionAgeMs: true,
  acknowledgedAt: true,
  cancelledAt: true,
  vessel: { select: { label: true, registrationRef: true } },
  acknowledgedBy: { select: { name: true } },
} as const;

export const positionSelect = {
  eventId: true,
  kind: true,
  latitude: true,
  longitude: true,
  fixCapturedAt: true,
  capturedAt: true,
  receivedAt: true,
  positionAgeAtReceiptMs: true,
  currentFix: true,
  simulated: true,
} as const;
