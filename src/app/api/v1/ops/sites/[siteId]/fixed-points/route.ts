import { prisma } from "@/db/client";
import { validatePointLabel } from "@/server/application/ops/fixed-point";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string }> };

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Lists the site's fixed observation points with each visit's count per square metre.
export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await requireReviewer(request, context);
    if (actor instanceof Response) return actor;
    const points = await prisma.environmentalFixedPoint.findMany({
      where: { siteId: actor.siteId },
      orderBy: { label: "asc" },
      select: {
        id: true,
        label: true,
        visits: {
          // Newest 200 visits, returned oldest-first below for reading as a series.
          orderBy: { visitedAt: "desc" },
          take: 200,
          select: {
            visitedAt: true,
            areaSqm: true,
            itemCount: true,
            method: true,
          },
        },
      },
    });
    return Response.json(
      {
        points: points.map((point) => ({
          id: point.id,
          label: point.label,
          visits: [...point.visits].reverse().map((visit) => {
            const area = Number(visit.areaSqm);
            return {
              visitedAt: visit.visitedAt.toISOString(),
              areaSqm: area,
              itemCount: visit.itemCount,
              itemsPerSqm: Math.round((visit.itemCount / area) * 1000) / 1000,
              method: visit.method,
            };
          }),
        })),
      },
      { headers: privateHeaders },
    );
  } catch (cause) {
    return failure(
      cause,
      "FIXED_POINTS_FAILED",
      "Fixed points could not be loaded.",
    );
  }
}

// Creates a fixed point. Repeat visits are only comparable at the same point.
export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await requireReviewer(request, context);
    if (actor instanceof Response) return actor;
    const body: unknown = await request.json().catch(() => null);
    const label = validatePointLabel(isRecord(body) ? body.label : undefined);
    if (!label)
      return error(
        400,
        "INVALID_POINT_LABEL",
        "Give the point a label of 2 to 80 characters.",
      );
    const point = await prisma.environmentalFixedPoint.create({
      data: { siteId: actor.siteId, label },
      select: { id: true, label: true },
    });
    return Response.json(point, { status: 201, headers: privateHeaders });
  } catch (cause) {
    if (isUniqueViolation(cause))
      return error(
        409,
        "POINT_EXISTS",
        "A point with that label already exists.",
      );
    return failure(
      cause,
      "FIXED_POINT_FAILED",
      "The fixed point could not be created.",
    );
  }
}

// Shared access check: environment reviewer capability for this site.
async function requireReviewer(
  request: Request,
  context: RouteContext,
): Promise<{ userId: string; siteId: string } | Response> {
  const actor = await getReporterIdentity(request.headers);
  const { siteId } = await context.params;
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
  return { userId: actor.userId, siteId };
}

function failure(cause: unknown, code: string, message: string) {
  if (cause instanceof ReporterAuthorizationError)
    return Response.json(
      { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
      { status: cause.status, headers: privateHeaders },
    );
  return error(500, code, message);
}

function isUniqueViolation(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { code?: string }).code === "P2002"
  );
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
