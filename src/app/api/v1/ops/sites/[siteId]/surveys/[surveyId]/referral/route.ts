import { prisma } from "@/db/client";
import { formatRecordNumber, isInternalId } from "@/lib/record-number";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; surveyId: string }> };
const recipientCategories = [
  "site_partner",
  "local_authority",
  "environmental_agency",
] as const;

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, surveyId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("environment_reviewer")) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental reviewer access is required for this site.",
      );
    }
    const body: unknown = await request.json().catch(() => null);
    if (
      !isRecord(body) ||
      !recipientCategories.includes(
        body.recipientCategory as (typeof recipientCategories)[number],
      )
    ) {
      return error(
        400,
        "INVALID_RECIPIENT_CATEGORY",
        "Choose a recipient category, not an unverified contact.",
      );
    }
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    if (!summary || summary.length > 2000) {
      return error(
        400,
        "INVALID_REFERRAL_SUMMARY",
        "The referral summary must be between 1 and 2000 characters.",
      );
    }
    const survey = await prisma.environmentalSurvey.findFirst({
      where: { id: surveyId, siteId, reviewStatus: "reviewed" },
      select: { id: true },
    });
    if (!survey)
      return error(
        409,
        "REVIEW_REQUIRED",
        "Only a human-reviewed observation can be prepared for referral.",
      );
    const existing = await prisma.environmentalReferral.findUnique({
      where: { surveyId },
    });
    if (existing) {
      if (
        existing.preparedById === actor.userId &&
        existing.summary === summary &&
        existing.recipientCategory === body.recipientCategory
      ) {
        return Response.json(
          {
            id: existing.id,
            officialNumber: formatRecordNumber(
              "referral",
              existing.recordNumber,
              existing.createdAt,
            ),
            status: existing.status,
            replay: true,
          },
          { headers: privateHeaders },
        );
      }
      return error(
        409,
        "REFERRAL_ALREADY_PREPARED",
        "A referral package already exists for this reviewed observation.",
      );
    }
    const referral = await prisma.environmentalReferral.create({
      data: {
        surveyId,
        preparedById: actor.userId,
        recipientCategory: body.recipientCategory as string,
        summary,
      },
      select: { id: true, recordNumber: true, status: true, createdAt: true },
    });
    return Response.json(
      {
        ...referral,
        officialNumber: formatRecordNumber(
          "referral",
          referral.recordNumber,
          referral.createdAt,
        ),
      },
      { status: 201, headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    }
    return error(
      500,
      "REFERRAL_PREPARE_FAILED",
      "The referral package could not be prepared.",
    );
  }
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, surveyId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("environment_reviewer")) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental reviewer access is required for this site.",
      );
    }
    const survey = await prisma.environmentalSurvey.findFirst({
      where: {
        id: surveyId,
        siteId,
        reviewStatus: "reviewed",
        referral: { isNot: null },
      },
      include: {
        site: { select: { name: true } },
        referral: {
          include: {
            events: {
              orderBy: { createdAt: "asc" },
              select: {
                action: true,
                toStatus: true,
                note: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
    if (!survey?.referral)
      return error(
        404,
        "REFERRAL_NOT_FOUND",
        "No prepared referral package exists for this observation.",
      );
    const image = await getRuntimePhotoStorage().read(
      survey.originalStorageKey,
    );
    if (!image)
      return error(
        404,
        "IMAGE_NOT_FOUND",
        "The original image is unavailable.",
      );
    const payload = {
      schemaVersion: "mvuvi-referral-v1",
      referral: {
        officialNumber: formatRecordNumber(
          "referral",
          survey.referral.recordNumber,
          survey.referral.createdAt,
        ),
        id: survey.referral.id,
        status: survey.referral.status,
        recipientCategory: survey.referral.recipientCategory,
        summary: survey.referral.summary,
        preparedAt: survey.referral.createdAt.toISOString(),
        // Operator-reported steps only; Mvuvi does not dispatch referrals.
        history: survey.referral.events.map((event) => ({
          action: event.action,
          status: event.toStatus,
          note: event.note,
          recordedAt: event.createdAt.toISOString(),
        })),
      },
      observation: {
        site: survey.site.name,
        officialNumber: formatRecordNumber(
          "observation",
          survey.recordNumber,
          survey.createdAt,
        ),
        fieldReference: isInternalId(survey.surveyReference)
          ? null
          : survey.surveyReference || null,
        capturedAt: survey.capturedAt?.toISOString() ?? null,
        cameraPosition:
          survey.cameraLatitude === null
            ? null
            : {
                latitude: survey.cameraLatitude,
                longitude: survey.cameraLongitude,
              },
        observationPosition:
          survey.observationLatitude === null
            ? null
            : {
                latitude: survey.observationLatitude,
                longitude: survey.observationLongitude,
                status: survey.observationPositionStatus,
                accuracyMeters: survey.observationAccuracyMeters,
              },
        reviewSummary: survey.reviewSummary,
        image: {
          mediaType: image.mediaType,
          sha256: survey.sha256,
          base64: Buffer.from(image.bytes).toString("base64"),
        },
      },
    };
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        ...privateHeaders,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="mvuvi-referral-${payload.referral.officialNumber}.json"`,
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
      "REFERRAL_EXPORT_FAILED",
      "The referral package could not be exported.",
    );
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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
