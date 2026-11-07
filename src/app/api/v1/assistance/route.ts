import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Only a generic assistance request is collected: no sale amounts, notes, or
// proposed changes. The owner must already be linked to the selected landing.
export async function GET(request: Request) {
  try {
    const owner = await getReporterIdentity(request.headers);
    const items = await prisma.assistanceRequest.findMany({
      where: { ownerId: owner.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, landingId: true, status: true, createdAt: true },
    });
    return Response.json({ items }, { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    const owner = await getReporterIdentity(request.headers);
    const key = request.headers.get("Idempotency-Key")?.trim();
    const body: unknown = await request.json().catch(() => null);
    if (
      !key ||
      key.length > 128 ||
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      !("landingId" in body) ||
      typeof body.landingId !== "string" ||
      !body.landingId ||
      body.landingId.length > 128
    ) {
      return Response.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message:
              "Provide a linked landing and an idempotency key; do not include personal or financial details.",
          },
        },
        { status: 400, headers },
      );
    }
    const landing = await prisma.landing.findFirst({
      where: { id: body.landingId, participant: { userId: owner.userId } },
      select: { id: true, siteId: true },
    });
    if (!landing)
      return Response.json(
        {
          error: {
            code: "LANDING_NOT_FOUND",
            message: "That landing is not linked to your account.",
          },
        },
        { status: 404, headers },
      );
    const where = {
      ownerId_idempotencyKey: { ownerId: owner.userId, idempotencyKey: key },
    };
    const existing = await prisma.assistanceRequest.findUnique({
      where,
      select: { id: true, landingId: true, status: true, createdAt: true },
    });
    if (existing)
      return existing.landingId === landing.id
        ? Response.json(existing, { headers })
        : Response.json(
            {
              error: {
                code: "IDEMPOTENCY_CONFLICT",
                message: "This request key belongs to a different landing.",
              },
            },
            { status: 409, headers },
          );
    try {
      const item = await prisma.assistanceRequest.create({
        data: {
          ownerId: owner.userId,
          siteId: landing.siteId,
          landingId: landing.id,
          idempotencyKey: key,
        },
        select: { id: true, landingId: true, status: true, createdAt: true },
      });
      return Response.json(item, { status: 201, headers });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        const replay = await prisma.assistanceRequest.findUnique({
          where,
          select: { id: true, landingId: true, status: true, createdAt: true },
        });
        if (replay?.landingId === landing.id)
          return Response.json(replay, { headers });
        return Response.json(
          {
            error: {
              code: "IDEMPOTENCY_CONFLICT",
              message: "This request key belongs to a different landing.",
            },
          },
          { status: 409, headers },
        );
      }
      throw error;
    }
  } catch (error) {
    return failure(error);
  }
}

function failure(error: unknown) {
  if (error instanceof ReporterAuthorizationError)
    return Response.json(
      { error: { code: "AUTHENTICATION_REQUIRED", message: error.message } },
      { status: error.status, headers },
    );
  return Response.json(
    {
      error: {
        code: "ASSISTANCE_UNAVAILABLE",
        message:
          "The assistance request is unavailable. Try again or contact the Mvuvi team directly.",
      },
    },
    { status: 503, headers },
  );
}
