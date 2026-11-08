import { prisma } from "@/db/client";
import { resolveSaleReceivedAt } from "@/server/application/ops/sale-timing";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ siteId: string; landingId: string; batchId: string }>;
};

const saleStatuses = ["unknown", "not_sold", "agreed", "received"] as const;
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Assisted record of a sale status, entered by a checker at the BMU station.
// The received date is set by the app when a checker marks money received.
export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, landingId, batchId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_checker"))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing checker access is required for this site.",
      );

    const body: unknown = await request.json().catch(() => null);
    const status = isRecord(body) ? body.saleStatus : undefined;
    if (!saleStatuses.includes(status as (typeof saleStatuses)[number]))
      return error(
        400,
        "INVALID_SALE_STATUS",
        "Choose unknown, not_sold, agreed or received.",
      );
    const amountKes = isRecord(body) ? Number(body.saleAmountKes) : NaN;
    const needsAmount = status === "agreed" || status === "received";
    if (needsAmount && (!Number.isFinite(amountKes) || amountKes <= 0))
      return error(
        400,
        "SALE_AMOUNT_REQUIRED",
        "Enter the agreed or received amount in KES.",
      );
    if (Number.isFinite(amountKes) && amountKes > 10_000_000)
      return error(400, "SALE_AMOUNT_TOO_LARGE", "Check the amount entered.");

    const batch = await prisma.landingBatch.findFirst({
      where: {
        id: batchId,
        isCurrent: true,
        landingId,
        landing: { siteId },
      },
      select: { id: true, saleStatus: true, saleReceivedAt: true },
    });
    if (!batch)
      return error(
        404,
        "BATCH_NOT_FOUND",
        "The batch was not found at this site.",
      );

    const now = new Date();
    const saleReceivedAt = resolveSaleReceivedAt(batch, status as string, now);
    await prisma.landingBatch.update({
      where: { id: batchId },
      data: {
        saleStatus: status as string,
        saleAmountCents: needsAmount
          ? BigInt(Math.round(amountKes * 100))
          : null,
        saleReceivedAt,
        saleStatusSetById: actor.userId,
      },
    });
    return Response.json(
      {
        batchId,
        saleStatus: status,
        saleReceivedAt: saleReceivedAt?.toISOString() ?? null,
      },
      { headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    }
    return error(
      500,
      "SALE_UPDATE_FAILED",
      "The sale status could not be saved.",
    );
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function error(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}
