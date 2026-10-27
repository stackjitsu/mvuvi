import {
  ReviewerAuthorizationError,
  type ReviewerIdentity,
} from "@/server/auth/reviewer-identity";
import { ApplicationApiError } from "./errors";
import type { ReportService } from "./service";
import { toReportRepresentation } from "./types";
import { parseIdempotencyKey, parseReviewJson } from "./validation";

export type ReviewerIdentityResolver = (
  headers: Headers,
) => Promise<ReviewerIdentity>;

export type ReviewerApiDependencies = {
  identity: ReviewerIdentityResolver;
  service: ReportService;
};

export function createReviewerApi({
  identity,
  service,
}: ReviewerApiDependencies) {
  return {
    async queue(request: Request): Promise<Response> {
      return respond(async () => {
        await identity(request.headers);
        const url = new URL(request.url);
        const page = await service.reviewerQueue(
          url.searchParams.get("limit"),
          url.searchParams.get("cursor"),
          url.searchParams.get("filter"),
        );
        return jsonResponse({
          items: page.reports.map(toReportRepresentation),
          nextCursor: page.nextCursor,
        });
      });
    },

    async recordReview(request: Request, reportId: string): Promise<Response> {
      return respond(async () => {
        const reviewer = await identity(request.headers);
        const idempotencyKey = parseIdempotencyKey(
          request.headers.get("Idempotency-Key"),
        );
        const review = parseReviewJson(await parseJsonBody(request));
        const result = await service.recordReview(reviewer.userId, reportId, {
          ...review,
          idempotencyKey,
        });
        const headers = privateApiHeaders();
        headers.set("Location", `/api/v1/reports/${result.report.id}`);
        if (result.idempotentReplay) {
          headers.set("Idempotent-Replay", "true");
        }
        return Response.json(result.report, {
          status: result.idempotentReplay ? 200 : 201,
          headers,
        });
      });
    },
  };
}

async function parseJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new ApplicationApiError(
      422,
      "VALIDATION_ERROR",
      "Submit an application/json request.",
      { form: ["Submit an application/json request."] },
    );
  }
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && Number(contentLength) > 16 * 1024) {
    await request.body?.cancel().catch(() => undefined);
    throw new ApplicationApiError(
      413,
      "REQUEST_TOO_LARGE",
      "The review body must be 16 KiB or smaller.",
    );
  }
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > 16 * 1024) {
    throw new ApplicationApiError(
      413,
      "REQUEST_TOO_LARGE",
      "The review body must be 16 KiB or smaller.",
    );
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApplicationApiError(
      422,
      "VALIDATION_ERROR",
      "The review body must contain valid JSON.",
      { review: ["The review body must contain valid JSON."] },
    );
  }
}

function jsonResponse(body: unknown): Response {
  return Response.json(body, { headers: privateApiHeaders() });
}

function privateApiHeaders(): Headers {
  return new Headers({ "Cache-Control": "private, no-store" });
}

async function respond(action: () => Promise<Response>): Promise<Response> {
  try {
    return await action();
  } catch (error) {
    const headers = privateApiHeaders();
    headers.set("Content-Type", "application/json; charset=utf-8");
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
            ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
          },
        },
        { status: error.status, headers },
      );
    }
    return Response.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "The request could not be completed.",
        },
      },
      { status: 500, headers },
    );
  }
}
