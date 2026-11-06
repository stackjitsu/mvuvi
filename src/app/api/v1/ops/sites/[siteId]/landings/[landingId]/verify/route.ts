import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; landingId: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, landingId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    if (
      !isRecord(body) ||
      !Number.isInteger(body.revision) ||
      Number(body.revision) < 0
    ) {
      return errorResponse(
        400,
        "INVALID_REVISION",
        "A valid landing revision is required.",
      );
    }

    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_checker")) {
      return errorResponse(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing checker access is required for this site.",
      );
    }

    const landing = await prisma.landing.findFirst({
      where: { id: landingId, siteId },
      select: { id: true, recorderId: true, status: true, revision: true },
    });
    if (!landing)
      return errorResponse(
        404,
        "LANDING_NOT_FOUND",
        "The landing was not found at this site.",
      );
    if (landing.recorderId === actor.userId) {
      return errorResponse(
        403,
        "SEPARATION_REQUIRED",
        "A different authorised staff member must verify this landing.",
      );
    }
    if (landing.status !== "pending" || landing.revision !== body.revision) {
      return errorResponse(
        409,
        "LANDING_CHANGED",
        "The landing changed or is no longer awaiting verification.",
      );
    }

    const updated = await prisma.landing.updateMany({
      where: {
        id: landingId,
        siteId,
        status: "pending",
        revision: body.revision,
        recorderId: { not: actor.userId },
      },
      data: {
        status: "verified",
        verifierId: actor.userId,
        revision: { increment: 1 },
      },
    });
    if (updated.count !== 1) {
      return errorResponse(
        409,
        "LANDING_CHANGED",
        "The landing changed or is no longer awaiting verification.",
      );
    }
    return Response.json(
      {
        id: landingId,
        status: "verified",
        revision: Number(body.revision) + 1,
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
    return errorResponse(
      500,
      "VERIFICATION_FAILED",
      "The landing could not be verified.",
    );
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorResponse(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
