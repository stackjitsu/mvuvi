import { prisma } from "@/db/client";
import { validateVisit } from "@/server/application/ops/fixed-point";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; pointId: string }> };

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Records one repeat visit at a fixed point: count, surveyed area and method.
export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, pointId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("environment_reviewer"))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental reviewer access is required for this site.",
      );

    const point = await prisma.environmentalFixedPoint.findFirst({
      where: { id: pointId, siteId },
      select: { id: true },
    });
    if (!point)
      return error(404, "POINT_NOT_FOUND", "That point is not at this site.");

    const body: unknown = await request.json().catch(() => null);
    const validated = validateVisit(body, new Date());
    if (!validated.ok) return error(400, validated.code, validated.message);

    const visit = await prisma.environmentalVisit.create({
      data: {
        pointId,
        recordedById: actor.userId,
        visitedAt: validated.value.visitedAt,
        areaSqm: validated.value.areaSqm,
        itemCount: validated.value.itemCount,
        method: validated.value.method,
        note: validated.value.note,
      },
      select: { id: true, visitedAt: true, itemCount: true },
    });
    return Response.json(visit, { status: 201, headers: privateHeaders });
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError)
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    return error(500, "VISIT_FAILED", "The visit could not be recorded.");
  }
}

function error(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}
