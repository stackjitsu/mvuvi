import "server-only";

import {
  COASTAL_AREA_IDS,
  type CoastalAreaId,
  type CoastalBriefResponse,
  type ReviewerCoastalAreaBrief,
  type ReviewerCoastalMapResponse,
} from "@/contracts/coastal-brief";
import {
  ReviewerAuthorizationError,
  type ReviewerIdentity,
} from "@/server/auth/reviewer-identity";
import { fetchCoastalBrief } from "./open-meteo";

type ReviewerIdentityResolver = (headers: Headers) => Promise<ReviewerIdentity>;
type AreaBriefFetcher = (area: CoastalAreaId) => Promise<CoastalBriefResponse>;

export function createReviewerCoastalBriefApi(
  resolveIdentity: ReviewerIdentityResolver,
  fetchAreaBrief: AreaBriefFetcher = fetchCoastalBrief,
) {
  return {
    async get(request: Request): Promise<Response> {
      try {
        await resolveIdentity(request.headers);
      } catch (error) {
        if (error instanceof ReviewerAuthorizationError) {
          return Response.json(
            {
              error: {
                code:
                  error.status === 401
                    ? "AUTHENTICATION_REQUIRED"
                    : "REVIEWER_REQUIRED",
                message: error.message,
              },
            },
            {
              status: error.status,
              headers: { "Cache-Control": "private, no-store" },
            },
          );
        }
        return Response.json(
          {
            error: {
              code: "INTERNAL_ERROR",
              message: "The reviewer coastal map could not be loaded.",
            },
          },
          {
            status: 500,
            headers: { "Cache-Control": "private, no-store" },
          },
        );
      }

      const areas: ReviewerCoastalAreaBrief[] = await Promise.all(
        COASTAL_AREA_IDS.map(async (area) => {
          try {
            return {
              area,
              status: "available" as const,
              brief: await fetchAreaBrief(area),
            };
          } catch {
            return { area, status: "unavailable" as const };
          }
        }),
      );

      const result: ReviewerCoastalMapResponse = {
        checkedAt: new Date().toISOString(),
        refreshAfterSeconds: 1_800,
        areas,
      };
      return Response.json(result, {
        headers: { "Cache-Control": "private, no-store" },
      });
    },
  };
}
