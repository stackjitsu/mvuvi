import { prisma } from "@/db/client";
import type { Prisma } from "@/generated/prisma/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";
import { readIdempotencyKey } from "./trip-rules";

// Shared HTTP plumbing for the BMU trip routes. Same identity, site
// assignment, error shape and cache headers as /api/v1/ops/sites/[siteId]/...

export const BMU_READ_CAPABILITIES = ["landing_attendant", "landing_checker"];
export const BMU_WRITE_CAPABILITIES = ["landing_attendant"];

export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export class TripApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "TripApiError";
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

/**
 * Runs a BMU handler with the reporter identity, mapping known errors to the
 * `{ error: { code, message } }` shape.
 */
export async function withBmuActor(
  request: Request,
  fallback: { code: string; message: string },
  handler: (actor: { userId: string }) => Promise<Response>,
): Promise<Response> {
  try {
    const actor = await getReporterIdentity(request.headers);
    return await handler(actor);
  } catch (cause) {
    return errorResponse(cause, fallback);
  }
}

export function errorResponse(
  cause: unknown,
  fallback: { code: string; message: string },
): Response {
  if (cause instanceof ReporterAuthorizationError)
    return fail(cause.status, "AUTHENTICATION_REQUIRED", cause.message);
  if (cause instanceof TripApiError)
    return fail(cause.status, cause.code, cause.message);
  return fail(500, fallback.code, fallback.message);
}

export async function requireSiteCapability(
  siteId: string,
  userId: string,
  anyOf: string[],
  message = "BMU landing-station access is required for this site.",
): Promise<string[]> {
  const assignment = await prisma.siteAssignment.findUnique({
    where: { siteId_userId: { siteId, userId } },
    select: { capabilities: true },
  });
  const capabilities = assignment?.capabilities ?? [];
  if (!capabilities.some((capability) => anyOf.includes(capability)))
    throw new TripApiError(403, "SITE_ACCESS_REQUIRED", message);
  return capabilities;
}

export function requireIdempotencyKey(request: Request): string {
  const key = readIdempotencyKey(request.headers);
  if (!key)
    throw new TripApiError(
      400,
      "IDEMPOTENCY_KEY_REQUIRED",
      "A valid Idempotency-Key is required.",
    );
  return key;
}

export async function readJsonBody(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}

export function isUniqueConflict(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "P2002"
  );
}

type MutationResult = {
  status: number;
  body: Record<string, unknown>;
  /** What a replay returns; defaults to body. Never include secrets here. */
  receiptBody?: Record<string, unknown>;
};

/**
 * Idempotent BMU mutation: same key and same request hash replays the stored
 * response; same key with a different request is 409 IDEMPOTENCY_CONFLICT.
 * The mutation and its receipt commit together.
 */
export async function runIdempotentMutation(
  actorId: string,
  idempotencyKey: string,
  operation: string,
  hash: string,
  execute: (tx: Prisma.TransactionClient) => Promise<MutationResult>,
): Promise<Response> {
  const where = { actorId_idempotencyKey: { actorId, idempotencyKey } };
  const replay = async () => {
    const previous = await prisma.bmuMutationReceipt.findUnique({ where });
    if (!previous) return null;
    if (previous.operation !== operation || previous.requestHash !== hash)
      return fail(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This key was already used for a different request.",
      );
    return json(
      { ...(previous.response as Record<string, unknown>), replay: true },
      previous.status,
    );
  };
  const earlier = await replay();
  if (earlier) return earlier;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const outcome = await execute(tx);
      await tx.bmuMutationReceipt.create({
        data: {
          actorId,
          idempotencyKey,
          operation,
          requestHash: hash,
          status: outcome.status,
          response: (outcome.receiptBody ??
            outcome.body) as Prisma.InputJsonValue,
        },
      });
      return outcome;
    });
    return json({ ...result.body, replay: false }, result.status);
  } catch (cause) {
    if (isUniqueConflict(cause)) {
      const raced = await replay();
      if (raced) return raced;
    }
    throw cause;
  }
}
