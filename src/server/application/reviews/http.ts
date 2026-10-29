import {
  ReporterAuthorizationError,
  type ReporterIdentity,
} from "../../auth/reporter-identity";
import {
  ReviewerAuthorizationError,
  type ReviewerIdentity,
} from "../../auth/reviewer-identity";
import { ApplicationApiError, unavailable } from "./errors";
import type { ReviewService } from "./service";
import {
  historyQuery,
  key,
  noQuery,
  queueQuery,
  readCommand,
  reportId,
} from "./validation";
export type ReviewApiDependencies = {
  identity: (headers: Headers) => Promise<ReviewerIdentity>;
  reporterIdentity: (headers: Headers) => Promise<ReporterIdentity>;
  service: ReviewService;
  origin: () => string;
};
export function createReviewApi(deps: ReviewApiDependencies) {
  function reviewer(
    action: (
      request: Request,
      id: string,
      actor: ReviewerIdentity,
    ) => Promise<Response>,
    photo = false,
  ) {
    return (request: Request, id = "") =>
      respond(async () => {
        const actor = await deps.identity(request.headers);
        return action(request, id, actor);
      }, photo);
  }
  return {
    retired: reviewer(async () =>
      json(
        {
          error: {
            code: "REVIEW_ENDPOINT_RETIRED",
            message:
              "Use the reviewer event endpoint with an explicit revision.",
          },
        },
        410,
      ),
    ),
    list: reviewer(async (request) =>
      json(await deps.service.list(queueQuery(new URL(request.url)))),
    ),
    detail: reviewer(async (request, id) => {
      noQuery(new URL(request.url));
      return json(await deps.service.detail(reportId(id)));
    }),
    photo: reviewer(async (request, id) => {
      noQuery(new URL(request.url));
      const photo = await deps.service.photo(reportId(id));
      return new Response(Buffer.from(photo.bytes), {
        headers: {
          "Content-Type": photo.mediaType,
          "Content-Length": String(photo.bytes.byteLength),
          "Content-Disposition": "inline",
        },
      });
    }, true),
    history: reviewer(async (request, id) => {
      reportId(id);
      return json(
        await deps.service.history(
          id,
          historyQuery(new URL(request.url), id, "events"),
        ),
      );
    }),
    attempts: reviewer(async (request, id) => {
      reportId(id);
      return json(
        await deps.service.attempts(
          id,
          historyQuery(new URL(request.url), id, "attempts"),
        ),
      );
    }),
    append: reviewer(async (request, id, actor) => {
      reportId(id);
      noQuery(new URL(request.url));
      const idempotencyKey = key(request.headers.get("idempotency-key"));
      const command = await readCommand(request, deps.origin());
      const result = await deps.service.append(
        actor,
        id,
        idempotencyKey,
        command,
      );
      return json(
        { event: result.event },
        result.idempotentReplay ? 200 : 201,
        {
          Location: `/api/v1/reviewer/reports/${id}/events`,
          ...(result.idempotentReplay ? { "Idempotent-Replay": "true" } : {}),
        },
      );
    }),
    reporterSummary: (request: Request, id: string) =>
      respond(async () => {
        const actor = await deps.reporterIdentity(request.headers);
        reportId(id);
        noQuery(new URL(request.url));
        return json(await deps.service.reporterSummary(actor.userId, id));
      }),
  };
}
function json(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return Response.json(body, { status, headers });
}
async function respond(
  action: () => Promise<Response>,
  photo = false,
): Promise<Response> {
  let response: Response;
  try {
    response = await action();
  } catch (error) {
    let status = 500;
    let code = "INTERNAL_ERROR";
    let message = "The request could not be completed.";
    if (
      error instanceof ReviewerAuthorizationError ||
      error instanceof ReporterAuthorizationError
    ) {
      status = error.status;
      code =
        status === 401
          ? "AUTHENTICATION_REQUIRED"
          : error instanceof ReviewerAuthorizationError
            ? "REVIEWER_REQUIRED"
            : "REPORTER_REQUIRED";
      message = error.message;
    } else {
      const dbCode =
        error && typeof error === "object" && "code" in error
          ? String(error.code)
          : "";
      const mapped =
        [
          "42P01",
          "42703",
          "ECONNREFUSED",
          "ENOTFOUND",
          "ETIMEDOUT",
          "57P01",
          "53300",
        ].includes(dbCode) ||
        dbCode.startsWith("08") ||
        (error instanceof Error && error.message === "Database unavailable.")
          ? unavailable()
          : error;
      if (mapped instanceof ApplicationApiError) {
        status = mapped.status;
        code = mapped.code;
        message = mapped.message;
      }
    }
    response = json({ error: { code, message } }, status);
  }
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  if (photo) headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, { status: response.status, headers });
}
