import { prisma } from "@/db/client";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; surveyId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, surveyId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (
      !assignment?.capabilities.some((capability) =>
        ["environment_operator", "environment_reviewer"].includes(capability),
      )
    ) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental access is required for this site.",
      );
    }
    const survey = await prisma.environmentalSurvey.findFirst({
      where: { id: surveyId, siteId },
      select: { originalStorageKey: true, sha256: true },
    });
    if (!survey)
      return error(
        404,
        "SURVEY_NOT_FOUND",
        "The image was not found at this site.",
      );
    const photo = await getRuntimePhotoStorage().read(
      survey.originalStorageKey,
    );
    if (!photo)
      return error(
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
        ETag: `"${survey.sha256}"`,
      },
    });
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    }
    return error(
      500,
      "SURVEY_IMAGE_FAILED",
      "The environmental image could not be loaded.",
    );
  }
}

function error(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
