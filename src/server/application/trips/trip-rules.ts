import { createHash } from "node:crypto";
import type { ParsedTrackerEvent } from "./tracker-event";
import { isIsoInstant, positionAgeAtReceiptMs } from "./tracker-event";

// Pure trip rules from docs/contracts/vessel-trips-v1.md. Persistence lives in
// the route handlers; everything here is deterministic for a given `now`.

export type StoredTripStatus =
  "dispatched" | "returned" | "closed_without_landing";
export type TripStatus = StoredTripStatus | "overdue";

export const TRIP_STATUS_FILTERS = [
  "open",
  "dispatched",
  "overdue",
  "returned",
  "closed_without_landing",
  "all",
] as const;
export type TripStatusFilter = (typeof TRIP_STATUS_FILTERS)[number];

export const MAX_TRIP_HOURS = 14 * 24;
/** A dispatch may be recorded shortly after the boat left, never far ahead. */
const MAX_DISPATCH_FUTURE_MS = 10 * 60 * 1000;
const MAX_DISPATCH_PAST_MS = 7 * 24 * 60 * 60 * 1000;

/** overdue is derived on read: still open and past expectedReturnAt. */
export function deriveTripStatus(
  trip: { status: string; expectedReturnAt: Date | string },
  now: Date,
): TripStatus {
  if (trip.status !== "dispatched") return trip.status as StoredTripStatus;
  return now.getTime() > new Date(trip.expectedReturnAt).getTime()
    ? "overdue"
    : "dispatched";
}

export function isOpenTripStatus(status: string): boolean {
  return status === "dispatched" || status === "overdue";
}

export function matchesStatusFilter(
  status: TripStatus,
  filter: TripStatusFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "open") return isOpenTripStatus(status);
  return status === filter;
}

export function parseStatusFilter(value: string | null): TripStatusFilter {
  return TRIP_STATUS_FILTERS.includes(value as TripStatusFilter)
    ? (value as TripStatusFilter)
    : "all";
}

/** [dispatchedAt, returnedAt or now], inclusive. */
export function isWithinTripWindow(
  capturedAt: Date | string,
  trip: { dispatchedAt: Date | string; returnedAt?: Date | string | null },
  now: Date,
): boolean {
  const at = new Date(capturedAt).getTime();
  const start = new Date(trip.dispatchedAt).getTime();
  const end = trip.returnedAt
    ? new Date(trip.returnedAt).getTime()
    : now.getTime();
  return Number.isFinite(at) && at >= start && at <= end;
}

/**
 * Attach an event to the vessel's open trip only when it was captured inside
 * that trip's window; otherwise it is stored unassigned (tripId = null).
 */
export function selectTripForEvent(
  openTrip: {
    id: string;
    status: string;
    dispatchedAt: Date;
    returnedAt: Date | null;
  } | null,
  capturedAt: string,
  now: Date,
): string | null {
  if (!openTrip || openTrip.status !== "dispatched") return null;
  return isWithinTripWindow(capturedAt, openTrip, now) ? openTrip.id : null;
}

/** Hours at sea for returned trips only. */
export function hoursAtSea(trip: {
  status: string;
  dispatchedAt: Date | string;
  returnedAt: Date | string | null;
}): number | null {
  if (trip.status !== "returned" || !trip.returnedAt) return null;
  const ms =
    new Date(trip.returnedAt).getTime() - new Date(trip.dispatchedAt).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return ms / 3_600_000;
}

export type SpeciesCpue = {
  speciesName: string;
  netKg: number;
  kgPerHour: number;
};

/**
 * CPUE per species = landed net kg / hoursAtSea. Never computed for a trip
 * without a linked landing or without positive hours at sea.
 */
export function cpueBySpecies(
  batches: Array<{ speciesName: string; netKg: number | string }> | null,
  hours: number | null,
): SpeciesCpue[] | null {
  if (!batches || hours === null || !(hours > 0)) return null;
  const totals = new Map<string, number>();
  for (const batch of batches) {
    const kg = Number(batch.netKg);
    if (!Number.isFinite(kg)) continue;
    totals.set(batch.speciesName, (totals.get(batch.speciesName) ?? 0) + kg);
  }
  return [...totals.entries()]
    .map(([speciesName, netKg]) => ({
      speciesName,
      netKg: round(netKg, 3),
      kgPerHour: round(netKg / hours, 3),
    }))
    .sort((a, b) => a.speciesName.localeCompare(b.speciesName));
}

export type SosIncidentState = {
  state: "open" | "acknowledged" | "cancelled";
  openedAt: Date;
  lastEventAt: Date;
  lastLatitude: number | null;
  lastLongitude: number | null;
  lastFixCapturedAt: Date | null;
  lastPositionAgeMs: number | null;
  acknowledgedAt: Date | null;
  cancelledAt: Date | null;
};

/**
 * Applies one sos / sos_cancelled event to an incident. Receipt never
 * acknowledges. A cancelled incident stays cancelled; delayed (older) events
 * do not overwrite a newer last position.
 */
export function applySosEvent(
  previous: SosIncidentState | null,
  event: Pick<ParsedTrackerEvent, "kind" | "capturedAt" | "lastPosition">,
  receivedAt: Date,
): SosIncidentState | null {
  if (event.kind === "position") return previous;
  const capturedAt = new Date(event.capturedAt);
  const base: SosIncidentState = previous ?? {
    state: "open",
    openedAt: capturedAt,
    lastEventAt: capturedAt,
    lastLatitude: null,
    lastLongitude: null,
    lastFixCapturedAt: null,
    lastPositionAgeMs: null,
    acknowledgedAt: null,
    cancelledAt: null,
  };
  const next: SosIncidentState = { ...base };
  if (capturedAt.getTime() < next.openedAt.getTime())
    next.openedAt = capturedAt;
  const isNewest = !previous || capturedAt >= previous.lastEventAt;
  if (isNewest) {
    next.lastEventAt = capturedAt;
    const position = event.lastPosition;
    if (position) {
      const fixAt = new Date(position.fixCapturedAt);
      if (!next.lastFixCapturedAt || fixAt >= next.lastFixCapturedAt) {
        next.lastLatitude = position.latitude;
        next.lastLongitude = position.longitude;
        next.lastFixCapturedAt = fixAt;
        next.lastPositionAgeMs = positionAgeAtReceiptMs(position, receivedAt);
      }
    }
  }
  if (event.kind === "sos_cancelled" && !next.cancelledAt) {
    next.cancelledAt = capturedAt;
  }
  next.state = next.cancelledAt
    ? "cancelled"
    : next.acknowledgedAt
      ? "acknowledged"
      : "open";
  return next;
}

// ---------- request bodies ----------

export type VesselInput = {
  label: string;
  registrationRef: string;
  vesselType: string | null;
  ownerParticipantId: string | null;
};

export function parseVesselInput(value: unknown): VesselInput | null {
  if (!isRecord(value)) return null;
  const label = text(value.label, 1, 60);
  const registrationRef = text(value.registrationRef, 1, 60);
  const vesselType = optionalText(value.vesselType, 60);
  const ownerParticipantId = optionalText(value.ownerParticipantId, 64);
  if (!label || !registrationRef) return null;
  if (vesselType === undefined || ownerParticipantId === undefined) return null;
  return { label, registrationRef, vesselType, ownerParticipantId };
}

export type PairInput =
  | {
      action: "pair";
      deviceId: string;
      source: "wokwi_simulated" | "device";
    }
  | { action: "unpair" };

export function parsePairInput(value: unknown): PairInput | null {
  if (!isRecord(value)) return null;
  if (value.action === "unpair") return { action: "unpair" };
  if (value.action !== "pair") return null;
  const deviceId = text(value.deviceId, 1, 128);
  if (!deviceId || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(deviceId)) return null;
  const source = value.source ?? "wokwi_simulated";
  if (source !== "wokwi_simulated" && source !== "device") return null;
  return { action: "pair", deviceId, source };
}

export type DispatchInput = {
  vesselId: string;
  dispatchedAt: string | null;
  expectedReturnAt: string;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
};

export function parseDispatchInput(value: unknown): DispatchInput | null {
  if (!isRecord(value)) return null;
  const vesselId = text(value.vesselId, 1, 64);
  if (!vesselId || !isIsoInstant(value.expectedReturnAt)) return null;
  const dispatchedAt =
    value.dispatchedAt === undefined || value.dispatchedAt === null
      ? null
      : isIsoInstant(value.dispatchedAt)
        ? value.dispatchedAt
        : undefined;
  if (dispatchedAt === undefined) return null;
  const crewSize = optionalInteger(value.crewSize, 0, 200);
  const gearCount = optionalInteger(value.gearCount, 0, 10_000);
  const gearType = optionalText(value.gearType, 120);
  if (crewSize === undefined || gearCount === undefined) return null;
  if (gearType === undefined) return null;
  return {
    vesselId,
    dispatchedAt,
    expectedReturnAt: value.expectedReturnAt,
    crewSize,
    gearType,
    gearCount,
  };
}

/** Checks dispatch times against the server clock. Returns an error code. */
export function checkDispatchTimes(
  dispatchedAt: Date,
  expectedReturnAt: Date,
  now: Date,
): "DISPATCH_TIME_INVALID" | "EXPECTED_RETURN_INVALID" | null {
  if (
    dispatchedAt.getTime() > now.getTime() + MAX_DISPATCH_FUTURE_MS ||
    dispatchedAt.getTime() < now.getTime() - MAX_DISPATCH_PAST_MS
  )
    return "DISPATCH_TIME_INVALID";
  const span = expectedReturnAt.getTime() - dispatchedAt.getTime();
  if (span <= 0 || span > MAX_TRIP_HOURS * 3_600_000)
    return "EXPECTED_RETURN_INVALID";
  return null;
}

export function parseCloseInput(value: unknown): { reason: string } | null {
  if (!isRecord(value)) return null;
  const reason = text(value.reason, 3, 500);
  return reason ? { reason } : null;
}

export function parseLandingLinkInput(
  value: unknown,
): { landingId: string } | null {
  if (!isRecord(value)) return null;
  const landingId = text(value.landingId, 1, 64);
  return landingId ? { landingId } : null;
}

/** sha256 of a canonical request body plus its target, for idempotency. */
export function requestHash(scope: string, body: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify({ scope, body }))
    .digest("hex");
}

export function readIdempotencyKey(headers: Headers): string | null {
  const key = headers.get("Idempotency-Key")?.trim();
  return key && key.length <= 128 ? key : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, min: number, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
}

/** undefined = invalid, null = absent. */
function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.length <= max ? trimmed : undefined;
}

function optionalInteger(
  value: unknown,
  min: number,
  max: number,
): number | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  return Number.isSafeInteger(value) &&
    (value as number) >= min &&
    (value as number) <= max
    ? (value as number)
    : undefined;
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
