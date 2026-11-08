import { formatRecordNumber } from "@/lib/record-number";

// JSON shapes returned by the drone API. Storage keys are never returned.

export function flightReference(flight: {
  recordNumber: number;
  createdAt: Date;
}): string {
  return formatRecordNumber("flight", flight.recordNumber, flight.createdAt);
}

export function presentPreset(preset: {
  id: string;
  label: string;
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
  source: string;
  sourceNote: string | null;
}) {
  return {
    id: preset.id,
    label: preset.label,
    sensorWidthMm: preset.sensorWidthMm,
    sensorHeightMm: preset.sensorHeightMm,
    focalLengthMm: preset.focalLengthMm,
    imageWidthPx: preset.imageWidthPx,
    imageHeightPx: preset.imageHeightPx,
    source: preset.source,
    sourceNote: preset.sourceNote,
  };
}

export function presentRoute(route: {
  id: string;
  lineageId: string;
  siteId: string;
  name: string;
  description: string | null;
  path: unknown;
  altitudeM: number;
  frontOverlapPct: number;
  sideOverlapPct: number;
  cameraPresetId: string;
  active: boolean;
  revision: number;
  createdAt: Date;
}) {
  return {
    id: route.id,
    lineageId: route.lineageId,
    siteId: route.siteId,
    name: route.name,
    description: route.description,
    path: route.path,
    altitudeM: route.altitudeM,
    frontOverlapPct: route.frontOverlapPct,
    sideOverlapPct: route.sideOverlapPct,
    cameraPresetId: route.cameraPresetId,
    active: route.active,
    revision: route.revision,
    createdAt: route.createdAt.toISOString(),
  };
}

export type FlightRow = {
  id: string;
  recordNumber: number;
  siteId: string;
  routeId: string | null;
  routeRevision: number | null;
  cameraPresetId: string;
  flownAt: Date;
  pilotName: string;
  permitReference: string | null;
  weatherNote: string | null;
  status: string;
  createdAt: Date;
};

export function presentFlight(
  flight: FlightRow,
  extra: {
    route?: { id: string; name: string; revision: number } | null;
    imageCount?: number;
  } = {},
) {
  return {
    id: flight.id,
    officialNumber: flightReference(flight),
    siteId: flight.siteId,
    routeId: flight.routeId,
    routeRevision: flight.routeRevision,
    route: extra.route ?? null,
    adHoc: flight.routeId === null,
    cameraPresetId: flight.cameraPresetId,
    flownAt: flight.flownAt.toISOString(),
    pilotName: flight.pilotName,
    permitReference: flight.permitReference,
    weatherNote: flight.weatherNote,
    status: flight.status,
    imageCount: extra.imageCount ?? null,
    createdAt: flight.createdAt.toISOString(),
  };
}

export type ImageRow = {
  id: string;
  flightId: string;
  sha256: string;
  mediaType: string;
  bytes: number;
  widthPx: number;
  heightPx: number;
  capturedAt: Date | null;
  latitude: number | null;
  longitude: number | null;
  relativeAltitudeM: number | null;
  gimbalPitchDeg: number | null;
  yawDeg: number | null;
  metadataSource: string;
  footprintSqm: number | null;
  gsdCmPerPx: number | null;
  createdAt: Date;
};

export function presentImage(image: ImageRow) {
  return {
    id: image.id,
    flightId: image.flightId,
    sha256: image.sha256,
    mediaType: image.mediaType,
    bytes: image.bytes,
    widthPx: image.widthPx,
    heightPx: image.heightPx,
    capturedAt: image.capturedAt?.toISOString() ?? null,
    latitude: image.latitude,
    longitude: image.longitude,
    relativeAltitudeM: image.relativeAltitudeM,
    gimbalPitchDeg: image.gimbalPitchDeg,
    yawDeg: image.yawDeg,
    metadataSource: image.metadataSource,
    /** Approximate; null when the photo is oblique or altitude/preset is missing. */
    footprintSqm: image.footprintSqm,
    gsdCmPerPx: image.gsdCmPerPx,
    createdAt: image.createdAt.toISOString(),
  };
}

export const imageSelect = {
  id: true,
  flightId: true,
  sha256: true,
  mediaType: true,
  bytes: true,
  widthPx: true,
  heightPx: true,
  capturedAt: true,
  latitude: true,
  longitude: true,
  relativeAltitudeM: true,
  gimbalPitchDeg: true,
  yawDeg: true,
  metadataSource: true,
  footprintSqm: true,
  gsdCmPerPx: true,
  createdAt: true,
} as const;
