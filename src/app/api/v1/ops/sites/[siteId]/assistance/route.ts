import { prisma } from "@/db/client";
import { formatRecordNumber } from "@/lib/record-number";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Explicit capability only; station or environmental access alone is not enough.
// This queue does not return private finance, contact information or notes.
export async function GET(
  request: Request,
  context: { params: Promise<{ siteId: string }> },
) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("assistance_coordinator"))
      return Response.json(
        {
          error: {
            code: "SITE_ACCESS_REQUIRED",
            message: "Assistance coordinator access is required.",
          },
        },
        { status: 403, headers },
      );
    const items = await prisma.assistanceRequest.findMany({
      where: { siteId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        landingId: true,
        status: true,
        createdAt: true,
        landing: {
          select: {
            recordNumber: true,
            createdAt: true,
            participant: {
              select: { displayName: true, externalReference: true },
            },
          },
        },
      },
    });
    return Response.json(
      {
        items: items.map(({ landing, ...item }) => ({
          ...item,
          landingReference: formatRecordNumber(
            "landing",
            landing.recordNumber,
            landing.createdAt,
          ),
          landing: { participant: landing.participant },
        })),
      },
      { headers },
    );
  } catch (error) {
    if (error instanceof ReporterAuthorizationError)
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: error.message } },
        { status: error.status, headers },
      );
    return Response.json(
      {
        error: {
          code: "ASSISTANCE_UNAVAILABLE",
          message: "Assistance requests could not be loaded.",
        },
      },
      { status: 503, headers },
    );
  }
}
