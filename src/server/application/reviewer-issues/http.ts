import {
  ReviewerAuthorizationError,
  type ReviewerIdentity,
} from "@/server/auth/reviewer-identity";
import { ApplicationApiError } from "../reports/errors";
import {
  createIssueGridService,
  PrismaIssueGridRepository,
} from "./issue-grid";

type ReviewerIdentityResolver = (headers: Headers) => Promise<ReviewerIdentity>;

const service = createIssueGridService(new PrismaIssueGridRepository());

export function createReviewerIssueApi(identity: ReviewerIdentityResolver) {
  return {
    async issueGrid(request: Request): Promise<Response> {
      try {
        await identity(request.headers);
        const url = new URL(request.url);
        const result = await service.list(
          url.searchParams.get("fromMonth"),
          url.searchParams.get("toMonth"),
        );
        return Response.json(result, {
          headers: { "Cache-Control": "private, no-store" },
        });
      } catch (error) {
        const headers = new Headers({
          "Cache-Control": "private, no-store",
          "Content-Type": "application/json; charset=utf-8",
        });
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
            { status: error.status, headers },
          );
        }
        if (error instanceof ApplicationApiError) {
          return Response.json(
            {
              error: {
                code: error.code,
                message: error.message,
                ...(error.fieldErrors
                  ? { fieldErrors: error.fieldErrors }
                  : {}),
              },
            },
            { status: error.status, headers },
          );
        }
        return Response.json(
          {
            error: {
              code: "INTERNAL_ERROR",
              message: "The issue map could not be loaded.",
            },
          },
          { status: 500, headers },
        );
      }
    },
  };
}
