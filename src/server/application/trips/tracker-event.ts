import { createHash } from "node:crypto";

// Parsing and server-side derivation for tracker-demo-v2 events
// (docs/contracts/vessel-trips-v1.md, integrations/iot/wokwi-gps).
// The device payload is stored exactly as received; these helpers only
// validate it and derive server fields. Nothing here fabricates a position.

export const TRACKER_SCHEMA_VERSION = "tracker-demo-v2";
export const MAX_TRACKER_EVENT_BYTES = 16 * 1024;
/** Matches the firmware: a fix older than ten seconds is shown as STALE. */
export const FRESH_POSITION_MAX_AGE_MS = 10_000;

export type TrackerEventKind = "position" | "sos" | "sos_cancelled";

export type TrackerPosition = {
  latitude: number;
  longitude: number;
  fixCapturedAt: string;
};

export type ParsedTrackerEvent = {
  /** The device event object exactly as received (envelope removed). */
  raw: Record<string, unknown>;
  deviceId: string;
  eventId: string;
  kind: TrackerEventKind;
  incidentId: string | null;
  capturedAt: string;
  simulated: boolean;
  currentFix: boolean;
  sosActive: boolean;
  lastPosition: TrackerPosition | null;
};

export type TrackerParseResult =
  | { ok: true; event: ParsedTrackerEvent }
  | { ok: false; code: "INVALID_TRACKER_EVENT"; message: string };

const KINDS: readonly TrackerEventKind[] = ["position", "sos", "sos_cancelled"];
const ISO_INSTANT =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

/**
 * Accepts one tracker-demo-v2 event, or a `simulated_receiver_update`
 * envelope whose `event` field holds it. Envelope-computed fields such as
 * `receivedAt` are ignored: the server sets its own.
 */
export function parseTrackerEvent(value: unknown): TrackerParseResult {
  let event = value;
  if (isRecord(value) && value.type === "simulated_receiver_update") {
    event = value.event;
  }
  if (!isRecord(event)) return invalid("Send one tracker event object.");
  if (event.schemaVersion !== TRACKER_SCHEMA_VERSION)
    return invalid(`schemaVersion must be "${TRACKER_SCHEMA_VERSION}".`);
  if (!isIdentifier(event.deviceId)) return invalid("deviceId is invalid.");
  if (!isIdentifier(event.eventId)) return invalid("eventId is invalid.");
  if (!KINDS.includes(event.kind as TrackerEventKind))
    return invalid("kind must be position, sos or sos_cancelled.");
  const kind = event.kind as TrackerEventKind;
  if (!isIsoInstant(event.capturedAt))
    return invalid("capturedAt must be an ISO 8601 time.");
  if (typeof event.simulated !== "boolean")
    return invalid("simulated must be true or false.");
  if (typeof event.currentFix !== "boolean")
    return invalid("currentFix must be true or false.");
  if (typeof event.sosActive !== "boolean")
    return invalid("sosActive must be true or false.");

  let incidentId: string | null = null;
  if (event.incidentId !== null && event.incidentId !== undefined) {
    if (!isIdentifier(event.incidentId))
      return invalid("incidentId is invalid.");
    incidentId = event.incidentId;
  }
  if (kind !== "position" && incidentId === null)
    return invalid("SOS and cancellation events need an incidentId.");

  if (!Object.hasOwn(event, "lastPosition"))
    return invalid("lastPosition is required (use null when there is none).");
  let lastPosition: TrackerPosition | null = null;
  if (event.lastPosition !== null) {
    const position = event.lastPosition;
    if (!isRecord(position)) return invalid("lastPosition is invalid.");
    if (!isLatitude(position.latitude) || !isLongitude(position.longitude))
      return invalid("lastPosition coordinates are out of range.");
    if (!isIsoInstant(position.fixCapturedAt))
      return invalid("lastPosition.fixCapturedAt must be an ISO 8601 time.");
    lastPosition = {
      latitude: position.latitude,
      longitude: position.longitude,
      fixCapturedAt: position.fixCapturedAt,
    };
  }

  return {
    ok: true,
    event: {
      raw: event,
      deviceId: event.deviceId,
      eventId: event.eventId,
      kind,
      incidentId,
      capturedAt: event.capturedAt,
      simulated: event.simulated,
      currentFix: event.currentFix,
      sosActive: event.sosActive,
      lastPosition,
    },
  };
}

/** sha256 of the event as received (key order preserved), for dedup. */
export function trackerPayloadSha256(raw: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(raw)).digest("hex");
}

/** Age of the reported fix when the server received it; null without a fix. */
export function positionAgeAtReceiptMs(
  position: TrackerPosition | null,
  receivedAt: Date,
): number | null {
  if (!position) return null;
  const age = receivedAt.getTime() - Date.parse(position.fixCapturedAt);
  // Clamp future-dated fixes (clock skew) to zero rather than negative ages.
  return Math.min(Math.max(0, Math.round(age)), 2_147_483_647);
}

/**
 * Whether a stored position may be presented as current. A delayed fix is
 * never current, even if it arrived just now.
 */
export function isPositionFresh(
  currentFix: boolean,
  ageAtReceiptMs: number | null,
): boolean {
  return (
    currentFix &&
    ageAtReceiptMs !== null &&
    ageAtReceiptMs <= FRESH_POSITION_MAX_AGE_MS
  );
}

export type DedupDecision = "new" | "replay" | "conflict";

/** Same (deviceId, eventId) and same payload is a replay; otherwise conflict. */
export function dedupDecision(
  previous: { payloadSha256: string } | null,
  payloadSha256: string,
): DedupDecision {
  if (!previous) return "new";
  return previous.payloadSha256 === payloadSha256 ? "replay" : "conflict";
}

export function readBearerCredential(headers: Headers): string | null {
  const authorization = headers.get("authorization")?.trim() ?? "";
  if (!/^bearer\s+/i.test(authorization)) return null;
  const value = authorization.replace(/^bearer\s+/i, "").trim();
  return value.length > 0 && value.length <= 256 ? value : null;
}

function invalid(message: string): TrackerParseResult {
  return { ok: false, code: "INVALID_TRACKER_EVENT", message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIdentifier(value: unknown): value is string {
  return typeof value === "string" && IDENTIFIER.test(value);
}

export function isIsoInstant(value: unknown): value is string {
  return (
    typeof value === "string" &&
    ISO_INSTANT.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

function isLatitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -90 &&
    value <= 90
  );
}

function isLongitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}
