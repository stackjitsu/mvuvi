import { prisma } from "@/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { hashDeviceCredential } from "./device-credential";
import { fail, isUniqueConflict, json } from "./http";
import {
  dedupDecision,
  MAX_TRACKER_EVENT_BYTES,
  parseTrackerEvent,
  positionAgeAtReceiptMs,
  readBearerCredential,
  trackerPayloadSha256,
  type ParsedTrackerEvent,
} from "./tracker-event";
import { applySosEvent, selectTripForEvent } from "./trip-rules";
import { recordZoneHits } from "@/server/application/protected-areas/detection";

// POST /api/v1/tracker/events. Authenticated by the per-device bearer
// credential issued at pairing; deviceId alone never authorises.
export async function ingestTrackerEvent(
  request: Request,
  now: () => Date = () => new Date(),
): Promise<Response> {
  try {
    const credential = readBearerCredential(request.headers);
    if (!credential) return unauthorised("TRACKER_AUTH_REQUIRED");
    const device = await prisma.trackerDevice.findUnique({
      where: { credentialHash: hashDeviceCredential(credential) },
      select: { deviceId: true, vesselId: true, active: true, source: true },
    });
    if (!device?.active || !device.vesselId)
      return unauthorised("TRACKER_AUTH_INVALID");
    const vesselId = device.vesselId;

    const declared = Number(request.headers.get("content-length") ?? "0");
    if (declared > MAX_TRACKER_EVENT_BYTES) return tooLarge();
    const text = await request.text();
    if (
      text.length === 0 ||
      new TextEncoder().encode(text).byteLength > MAX_TRACKER_EVENT_BYTES
    )
      return tooLarge();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return fail(400, "INVALID_JSON", "Send one valid JSON tracker event.");
    }
    const parsed = parseTrackerEvent(body);
    if (!parsed.ok) return fail(400, parsed.code, parsed.message);
    const event = parsed.event;
    if (event.deviceId !== device.deviceId)
      return fail(
        403,
        "DEVICE_MISMATCH",
        "The event deviceId does not match the authenticated tracker.",
      );

    const payloadSha256 = trackerPayloadSha256(event.raw);
    const key = {
      deviceId_eventId: { deviceId: event.deviceId, eventId: event.eventId },
    };
    const existing = () =>
      prisma.trackerEvent.findUnique({
        where: key,
        select: { id: true, payloadSha256: true, tripId: true },
      });
    const duplicate = (previous: {
      id: string;
      payloadSha256: string;
      tripId: string | null;
    }) =>
      dedupDecision(previous, payloadSha256) === "replay"
        ? json({ id: previous.id, tripId: previous.tripId, replay: true })
        : fail(
            409,
            "EVENT_CONFLICT",
            "This event ID was already received with a different payload.",
          );
    const previous = await existing();
    if (previous) return duplicate(previous);

    const receivedAt = now();
    const openTrip = await prisma.trip.findFirst({
      where: { vesselId, status: "dispatched" },
      orderBy: { dispatchedAt: "desc" },
      select: { id: true, status: true, dispatchedAt: true, returnedAt: true },
    });
    const tripId = selectTripForEvent(openTrip, event.capturedAt, receivedAt);
    const simulated = event.simulated || device.source === "wokwi_simulated";
    const ageMs = positionAgeAtReceiptMs(event.lastPosition, receivedAt);

    try {
      const result = await prisma.$transaction(async (tx) => {
        const stored = await tx.trackerEvent.create({
          data: {
            tripId,
            deviceId: event.deviceId,
            vesselId,
            eventId: event.eventId,
            kind: event.kind,
            simulated,
            capturedAt: new Date(event.capturedAt),
            receivedAt,
            latitude: event.lastPosition?.latitude ?? null,
            longitude: event.lastPosition?.longitude ?? null,
            fixCapturedAt: event.lastPosition
              ? new Date(event.lastPosition.fixCapturedAt)
              : null,
            positionAgeAtReceiptMs: ageMs,
            currentFix: event.currentFix,
            sosActive: event.sosActive,
            incidentId: event.incidentId,
            payload: event.raw as Prisma.InputJsonValue,
            payloadSha256,
          },
          select: { id: true },
        });
        // Protected-area evidence (protected-area-alerts-v1): same
        // transaction, so a rolled-back duplicate never counts.
        const zoneAlerts = await recordZoneHits(tx, {
          eventId: stored.id,
          tripId,
          latitude: event.lastPosition?.latitude ?? null,
          longitude: event.lastPosition?.longitude ?? null,
          fixCapturedAt: event.lastPosition
            ? new Date(event.lastPosition.fixCapturedAt)
            : null,
          currentFix: event.currentFix,
          positionAgeAtReceiptMs: ageMs,
          simulated,
        });
        const incident =
          event.kind === "position"
            ? null
            : await upsertIncident(tx, event, {
                vesselId,
                tripId,
                simulated,
                receivedAt,
              });
        return { id: stored.id, incident, zoneAlerts };
      });
      return json(
        {
          id: result.id,
          eventId: event.eventId,
          tripId,
          assigned: tripId !== null,
          simulated,
          receivedAt: receivedAt.toISOString(),
          positionAgeAtReceiptMs: ageMs,
          incident: result.incident,
          protectedAreaIds: result.zoneAlerts,
          replay: false,
        },
        201,
      );
    } catch (cause) {
      if (!isUniqueConflict(cause)) throw cause;
      const raced = await existing();
      if (raced) return duplicate(raced);
      throw cause;
    }
  } catch {
    return fail(
      500,
      "TRACKER_EVENT_SAVE_FAILED",
      "The tracker event could not be saved.",
    );
  }
}

async function upsertIncident(
  tx: Prisma.TransactionClient,
  event: ParsedTrackerEvent,
  context: {
    vesselId: string;
    tripId: string | null;
    simulated: boolean;
    receivedAt: Date;
  },
) {
  const incidentId = event.incidentId as string;
  const where = {
    deviceId_incidentId: { deviceId: event.deviceId, incidentId },
  };
  const current = await tx.tripSosIncident.findUnique({
    where,
    select: {
      id: true,
      tripId: true,
      state: true,
      openedAt: true,
      lastEventAt: true,
      lastLatitude: true,
      lastLongitude: true,
      lastFixCapturedAt: true,
      lastPositionAgeMs: true,
      acknowledgedAt: true,
      cancelledAt: true,
    },
  });
  const next = applySosEvent(
    current
      ? { ...current, state: current.state as "open" | "acknowledged" }
      : null,
    event,
    context.receivedAt,
  );
  if (!next) return null;
  const data = {
    state: next.state,
    openedAt: next.openedAt,
    lastEventAt: next.lastEventAt,
    lastLatitude: next.lastLatitude,
    lastLongitude: next.lastLongitude,
    lastFixCapturedAt: next.lastFixCapturedAt,
    lastPositionAgeMs: next.lastPositionAgeMs,
    cancelledAt: next.cancelledAt,
  };
  const saved = current
    ? await tx.tripSosIncident.update({
        where: { id: current.id },
        data: { ...data, tripId: current.tripId ?? context.tripId },
        select: { id: true, state: true },
      })
    : await tx.tripSosIncident.create({
        data: {
          ...data,
          deviceId: event.deviceId,
          incidentId,
          vesselId: context.vesselId,
          tripId: context.tripId,
          simulated: context.simulated,
        },
        select: { id: true, state: true },
      });
  return saved;
}

function unauthorised(code: string) {
  return Response.json(
    {
      error: {
        code,
        message: "A valid tracker credential is required.",
      },
    },
    {
      status: 401,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "WWW-Authenticate": 'Bearer realm="mvuvi-tracker"',
      },
    },
  );
}

function tooLarge() {
  return fail(
    413,
    "EVENT_TOO_LARGE",
    "Send one tracker event smaller than 16 KiB.",
  );
}
