import { createHash } from "node:crypto";
import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

// Shared HTTP plumbing for /api/v1/ops/sites/{siteId}/drone/... Same
// identity, environmental site assignment, `{error:{code,message}}` shape and
// cache headers as the survey routes.

export const ENV_READ_CAPABILITIES = [
  "environment_operator",
  "environment_reviewer",
];
export const ENV_OPERATOR_CAPABILITIES = ["environment_operator"];
export const ENV_REVIEWER_CAPABILITIES = ["environment_reviewer"];

export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export class DroneApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DroneApiError";
  }
}

export function fail(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: privateHeaders });
}

export async function withDroneActor(
  request: Request,
  fallback: { code: string; message: string },
  handler: (actor: { userId: string }) => Promise<Response>,
): Promise<Response> {
  try {
    const actor = await getReporterIdentity(request.headers);
    return await handler(actor);
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError)
      return fail(cause.status, "AUTHENTICATION_REQUIRED", cause.message);
    if (cause instanceof DroneApiError)
      return fail(cause.status, cause.code, cause.message);
    return fail(500, fallback.code, fallback.message);
  }
}

export async function requireSiteCapability(
  siteId: string,
  userId: string,
  anyOf: string[],
  message = "Environmental access is required for this site.",
): Promise<string[]> {
  const assignment = await prisma.siteAssignment.findUnique({
    where: { siteId_userId: { siteId, userId } },
    select: { capabilities: true },
  });
  const capabilities = assignment?.capabilities ?? [];
  if (!capabilities.some((capability) => anyOf.includes(capability)))
    throw new DroneApiError(403, "SITE_ACCESS_REQUIRED", message);
  return capabilities;
}

export function requireIdempotencyKey(request: Request): string {
  const key = request.headers.get("Idempotency-Key")?.trim();
  if (!key || key.length > 128)
    throw new DroneApiError(
      400,
      "IDEMPOTENCY_KEY_REQUIRED",
      "A valid Idempotency-Key is required.",
    );
  return key;
}

export async function readJsonBody(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}

export function requestHash(scope: string, body: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify({ scope, body }))
    .digest("hex");
}

export function isUniqueConflict(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "P2002"
  );
}

export function idempotencyConflict(): DroneApiError {
  return new DroneApiError(
    409,
    "IDEMPOTENCY_CONFLICT",
    "This key was already used for a different request.",
  );
}
