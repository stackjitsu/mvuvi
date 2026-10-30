import { headers } from "next/headers";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";
import {
  CoastalBriefUnavailableError,
  fetchCoastalBrief,
  isCoastalAreaId,
} from "@/server/application/coastal-brief/open-meteo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await getReporterIdentity(await headers());
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "REPORTER_AUTH_REQUIRED", message: error.message } },
        {
          status: error.status,
          headers: { "Cache-Control": "private, no-store" },
        },
      );
    }
    throw error;
  }

  const area = new URL(request.url).searchParams.get("area");
  if (!area || !isCoastalAreaId(area)) {
    return Response.json(
      {
        error: {
          code: "INVALID_COASTAL_AREA",
          message: "Select one of the supported coastal areas.",
        },
      },
      { status: 422, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  try {
    const brief = await fetchCoastalBrief(area);
    return Response.json(brief, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof CoastalBriefUnavailableError) {
      return Response.json(
        {
          error: {
            code: "COASTAL_BRIEF_UNAVAILABLE",
            message: "The forecast is temporarily unavailable.",
          },
        },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return Response.json(
      {
        error: {
          code: "COASTAL_BRIEF_ERROR",
          message: "The coastal forecast could not be loaded.",
        },
      },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
