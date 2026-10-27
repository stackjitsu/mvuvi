import {
  ReporterAuthorizationError,
  type ReporterIdentity,
} from "@/server/auth/reporter-identity";
import { ApplicationApiError } from "../reports/errors";
import type { FieldInputService } from "./service";
import {
  toCatchRepresentation,
  toFieldObservationRepresentation,
} from "./types";
import {
  parseCatchSubmission,
  parseIdempotencyKey,
  parseMultipartObservation,
} from "./validation";

export type ReporterIdentityResolver = (
  headers: Headers,
) => Promise<ReporterIdentity>;

export type FieldInputApiDependencies = {
  identity: ReporterIdentityResolver;
  service: FieldInputService;
};

export function createFieldInputApi({
  identity,
  service,
}: FieldInputApiDependencies) {
  return {
    async listObservations(request: Request): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const url = new URL(request.url);
        const page = await service.listObservations(
          reporter.userId,
          url.searchParams.get("limit"),
          url.searchParams.get("cursor"),
        );
        return jsonResponse({
          items: page.records.map(toFieldObservationRepresentation),
          nextCursor: page.nextCursor,
        });
      });
    },

    async createObservation(request: Request): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const idempotencyKey = parseIdempotencyKey(
          request.headers.get("Idempotency-Key"),
        );
        const payload = await parseMultipartObservation(request);
        const result = await service.submitObservation(reporter.userId, {
          ...payload,
          idempotencyKey,
        });
        return submissionResponse(
          toFieldObservationRepresentation(result.observation),
          `/api/v1/observations/${result.observation.id}`,
          result.idempotentReplay,
        );
      });
    },

    async observationPhoto(
      request: Request,
      observationId: string,
    ): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const photo = await service.observationPhoto(
          reporter.userId,
          observationId,
        );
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

    async listCatches(request: Request): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const url = new URL(request.url);
        const page = await service.listCatches(
          reporter.userId,
          url.searchParams.get("limit"),
          url.searchParams.get("cursor"),
        );
        return jsonResponse({
          items: page.records.map(toCatchRepresentation),
          nextCursor: page.nextCursor,
        });
      });
    },

    async createCatch(request: Request): Promise<Response> {
      return respond(async () => {
        const reporter = await identity(request.headers);
        const idempotencyKey = parseIdempotencyKey(
          request.headers.get("Idempotency-Key"),
        );
        const payload = await parseCatchSubmission(request);
        const result = await service.submitCatch(reporter.userId, {
          ...payload,
          idempotencyKey,
        });
        return submissionResponse(
          toCatchRepresentation(result.catchRecord),
          null,
          result.idempotentReplay,
        );
      });
    },
  };
}

function submissionResponse(
  body: unknown,
  location: string | null,
  idempotentReplay: boolean,
): Response {
  const headers = privateApiHeaders();
  if (location) headers.set("Location", location);
  if (idempotentReplay) headers.set("Idempotent-Replay", "true");
  return Response.json(body, {
    status: idempotentReplay ? 200 : 201,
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
