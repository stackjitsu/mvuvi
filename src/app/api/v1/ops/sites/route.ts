import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const assignments = await prisma.siteAssignment.findMany({
      where: {
        userId: actor.userId,
        capabilities: {
          hasSome: ["environment_operator", "environment_reviewer"],
        },
      },
      orderBy: { site: { name: "asc" } },
      select: {
        siteId: true,
        capabilities: true,
        site: { select: { name: true } },
      },
    });
    return Response.json(
      {
        items: assignments.map((assignment) => ({
          id: assignment.siteId,
          name: assignment.site.name,
          capabilities: assignment.capabilities,
        })),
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
    return Response.json(
      {
        error: {
          code: "SITES_UNAVAILABLE",
          message: "Assigned sites could not be loaded.",
        },
      },
      { status: 500, headers: privateHeaders },
    );
  }
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
