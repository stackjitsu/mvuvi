import { prisma } from "@/db/client";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import { WASTE_CATEGORIES } from "@/server/application/drone/counts";
import {
  DroneApiError,
  ENV_READ_CAPABILITIES,
  privateHeaders,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import {
  labelReadme,
  planLabelExport,
} from "@/server/application/drone/labels";
import { flightReference } from "@/server/application/drone/presenters";
import {
  loadEvaluatedImages,
  requireFlight,
} from "@/server/application/drone/repository";
import { createStoredZip, type ZipEntry } from "@/server/application/drone/zip";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

const MAX_EXPORT_IMAGE_BYTES = 1024 * 1024 * 1024;

/**
 * YOLO labels from checked human counts, as a stored (uncompressed) zip.
 * Images are included only with includeImages=1 and the exporting person's
 * confirmation (confirmNoIdentifiablePeople=1) that they show no
 * identifiable people.
 */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "LABEL_EXPORT_FAILED",
      message: "The label export could not be prepared.",
    },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const params = new URL(request.url).searchParams;
      const includeImages = params.get("includeImages") === "1";
      if (includeImages && params.get("confirmNoIdentifiablePeople") !== "1")
        throw new DroneApiError(
          400,
          "CONFIRMATION_REQUIRED",
          "Confirm that the images contain no identifiable people before including them.",
        );
      const flight = await requireFlight(siteId, flightId);
      const images = await loadEvaluatedImages(flight.id);
      const plan = planLabelExport(
        images.map((image) => ({
          id: image.id,
          sha256: image.sha256,
          widthPx: image.widthPx,
          heightPx: image.heightPx,
          tiles: image.tiles.map((tile) => ({
            state: tile.evaluation.state,
            points: tile.evaluation.points,
            hasCounts:
              tile.evaluation.counts !== null &&
              WASTE_CATEGORIES.some(
                (key) => (tile.evaluation.counts?.[key] ?? 0) > 0,
              ),
          })),
        })),
      );
      const number = flightReference(flight);
      const encoder = new TextEncoder();
      const byId = new Map(images.map((image) => [image.id, image]));
      const entries: ZipEntry[] = [
        {
          name: "README.txt",
          data: encoder.encode(
            labelReadme({
              flightNumber: number,
              includesImages: includeImages,
            }),
          ),
        },
        {
          name: "classes.txt",
          data: encoder.encode(`${WASTE_CATEGORIES.join("\n")}\n`),
        },
        {
          name: "images.txt",
          data: encoder.encode(
            plan.included
              .map((item) => {
                const image = byId.get(item.imageId);
                return [
                  `images/${item.imageId}.jpg`,
                  item.sha256,
                  image?.widthPx,
                  image?.heightPx,
                  image?.capturedAt?.toISOString() ?? "unknown",
                ].join(" ");
              })
              .join("\n") + (plan.included.length ? "\n" : ""),
          ),
        },
        {
          name: "excluded.txt",
          data: encoder.encode(
            plan.excluded
              .map((item) => `${item.imageId} ${item.sha256} ${item.reason}`)
              .join("\n") + (plan.excluded.length ? "\n" : ""),
          ),
        },
        ...plan.included.map((item) => ({
          name: `labels/${item.imageId}.txt`,
          data: encoder.encode(
            item.lines.join("\n") + (item.lines.length ? "\n" : ""),
          ),
        })),
      ];
      if (includeImages) {
        const rows = await prisma.droneImage.findMany({
          where: { id: { in: plan.included.map((item) => item.imageId) } },
          select: { id: true, storageKey: true, bytes: true },
        });
        const total = rows.reduce((sum, row) => sum + row.bytes, 0);
        if (total > MAX_EXPORT_IMAGE_BYTES)
          throw new DroneApiError(
            413,
            "EXPORT_TOO_LARGE",
            "Too many image bytes for one export; export labels without images.",
          );
        const storage = getRuntimePhotoStorage();
        for (const row of rows) {
          const photo = await storage.read(row.storageKey);
          if (!photo)
            throw new DroneApiError(
              404,
              "IMAGE_NOT_FOUND",
              "An original image is unavailable; export labels without images.",
            );
          entries.push({ name: `images/${row.id}.jpg`, data: photo.bytes });
        }
      }
      const zip = createStoredZip(entries);
      return new Response(Buffer.from(zip), {
        status: 200,
        headers: {
          ...privateHeaders,
          "Content-Type": "application/zip",
          "Content-Length": String(zip.byteLength),
          "Content-Disposition": `attachment; filename="mvuvi-labels-${number}.zip"`,
        },
      });
    },
  );
}
