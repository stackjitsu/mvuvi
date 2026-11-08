import { prisma } from "@/db/client";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import {
  DroneApiError,
  ENV_READ_CAPABILITIES,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";

export const runtime = "nodejs";
type RouteContext = {
  params: Promise<{ siteId: string; flightId: string; imageId: string }>;
};

/** The original image bytes, only for users assigned to the site. */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "IMAGE_UNAVAILABLE",
      message: "The drone image could not be loaded.",
    },
    async (actor) => {
      const { siteId, flightId, imageId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, ENV_READ_CAPABILITIES);
      const image = await prisma.droneImage.findFirst({
        where: { id: imageId, flightId, flight: { siteId } },
        select: { storageKey: true, sha256: true },
      });
      if (!image)
        throw new DroneApiError(
          404,
          "IMAGE_NOT_FOUND",
          "The image was not found on this flight.",
        );
      const photo = await getRuntimePhotoStorage().read(image.storageKey);
      if (!photo)
        throw new DroneApiError(
          404,
          "IMAGE_NOT_FOUND",
          "The original image is unavailable.",
        );
      return new Response(Buffer.from(photo.bytes), {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Type": photo.mediaType,
          "Content-Length": String(photo.bytes.byteLength),
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": "inline",
          ETag: `"${image.sha256}"`,
        },
      });
    },
  );
}
