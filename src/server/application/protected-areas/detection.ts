import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import {
  FRESH_POSITION_MAX_AGE_MS,
  isPositionFresh,
} from "@/server/application/trips/tracker-event";
import {
  inBoundingBox,
  parseAreaGeometry,
  pointInGeometry,
  type AreaGeometry,
  type BoundingBox,
} from "./geometry";

// Protected-area detection (docs/contracts/protected-area-alerts-v1.md).
// Only a fix that was fresh at receipt, on an event attached to a trip, can
// create or extend an alert. Stale, delayed or null positions never do.

export type ZonePoint = {
  /** Server id of the stored TrackerEvent. */
  eventId: string;
  tripId: string | null;
  latitude: number | null;
  longitude: number | null;
  fixCapturedAt: Date | null;
  currentFix: boolean;
  positionAgeAtReceiptMs: number | null;
  simulated: boolean;
};

export type CandidateArea = { id: string } & BoundingBox & {
    geometry: AreaGeometry;
  };

type FreshPoint = ZonePoint & {
  tripId: string;
  latitude: number;
  longitude: number;
  fixCapturedAt: Date;
};

/** Whether a stored point may be tested against protected areas at all. */
export function isZoneEligible(point: ZonePoint): point is FreshPoint {
  return (
    point.tripId !== null &&
    point.latitude !== null &&
    point.longitude !== null &&
    point.fixCapturedAt !== null &&
    isPositionFresh(point.currentFix, point.positionAgeAtReceiptMs)
  );
}

/** Bbox prefilter then ray casting; returns the ids of areas containing the point. */
export function areasContaining(
  areas: CandidateArea[],
  latitude: number,
  longitude: number,
): string[] {
  return areas
    .filter(
      (area) =>
        inBoundingBox(area, latitude, longitude) &&
        pointInGeometry(area.geometry, latitude, longitude),
    )
    .map((area) => area.id);
}

/** Parses stored rows; rows with invalid geometry are ignored, never guessed. */
export function toCandidateAreas(
  rows: Array<{ id: string; geometry: unknown }>,
): CandidateArea[] {
  const areas: CandidateArea[] = [];
  for (const row of rows) {
    const parsed = parseAreaGeometry(row.geometry);
    if (parsed.ok)
      areas.push({ id: row.id, geometry: parsed.geometry, ...parsed.bbox });
  }
  return areas;
}

type ZoneClient = Pick<
  Prisma.TransactionClient,
  "protectedArea" | "$executeRaw"
>;

/**
 * Called inside the tracker-ingestion transaction right after the event row
 * is created. Replays never reach this (they return before the insert) and a
 * racing duplicate insert rolls the whole transaction back, so each stored
 * event is counted at most once. Returns the protected-area ids hit.
 */
export async function recordZoneHits(
  tx: ZoneClient,
  point: ZonePoint,
): Promise<string[]> {
  if (!isZoneEligible(point)) return [];
  const { latitude, longitude } = point;
  const rows = await tx.protectedArea.findMany({
    where: {
      active: true,
      minLatitude: { lte: latitude },
      maxLatitude: { gte: latitude },
      minLongitude: { lte: longitude },
      maxLongitude: { gte: longitude },
    },
    select: {
      id: true,
      geometry: true,
      minLatitude: true,
      maxLatitude: true,
      minLongitude: true,
      maxLongitude: true,
    },
  });
  const hits = areasContaining(toCandidateAreas(rows), latitude, longitude);
  for (const protectedAreaId of hits) {
    // Atomic upsert: concurrent events for the same trip and area cannot
    // both create the row, and counts are incremented in the database.
    await tx.$executeRaw`
      INSERT INTO "trip_zone_alert"
        ("id", "tripId", "protectedAreaId", "firstEventId", "firstCapturedAt",
         "lastCapturedAt", "pointCount", "simulated")
      VALUES (${randomUUID()}, ${point.tripId}, ${protectedAreaId},
        ${point.eventId}, ${point.fixCapturedAt}::timestamptz,
        ${point.fixCapturedAt}::timestamptz, 1, ${point.simulated})
      ON CONFLICT ("tripId", "protectedAreaId") DO UPDATE SET
        "pointCount" = "trip_zone_alert"."pointCount" + 1,
        "firstEventId" = CASE
          WHEN EXCLUDED."firstCapturedAt" < "trip_zone_alert"."firstCapturedAt"
          THEN EXCLUDED."firstEventId" ELSE "trip_zone_alert"."firstEventId" END,
        "firstCapturedAt" = LEAST("trip_zone_alert"."firstCapturedAt", EXCLUDED."firstCapturedAt"),
        "lastCapturedAt" = GREATEST("trip_zone_alert"."lastCapturedAt", EXCLUDED."lastCapturedAt"),
        "simulated" = "trip_zone_alert"."simulated" OR EXCLUDED."simulated"`;
  }
  return hits;
}

export type ZoneAggregate = {
  tripId: string;
  protectedAreaId: string;
  firstEventId: string;
  firstCapturedAt: Date;
  lastCapturedAt: Date;
  pointCount: number;
  simulated: boolean;
};

/**
 * Pure aggregation used by the backfill: the same eligibility and geometry
 * rules as ingestion, each event counted once (duplicates by id ignored).
 */
export function aggregateZoneHits(
  points: ZonePoint[],
  areas: CandidateArea[],
): ZoneAggregate[] {
  const seen = new Set<string>();
  const byKey = new Map<string, ZoneAggregate>();
  for (const point of points) {
    if (seen.has(point.eventId) || !isZoneEligible(point)) continue;
    seen.add(point.eventId);
    for (const protectedAreaId of areasContaining(
      areas,
      point.latitude,
      point.longitude,
    )) {
      const key = `${point.tripId}\u0000${protectedAreaId}`;
      const current = byKey.get(key);
      const at = point.fixCapturedAt;
      if (!current) {
        byKey.set(key, {
          tripId: point.tripId,
          protectedAreaId,
          firstEventId: point.eventId,
          firstCapturedAt: at,
          lastCapturedAt: at,
          pointCount: 1,
          simulated: point.simulated,
        });
        continue;
      }
      current.pointCount += 1;
      current.simulated ||= point.simulated;
      if (at < current.firstCapturedAt) {
        current.firstCapturedAt = at;
        current.firstEventId = point.eventId;
      }
      if (at > current.lastCapturedAt) current.lastCapturedAt = at;
    }
  }
  return [...byKey.values()];
}

type BackfillClient = Pick<
  Prisma.TransactionClient,
  "protectedArea" | "trackerEvent" | "$executeRaw"
>;

const BACKFILL_PAGE = 5_000;

/**
 * Recomputes alerts from stored trip events (all trips, or one) and writes
 * absolute counts. Review state, reviewer and reason are kept. Running it
 * twice gives the same result. Alerts are never deleted here.
 */
export async function backfillTripZoneAlerts(
  client: BackfillClient,
  options: { tripId?: string } = {},
): Promise<{ eventsScanned: number; alertsWritten: number }> {
  const areas = toCandidateAreas(
    await client.protectedArea.findMany({
      where: { active: true },
      select: { id: true, geometry: true },
    }),
  );
  const points: ZonePoint[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await client.trackerEvent.findMany({
      where: {
        tripId: options.tripId ?? { not: null },
        latitude: { not: null },
        longitude: { not: null },
        fixCapturedAt: { not: null },
        currentFix: true,
        positionAgeAtReceiptMs: { lte: FRESH_POSITION_MAX_AGE_MS },
      },
      orderBy: { id: "asc" },
      take: BACKFILL_PAGE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      select: {
        id: true,
        tripId: true,
        latitude: true,
        longitude: true,
        fixCapturedAt: true,
        currentFix: true,
        positionAgeAtReceiptMs: true,
        simulated: true,
      },
    });
    for (const row of page) points.push({ ...row, eventId: row.id });
    if (page.length < BACKFILL_PAGE) break;
    cursor = page[page.length - 1].id;
  }
  const aggregates = aggregateZoneHits(points, areas);
  for (const alert of aggregates) {
    await client.$executeRaw`
      INSERT INTO "trip_zone_alert"
        ("id", "tripId", "protectedAreaId", "firstEventId", "firstCapturedAt",
         "lastCapturedAt", "pointCount", "simulated")
      VALUES (${randomUUID()}, ${alert.tripId}, ${alert.protectedAreaId},
        ${alert.firstEventId}, ${alert.firstCapturedAt}::timestamptz,
        ${alert.lastCapturedAt}::timestamptz, ${alert.pointCount},
        ${alert.simulated})
      ON CONFLICT ("tripId", "protectedAreaId") DO UPDATE SET
        "pointCount" = EXCLUDED."pointCount",
        "firstEventId" = EXCLUDED."firstEventId",
        "firstCapturedAt" = EXCLUDED."firstCapturedAt",
        "lastCapturedAt" = EXCLUDED."lastCapturedAt",
        "simulated" = EXCLUDED."simulated"`;
  }
  return { eventsScanned: points.length, alertsWritten: aggregates.length };
}
