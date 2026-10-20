import {
  ReporterAuthorizationError,
  type ReporterIdentity,
} from "@/server/auth/reporter-identity";
import { ApplicationApiError } from "./errors";
import type { ReportViewerIdentity } from "./access";
import type { ReportService } from "./service";
import { toReportRepresentation } from "./types";
import { parseIdempotencyKey, parseMultipartSubmission } from "./validation";

export type ReporterIdentityResolver = (
  headers: Headers,
) => Promise<ReporterIdentity>;

export type ReportViewerIdentityResolver = (
  headers: Headers,
) => Promise<ReportViewerIdentity>;

export type ReportApiDependencies = {
  identity: ReporterIdentityResolver;
  viewerIdentity: ReportViewerIdentityResolver;
  service: ReportService;
};

export function createReportApi({
  identity,
  viewerIdentity,
  service,
}: ReportApiDependencies) {
  return {
    async list(request: Request): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const url = new URL(request.url);
        const page = await service.list(
          reporter.userId,
          url.searchParams.get("limit"),
          url.searchParams.get("cursor"),
        );
        return jsonResponse({
          items: page.records.map(toReportRepresentation),
          nextCursor: page.nextCursor,
        });
      });
    },

    async create(request: Request): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const idempotencyKey = parseIdempotencyKey(
          request.headers.get("Idempotency-Key"),
        );
        const payload = await parseMultipartSubmission(request);
        const result = await service.submit(reporter.userId, {
          ...payload,
          idempotencyKey,
        });
        return submissionResponse(result);
      });
    },

    async detail(request: Request, reportId: string): Promise<Response> {
      return respond(async () => {
        const viewer = await viewerIdentity(request.headers);
        const report =
          viewer.role === "reviewer"
            ? await service.reviewerDetail(reportId)
            : await service.detail(viewer.userId, reportId);
        return jsonResponse(toReportRepresentation(report));
      });
    },

    async photo(request: Request, reportId: string): Promise<Response> {
      return respond(async () => {
        const viewer = await viewerIdentity(request.headers);
        const photo =
          viewer.role === "reviewer"
            ? await service.reviewerPrivatePhoto(reportId)
            : await service.privatePhoto(viewer.userId, reportId);
        return new Response(Buffer.from(photo.bytes), {
          status: 200,
          headers: {
            "Cache-Control": "private, no-store",
            "Content-Type": photo.mediaType,
            "Content-Length": String(photo.bytes.byteLength),
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
          },
        });
      }, photoHeaders);
    },

    async correction(request: Request, reportId: string): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const idempotencyKey = parseIdempotencyKey(
          request.headers.get("Idempotency-Key"),
        );
        const payload = await parseMultipartSubmission(request);
        const result = await service.correction(reporter.userId, reportId, {
          ...payload,
          idempotencyKey,
        });
        return submissionResponse(result);
      });
    },

    async retryClassification(
      request: Request,
      reportId: string,
    ): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const report = await service.retryClassification(
          reporter.userId,
          reportId,
        );
        const headers = privateApiHeaders();
        headers.set("Location", `/api/v1/reports/${report.id}`);
        return Response.json(toReportRepresentation(report), {
          status: 202,
          headers,
        });
      });
    },
  };
}

function submissionResponse(result: {
  report: { id: string } & Record<string, unknown>;
  idempotentReplay: boolean;
}): Response {
  const headers = privateApiHeaders();
  headers.set("Location", `/api/v1/reports/${result.report.id}`);
  if (result.idempotentReplay) headers.set("Idempotent-Replay", "true");
  return Response.json(result.report, {
    status: result.idempotentReplay ? 200 : 201,
    headers,
  });
}

function jsonResponse(body: unknown): Response {
  return Response.json(body, { headers: privateApiHeaders() });
}

function privateApiHeaders(): Headers {
  return new Headers({ "Cache-Control": "private, no-store" });
}

const photoHeaders = new Headers({
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
});

async function respond(
  action: () => Promise<Response>,
  extraHeaders?: Headers,
): Promise<Response> {
  try {
    const response = await action();
    if (extraHeaders) {
      const headers = new Headers(response.headers);
      extraHeaders.forEach((value, name) => headers.set(name, value));
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    return response;
  } catch (error) {
    const headers = extraHeaders
      ? new Headers(extraHeaders)
      : privateApiHeaders();
    headers.set("Content-Type", "application/json; charset=utf-8");
    if (error instanceof ReporterAuthorizationError) {
      return Response.json(
        {
          error: {
            code:
              error.status === 401
                ? "AUTHENTICATION_REQUIRED"
                : "REPORTER_REQUIRED",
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
