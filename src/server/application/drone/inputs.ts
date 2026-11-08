// Request validation for drone routes, flights, presets and manual image
// metadata. Pure; route handlers turn null results into 400 responses.

import { parseLineString, type LineString } from "./route-path";

export type RouteInput = {
  name: string;
  description: string | null;
  path: LineString;
  altitudeM: number;
  frontOverlapPct: number;
  sideOverlapPct: number;
  cameraPresetId: string;
};

export function parseRouteInput(body: unknown): RouteInput | null {
  if (!isRecord(body)) return null;
  const name = text(body.name, 1, 120);
  const description = optionalText(body.description, 1000);
  const path = parseLineString(body.path);
  const altitudeM = number(body.altitudeM, 1, 500);
  const frontOverlapPct = integer(body.frontOverlapPct, 0, 95);
  const sideOverlapPct = integer(body.sideOverlapPct, 0, 95);
  const cameraPresetId = text(body.cameraPresetId, 1, 80);
  if (
    !name ||
    description === false ||
    !path ||
    altitudeM === null ||
    frontOverlapPct === null ||
    sideOverlapPct === null ||
    !cameraPresetId
  )
    return null;
  return {
    name,
    description,
    path,
    altitudeM,
    frontOverlapPct,
    sideOverlapPct,
    cameraPresetId,
  };
}

export type FlightInput = {
  routeId: string | null;
  cameraPresetId: string | null;
  flownAt: string;
  pilotName: string;
  permitReference: string | null;
  weatherNote: string | null;
};

const MAX_FLOWN_AGE_MS = 366 * 24 * 60 * 60 * 1000;
const MAX_FLOWN_FUTURE_MS = 15 * 60 * 1000;

export function parseFlightInput(
  body: unknown,
  now: Date,
): FlightInput | "FLOWN_AT_INVALID" | null {
  if (!isRecord(body)) return null;
  const routeId =
    body.routeId === null || body.routeId === undefined || body.routeId === ""
      ? null
      : text(body.routeId, 1, 80);
  const cameraPresetId =
    body.cameraPresetId === null ||
    body.cameraPresetId === undefined ||
    body.cameraPresetId === ""
      ? null
      : text(body.cameraPresetId, 1, 80);
  const pilotName = text(body.pilotName, 1, 120);
  const permitReference = optionalText(body.permitReference, 120);
  const weatherNote = optionalText(body.weatherNote, 500);
  if (
    routeId === undefined ||
    cameraPresetId === undefined ||
    !pilotName ||
    permitReference === false ||
    weatherNote === false ||
    (routeId === null && cameraPresetId === null) ||
    typeof body.flownAt !== "string"
  )
    return null;
  const flownAt = new Date(body.flownAt);
  if (
    !Number.isFinite(flownAt.getTime()) ||
    flownAt.getTime() > now.getTime() + MAX_FLOWN_FUTURE_MS ||
    flownAt.getTime() < now.getTime() - MAX_FLOWN_AGE_MS
  )
    return "FLOWN_AT_INVALID";
  return {
    routeId: routeId as string | null,
    cameraPresetId: cameraPresetId as string | null,
    flownAt: flownAt.toISOString(),
    pilotName,
    permitReference,
    weatherNote,
  };
}

export type PresetInput = {
  label: string;
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
  sourceNote: string | null;
};

export function parsePresetInput(body: unknown): PresetInput | null {
  if (!isRecord(body)) return null;
  const label = text(body.label, 1, 120);
  const sensorWidthMm = number(body.sensorWidthMm, 1, 100);
  const sensorHeightMm = number(body.sensorHeightMm, 1, 100);
  const focalLengthMm = number(body.focalLengthMm, 1, 300);
  const imageWidthPx = integer(body.imageWidthPx, 100, 20_000);
  const imageHeightPx = integer(body.imageHeightPx, 100, 20_000);
  const sourceNote = optionalText(body.sourceNote, 500);
  if (
    !label ||
    sensorWidthMm === null ||
    sensorHeightMm === null ||
    focalLengthMm === null ||
    imageWidthPx === null ||
    imageHeightPx === null ||
    sourceNote === false
  )
    return null;
  return {
    label,
    sensorWidthMm,
    sensorHeightMm,
    focalLengthMm,
    imageWidthPx,
    imageHeightPx,
    sourceNote,
  };
}

export type ManualMetadata = {
  capturedAt: Date | null;
  latitude: number | null;
  longitude: number | null;
  relativeAltitudeM: number | null;
  gimbalPitchDeg: number | null;
};

export const MANUAL_FIELDS = [
  "manualCapturedAt",
  "manualLatitude",
  "manualLongitude",
  "manualRelativeAltitudeM",
  "manualGimbalPitchDeg",
] as const;

/**
 * Manual metadata typed by a person, read from multipart text fields.
 * Returns null when no manual field was sent, false when any is invalid.
 */
export function parseManualMetadata(
  read: (key: (typeof MANUAL_FIELDS)[number]) => string | null,
): ManualMetadata | null | false {
  const raw = Object.fromEntries(
    MANUAL_FIELDS.map((key) => [key, read(key)?.trim() || null]),
  ) as Record<(typeof MANUAL_FIELDS)[number], string | null>;
  if (MANUAL_FIELDS.every((key) => raw[key] === null)) return null;
  const numeric = (value: string | null, min: number, max: number) => {
    if (value === null) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= min && parsed <= max
      ? parsed
      : false;
  };
  const latitude = numeric(raw.manualLatitude, -90, 90);
  const longitude = numeric(raw.manualLongitude, -180, 180);
  const relativeAltitudeM = numeric(raw.manualRelativeAltitudeM, 1, 500);
  const gimbalPitchDeg = numeric(raw.manualGimbalPitchDeg, -90, 30);
  let capturedAt: Date | null = null;
  if (raw.manualCapturedAt !== null) {
    capturedAt = new Date(raw.manualCapturedAt);
    if (!Number.isFinite(capturedAt.getTime())) return false;
  }
  if (
    latitude === false ||
    longitude === false ||
    relativeAltitudeM === false ||
    gimbalPitchDeg === false ||
    (latitude === null) !== (longitude === null)
  )
    return false;
  return { capturedAt, latitude, longitude, relativeAltitudeM, gimbalPitchDeg };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, min: number, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : undefined;
}

/** null when absent/empty, false when present but invalid. */
function optionalText(value: unknown, max: number): string | null | false {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length <= max ? trimmed : false;
}

function number(value: unknown, min: number, max: number): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : null;
}

function integer(value: unknown, min: number, max: number): number | null {
  const parsed = number(value, min, max);
  return parsed !== null && Number.isInteger(parsed) ? parsed : null;
}
