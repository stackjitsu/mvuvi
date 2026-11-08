import { tripReference } from "@/server/application/trips/presenters";

// Review rules and JSON shapes for protected-area alerts
// (docs/contracts/protected-area-alerts-v1.md). An alert is evidence for the
// home BMU, never an enforcement finding.

export type ZoneAlertState = "open" | "acknowledged" | "dismissed_with_reason";

export type ZoneReviewInput =
  { action: "acknowledge" } | { action: "dismiss"; reason: string };

export function parseZoneReviewInput(value: unknown): ZoneReviewInput | null {
  if (typeof value !== "object" || value === null) return null;
  const { action, reason } = value as { action?: unknown; reason?: unknown };
  if (action === "acknowledge") return { action };
  if (action === "dismiss" && typeof reason === "string") {
    const trimmed = reason.trim().replace(/\s+/g, " ");
    if (trimmed.length >= 3 && trimmed.length <= 500)
      return { action, reason: trimmed };
  }
  return null;
}

/**
 * open → acknowledged | dismissed_with_reason; acknowledged → dismissed.
 * Acknowledging an already acknowledged alert is a no-op (keeps the first
 * reviewer). A dismissed alert is final in v1.
 */
export function nextZoneAlertState(
  current: ZoneAlertState,
  input: ZoneReviewInput,
): { state: ZoneAlertState; changed: boolean } | { error: "ALERT_DISMISSED" } {
  if (current === "dismissed_with_reason") return { error: "ALERT_DISMISSED" };
  if (input.action === "acknowledge")
    return { state: "acknowledged", changed: current === "open" };
  return { state: "dismissed_with_reason", changed: true };
}

export const ALERT_STATE_RANK: Record<string, number> = {
  open: 0,
  acknowledged: 1,
  dismissed_with_reason: 2,
};

export const zoneAlertSelect = {
  id: true,
  tripId: true,
  protectedAreaId: true,
  firstEventId: true,
  firstCapturedAt: true,
  lastCapturedAt: true,
  pointCount: true,
  simulated: true,
  state: true,
  acknowledgedAt: true,
  reason: true,
  createdAt: true,
  acknowledgedBy: { select: { name: true } },
  protectedArea: {
    select: {
      id: true,
      name: true,
      source: true,
      wdpaId: true,
      designation: true,
      iucnCategory: true,
      realm: true,
      synthetic: true,
      sourceVersion: true,
      licence: true,
      attribution: true,
    },
  },
  trip: {
    select: {
      id: true,
      recordNumber: true,
      createdAt: true,
      vessel: { select: { id: true, label: true, registrationRef: true } },
    },
  },
} as const;

type AlertRow = {
  id: string;
  tripId: string;
  protectedAreaId: string;
  firstEventId: string;
  firstCapturedAt: Date;
  lastCapturedAt: Date;
  pointCount: number;
  simulated: boolean;
  state: string;
  acknowledgedAt: Date | null;
  reason: string | null;
  createdAt: Date;
  acknowledgedBy: { name: string } | null;
  protectedArea: {
    id: string;
    name: string;
    source: string;
    wdpaId: string | null;
    designation: string | null;
    iucnCategory: string | null;
    realm: string | null;
    synthetic: boolean;
    sourceVersion: string;
    licence: string;
    attribution: string;
  };
  trip: {
    id: string;
    recordNumber: number;
    createdAt: Date;
    vessel: { id: string; label: string; registrationRef: string };
  };
};

export function presentZoneAlert(alert: AlertRow) {
  return {
    id: alert.id,
    tripId: alert.tripId,
    tripReference: tripReference(alert.trip),
    vessel: alert.trip.vessel,
    area: alert.protectedArea,
    firstEventId: alert.firstEventId,
    firstCapturedAt: alert.firstCapturedAt.toISOString(),
    lastCapturedAt: alert.lastCapturedAt.toISOString(),
    pointCount: alert.pointCount,
    simulated: alert.simulated,
    state: alert.state as ZoneAlertState,
    reviewedAt: alert.acknowledgedAt?.toISOString() ?? null,
    reviewedByName: alert.acknowledgedBy?.name ?? null,
    reason: alert.reason,
    /** Points were reported inside the area after the BMU reviewed it. */
    newPointsSinceReview:
      alert.acknowledgedAt !== null &&
      alert.lastCapturedAt > alert.acknowledgedAt,
  };
}
