import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/db/client";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";
import { HttpMlClassificationClient } from "@/server/ml-adapter/client";
import { readMlClientConfig } from "@/server/ml-adapter/config";
import { MlServiceError } from "@/server/ml-adapter/errors";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
type Context = { params: Promise<{ siteId: string; surveyId: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, surveyId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (
      !assignment?.capabilities.some((value) =>
        ["environment_operator", "environment_reviewer"].includes(value),
      )
    )
      return fail(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental access is required for this site.",
      );
    const key = request.headers.get("Idempotency-Key")?.trim();
    if (!key || key.length > 128)
      return fail(
        400,
        "IDEMPOTENCY_KEY_REQUIRED",
        "An idempotency key is required.",
      );
    const survey = await prisma.environmentalSurvey.findFirst({
      where: { id: surveyId, siteId },
      select: { id: true, originalStorageKey: true, sha256: true },
    });
    if (!survey)
      return fail(
        404,
        "SURVEY_NOT_FOUND",
        "This evidence was not found at the assigned site.",
      );
    const where = { surveyId_requestKey: { surveyId, requestKey: key } };
    const previous = await prisma.environmentalAnalysis.findUnique({
      where,
      select: { id: true, result: true, createdAt: true },
    });
    if (previous)
      return Response.json({ analysis: previous, replay: true }, { headers });
    const photo = await getRuntimePhotoStorage().read(
      survey.originalStorageKey,
    );
    if (
      !photo ||
      createHash("sha256").update(photo.bytes).digest("hex") !== survey.sha256
    )
      return fail(
        409,
        "ORIGINAL_UNAVAILABLE",
        "The original evidence is unavailable or does not match its saved identity.",
      );
    const config = readMlClientConfig();
    if (config.mode !== "live")
      return fail(
        503,
        "LIVE_MODEL_NOT_CONFIGURED",
        "Live model analysis is not configured; manual review remains available.",
      );
    const client = new HttpMlClassificationClient(config);
    // The existing ML contract requires a reportId; the survey's own ID is
    // used solely as a correlation identifier, never as a community report.
    const result = await client.classify({
      requestId: randomUUID(),
      reportId: survey.id,
      image: { bytes: photo.bytes, mediaType: photo.mediaType },
    });
    try {
      const analysis = await prisma.environmentalAnalysis.create({
        data: {
          surveyId,
          requestedById: actor.userId,
          imageSha256: survey.sha256,
          requestKey: key,
          result: JSON.parse(JSON.stringify(result)),
        },
        select: { id: true, result: true, createdAt: true },
      });
      return Response.json(
        { analysis, replay: false },
        { status: 201, headers },
      );
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        const replay = await prisma.environmentalAnalysis.findUnique({
          where,
          select: { id: true, result: true, createdAt: true },
        });
        if (replay)
          return Response.json({ analysis: replay, replay: true }, { headers });
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof ReporterAuthorizationError)
      return fail(error.status, "AUTHENTICATION_REQUIRED", error.message);
    if (error instanceof MlServiceError)
      return fail(
        503,
        error.code,
        "Model analysis is unavailable. Evidence remains saved and human review can continue.",
      );
    return fail(
      503,
      "ANALYSIS_UNAVAILABLE",
      "Analysis could not be saved. Evidence remains available for human review.",
    );
  }
}

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}
