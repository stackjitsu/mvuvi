import { prisma } from "@/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { evaluateTile, type TileEvaluation } from "./counts";
import { deriveHotspots, type HotspotResult } from "./hotspots";
import { DroneApiError } from "./http";
import { imageSelect, type ImageRow } from "./presenters";

// Reads shared by the drone routes: a flight at a site, and its images with
// every tile evaluated from its append-only counts.

export const flightInclude = {
  route: {
    select: {
      id: true,
      lineageId: true,
      name: true,
      revision: true,
      path: true,
    },
  },
  cameraPreset: true,
} satisfies Prisma.DroneFlightInclude;

export async function requireFlight(siteId: string, flightId: string) {
  const flight = await prisma.droneFlight.findFirst({
    where: { id: flightId, siteId },
    include: flightInclude,
  });
  if (!flight)
    throw new DroneApiError(
      404,
      "FLIGHT_NOT_FOUND",
      "The flight was not found at this site.",
    );
  return flight;
}

export const countSelect = {
  id: true,
  round: true,
  countedById: true,
  categories: true,
  points: true,
  noWaste: true,
  unusable: true,
  unusableReason: true,
  createdAt: true,
} as const;

export type EvaluatedTileRow = {
  id: string;
  imageId: string;
  row: number;
  col: number;
  x: number;
  y: number;
  widthPx: number;
  heightPx: number;
  areaSqm: number | null;
  evaluation: TileEvaluation;
  countRows: number;
};

export type EvaluatedImage = ImageRow & { tiles: EvaluatedTileRow[] };

export async function loadEvaluatedImages(
  flightId: string,
): Promise<EvaluatedImage[]> {
  const images = await prisma.droneImage.findMany({
    where: { flightId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      ...imageSelect,
      tiles: {
        orderBy: [{ row: "asc" }, { col: "asc" }],
        select: {
          id: true,
          imageId: true,
          row: true,
          col: true,
          x: true,
          y: true,
          widthPx: true,
          heightPx: true,
          areaSqm: true,
          counts: { orderBy: { createdAt: "asc" }, select: countSelect },
        },
      },
    },
  });
  return images.map(({ tiles, ...image }) => ({
    ...image,
    tiles: tiles.map(({ counts, ...tile }) => ({
      ...tile,
      evaluation: evaluateTile(counts),
      countRows: counts.length,
    })),
  }));
}

export function hotspotsFor(images: EvaluatedImage[]): HotspotResult {
  return deriveHotspots(
    images.map((image) => ({
      id: image.id,
      latitude: image.latitude,
      longitude: image.longitude,
      tiles: image.tiles.map((tile) => ({
        areaSqm: tile.areaSqm,
        state: tile.evaluation.state,
        counts: tile.evaluation.counts,
      })),
    })),
  );
}
