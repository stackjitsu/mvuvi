import { createHash } from "node:crypto";
import { prisma } from "@/db/client";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import { detectPhotoMediaType } from "@/server/application/reports/photo-signature";
import { imageGroundArea, tileGrid } from "@/server/application/drone/area";
import { readJpegMetadata } from "@/server/application/drone/exif";
import {
  DroneApiError,
  ENV_OPERATOR_CAPABILITIES,
  idempotencyConflict,
  isUniqueConflict,
  json,
  requestHash,
  requireIdempotencyKey,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { parseManualMetadata } from "@/server/application/drone/inputs";
import {
  MAX_DRONE_IMAGE_BYTES,
  readBoundedFormData,
} from "@/server/application/drone/multipart";
import {
  imageSelect,
  presentImage,
} from "@/server/application/drone/presenters";
import { requireFlight } from "@/server/application/drone/repository";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

const OPEN_FOR_UPLOAD = ["uploading", "ready_for_counting"];

/**
 * Upload one original drone image. The server reads EXIF/XMP from the file
 * itself; typed (manual) values are accepted only when the file has none.
 * The original bytes are stored unchanged and covered by fixed pixel tiles.
 */
export async function POST(request: Request, context: RouteContext) {
  let storageKey: string | null = null;
  const response = await withDroneActor(
    request,
    {
      code: "IMAGE_SAVE_FAILED",
      message: "The drone image could not be saved.",
    },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_OPERATOR_CAPABILITIES,
        "Environmental operator access is required for this site.",
      );
      const idempotencyKey = requireIdempotencyKey(request);
      const form = await readBoundedFormData(request);
      const file = form.get("image");
      if (!(file instanceof File) || file.size < 1)
        throw new DroneApiError(
          400,
          "INVALID_IMAGE",
          "Choose one JPEG image no larger than 25 MB.",
        );
      if (file.size > MAX_DRONE_IMAGE_BYTES)
        throw new DroneApiError(
          413,
          "IMAGE_TOO_LARGE",
          "Each drone image must be 25 MB or smaller.",
        );
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (detectPhotoMediaType(bytes) !== "image/jpeg")
        throw new DroneApiError(
          415,
          "UNSUPPORTED_MEDIA_TYPE",
          "Drone images must be JPEG files, as saved by the drone.",
        );
      const metadata = readJpegMetadata(bytes);
      if (!metadata)
        throw new DroneApiError(
          400,
          "INVALID_IMAGE",
          "The JPEG image size could not be read.",
        );
      const manual = parseManualMetadata((key) => {
        const value = form.get(key);
        return typeof value === "string" ? value : null;
      });
      if (manual === false)
        throw new DroneApiError(
          400,
          "INVALID_MANUAL_METADATA",
          "Typed position, time, altitude or gimbal pitch is not valid.",
        );
      if (manual && metadata.hasMetadata)
        throw new DroneApiError(
          409,
          "MANUAL_METADATA_NOT_ALLOWED",
          "This file carries its own metadata, which is used as recorded. Typed values are only for files without any.",
        );

      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const hash = requestHash(`drone.image:${siteId}:${flightId}`, {
        sha256,
        manual: manual
          ? { ...manual, capturedAt: manual.capturedAt?.toISOString() ?? null }
          : null,
      });
      const replay = async () => {
        const previous = await prisma.droneImage.findUnique({
          where: {
            uploadedById_idempotencyKey: {
              uploadedById: actor.userId,
              idempotencyKey,
            },
          },
          select: { ...imageSelect, requestHash: true, tiles: tileSelect },
        });
        if (!previous) return null;
        if (previous.requestHash !== hash) throw idempotencyConflict();
        const { tiles, ...image } = previous;
        return json({ image: presentImage(image), tiles, replay: true });
      };
      const earlier = await replay();
      if (earlier) return earlier;

      const flight = await requireFlight(siteId, flightId);
      if (!OPEN_FOR_UPLOAD.includes(flight.status))
        throw new DroneApiError(
          409,
          "FLIGHT_LOCKED",
          "Counting has started on this flight; new images cannot be added.",
        );
      const duplicate = await prisma.droneImage.findUnique({
        where: { flightId_sha256: { flightId: flight.id, sha256 } },
        select: { id: true },
      });
      if (duplicate)
        throw new DroneApiError(
          409,
          "DUPLICATE_IMAGE",
          "This exact image was already uploaded to this flight.",
        );

      const source = metadata.hasMetadata
        ? "exif_xmp"
        : manual
          ? "manual"
          : "none";
      const values =
        source === "exif_xmp"
          ? metadata
          : {
              capturedAt: manual?.capturedAt ?? null,
              latitude: manual?.latitude ?? null,
              longitude: manual?.longitude ?? null,
              relativeAltitudeM: manual?.relativeAltitudeM ?? null,
              gimbalPitchDeg: manual?.gimbalPitchDeg ?? null,
              yawDeg: null,
            };
      const area = imageGroundArea({
        preset: flight.cameraPreset,
        widthPx: metadata.widthPx,
        heightPx: metadata.heightPx,
        relativeAltitudeM: values.relativeAltitudeM,
        gimbalPitchDeg: values.gimbalPitchDeg,
      });
      const tiles = tileGrid(metadata.widthPx, metadata.heightPx, area.gsdM);

      storageKey = await getRuntimePhotoStorage().write({
        bytes,
        mediaType: "image/jpeg",
      });
      try {
        const created = await prisma.$transaction(async (tx) => {
          const image = await tx.droneImage.create({
            data: {
              flightId: flight.id,
              storageKey: storageKey as string,
              sha256,
              mediaType: "image/jpeg",
              bytes: bytes.byteLength,
              widthPx: metadata.widthPx,
              heightPx: metadata.heightPx,
              capturedAt: values.capturedAt,
              latitude: values.latitude,
              longitude: values.longitude,
              relativeAltitudeM: values.relativeAltitudeM,
              gimbalPitchDeg: values.gimbalPitchDeg,
              yawDeg: values.yawDeg,
              metadataSource: source,
              footprintSqm: area.footprintSqm,
              gsdCmPerPx: area.gsdM === null ? null : area.gsdM * 100,
              uploadedById: actor.userId,
              idempotencyKey,
              requestHash: hash,
            },
            select: imageSelect,
          });
          await tx.droneTile.createMany({
            data: tiles.map((tile) => ({ ...tile, imageId: image.id })),
          });
          const savedTiles = await tx.droneTile.findMany({
            where: { imageId: image.id },
            ...tileSelect,
          });
          return { image, tiles: savedTiles };
        });
        storageKey = null;
        return json(
          {
            image: presentImage(created.image),
            areaNote: area.reason,
            tiles: created.tiles,
            replay: false,
          },
          201,
        );
      } catch (cause) {
        if (!isUniqueConflict(cause)) throw cause;
        const raced = await replay();
        if (raced) return raced;
        throw new DroneApiError(
          409,
          "DUPLICATE_IMAGE",
          "This exact image was already uploaded to this flight.",
        );
      }
    },
  );
  // Remove stored bytes when the record was not created.
  if (storageKey)
    await getRuntimePhotoStorage()
      .delete(storageKey)
      .catch(() => undefined);
  return response;
}

const tileSelect = {
  orderBy: [{ row: "asc" as const }, { col: "asc" as const }],
  select: {
    id: true,
    row: true,
    col: true,
    x: true,
    y: true,
    widthPx: true,
    heightPx: true,
    areaSqm: true,
  },
};
