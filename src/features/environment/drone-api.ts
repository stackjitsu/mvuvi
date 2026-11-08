// Client-side shapes and fetch helpers for the drone survey screens.
import type {
  CategoryCounts,
  TileState,
} from "@/server/application/drone/counts";

export type DronePreset = {
  id: string;
  label: string;
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
  source: string;
  sourceNote: string | null;
};

export type DroneRoute = {
  id: string;
  lineageId: string;
  name: string;
  description: string | null;
  path: { type: "LineString"; coordinates: Array<[number, number]> };
  altitudeM: number;
  frontOverlapPct: number;
  sideOverlapPct: number;
  cameraPresetId: string;
  active: boolean;
  revision: number;
  createdAt: string;
};

export type DroneFlight = {
  id: string;
  officialNumber: string;
  routeId: string | null;
  routeRevision: number | null;
  route: { id: string; name: string; revision: number } | null;
  adHoc: boolean;
  cameraPresetId: string;
  flownAt: string;
  pilotName: string;
  permitReference: string | null;
  weatherNote: string | null;
  status: "uploading" | "ready_for_counting" | "counting" | "counted";
  imageCount: number | null;
  createdAt: string;
};

export type DroneImage = {
  id: string;
  sha256: string;
  widthPx: number;
  heightPx: number;
  capturedAt: string | null;
  latitude: number | null;
  longitude: number | null;
  relativeAltitudeM: number | null;
  gimbalPitchDeg: number | null;
  metadataSource: "exif_xmp" | "manual" | "none";
  footprintSqm: number | null;
  gsdCmPerPx: number | null;
  tiles?: Array<{ id: string; row: number; col: number; state: TileState }>;
};

export type FlightReferral = {
  id: string;
  officialNumber: string;
  cellKey: string;
  status: string;
  recipientCategory: string;
  summary: string;
  createdAt: string;
};

export type FlightDetail = {
  flight: DroneFlight;
  cameraPreset: DronePreset;
  images: DroneImage[];
  tileStates: Record<TileState, number>;
  referrals: FlightReferral[];
};

export type QueueTile = {
  id: string;
  imageId: string;
  row: number;
  col: number;
  x: number;
  y: number;
  widthPx: number;
  heightPx: number;
  areaSqm: number | null;
  state: TileState;
  countedByMe: boolean;
  image: {
    id: string;
    widthPx: number;
    heightPx: number;
    gsdCmPerPx: number | null;
    metadataSource: string;
    capturedAt: string | null;
  };
  rounds?: {
    first: RoundSummary | null;
    check: RoundSummary | null;
  };
};

type RoundSummary = {
  categories: CategoryCounts;
  noWaste: boolean;
  unusable: boolean;
  unusableReason: string | null;
  mine: boolean;
};

export type Density = CategoryCounts & { total: number };

export type HotspotCell = {
  cellKey: string;
  bounds: { south: number; west: number; north: number; east: number };
  imageCount: number;
  countedTiles: number;
  unusableTiles: number;
  disagreeTiles: number;
  uncheckedTiles: number;
  maxItemsInOneImage: Density;
  density: Density | null;
  itemsOnly: boolean;
};

export type CompareCell = {
  cellKey: string;
  bounds: HotspotCell["bounds"];
  status: "compared" | "not_covered";
  before: Density | null;
  after: Density | null;
  change: Density | null;
};

export function dronePath(siteId: string, path: string): string {
  return `/api/v1/ops/sites/${encodeURIComponent(siteId)}/drone/${path}`;
}

export class DroneRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
  ) {
    super(message);
  }
}

export async function droneRequest<T>(
  url: string,
  init: RequestInit & { idempotencyKey?: string } = {},
  fallback = "Request failed",
): Promise<T> {
  const { idempotencyKey, headers, ...rest } = init;
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...rest,
    headers: {
      ...(rest.body && typeof rest.body === "string"
        ? { "Content-Type": "application/json" }
        : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      ...(headers as Record<string, string> | undefined),
    },
  });
  const body = (await response.json().catch(() => null)) as
    (T & { error?: { code?: string; message?: string } }) | null;
  if (!response.ok || !body)
    throw new DroneRequestError(
      body?.error?.message ?? fallback,
      response.status,
      body?.error?.code ?? null,
    );
  return body;
}

export function newKey(): string {
  return crypto.randomUUID();
}
