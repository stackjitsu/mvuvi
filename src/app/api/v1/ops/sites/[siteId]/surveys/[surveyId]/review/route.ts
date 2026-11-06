import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; surveyId: string }> };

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
      !["reviewed", "dismissed"].includes(String(body.decision))
    ) {
      return error(
        400,
        "INVALID_REVIEW",
        "Choose reviewed or dismissed and provide a short review note.",
      );
    }
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    if (!summary || summary.length > 1000) {
      return error(
        400,
        "INVALID_REVIEW_SUMMARY",
        "The review note must be between 1 and 1000 characters.",
      );
    }
    const updated = await prisma.environmentalSurvey.updateMany({
      where: { id: surveyId, siteId, reviewStatus: "pending" },
      data: {
        reviewStatus: String(body.decision),
        reviewedById: actor.userId,
        reviewedAt: new Date(),
        reviewSummary: summary,
      },
    });
    if (updated.count !== 1) {
      const existing = await prisma.environmentalSurvey.findFirst({
        where: { id: surveyId, siteId },
        select: {
          reviewStatus: true,
          reviewedById: true,
          reviewedAt: true,
          reviewSummary: true,
        },
      });
      if (
        existing &&
        existing.reviewStatus === body.decision &&
        existing.reviewedById === actor.userId &&
        existing.reviewSummary === summary
      ) {
        return Response.json(
          {
            id: surveyId,
            reviewStatus: existing.reviewStatus,
            reviewedAt: existing.reviewedAt,
            replay: true,
          },
          { headers: privateHeaders },
        );
      }
      return error(
        409,
        "SURVEY_ALREADY_REVIEWED",
        "This survey was already reviewed or is unavailable; refresh to see its current status.",
      );
    }
    return Response.json(
      {
        id: surveyId,
        reviewStatus: String(body.decision),
        reviewedAt: new Date().toISOString(),
      },
      { headers: privateHeaders },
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
      "SURVEY_REVIEW_FAILED",
      "The environmental record could not be reviewed.",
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
