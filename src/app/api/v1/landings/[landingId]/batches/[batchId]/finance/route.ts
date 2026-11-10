import { prisma } from "@/db/client";
import {
  retiredSelfServiceResponse,
  selfServiceRetired,
} from "@/server/application/shared/retired-self-service";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ landingId: string; batchId: string }> };
const costCategories = [
  "fuel",
  "ice",
  "gear",
  "transport",
  "market_fee",
  "other",
] as const;

export async function POST(request: Request, context: RouteContext) {
  if (selfServiceRetired()) return retiredSelfServiceResponse();
  try {
    const fisher = await getReporterIdentity(request.headers);
    const { landingId, batchId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const finance = parseFinance(body);
    if (!finance)
      return error(400, "INVALID_FINANCE", "Check the sale and cost details.");

    const ownedBatch = await prisma.landingBatch.findFirst({
      where: {
        id: batchId,
        landingId,
        isCurrent: true,
        landing: { participant: { userId: fisher.userId } },
      },
      select: { id: true },
    });
    if (!ownedBatch)
      return error(
        404,
        "LANDING_NOT_FOUND",
        "That landing is not linked to your account.",
      );

    await prisma.$transaction(async (tx) => {
      await tx.landingBatch.update({
        where: { id: batchId },
        data: {
          saleStatus: finance.saleStatus,
          saleAmountCents: finance.saleAmountCents,
          costsComplete: finance.costsComplete,
        },
      });
      await tx.landingBatchCost.deleteMany({ where: { batchId } });
      if (finance.costs.length) {
        await tx.landingBatchCost.createMany({
          data: finance.costs.map((cost) => ({
            batchId,
            category: cost.category,
            amountCents: BigInt(cost.amountCents),
            currency: "KES",
            note: cost.note,
            recordedById: fisher.userId,
          })),
        });
      }
    });
    return Response.json(
      { batchId, ...finance, currency: "KES" },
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
      "FINANCE_SAVE_FAILED",
      "The catch finances could not be saved.",
    );
  }
}

function parseFinance(value: unknown) {
  if (!isRecord(value)) return null;
  const saleStatus = value.saleStatus;
  if (
    !["unknown", "not_sold", "agreed", "received"].includes(String(saleStatus))
  )
    return null;
  let saleAmountCents: number | null = null;
  if (saleStatus === "agreed" || saleStatus === "received") {
    if (
      typeof value.saleAmountKes !== "number" ||
      !Number.isFinite(value.saleAmountKes) ||
      value.saleAmountKes <= 0 ||
      value.saleAmountKes > 100_000_000
    )
      return null;
    saleAmountCents = Math.round(value.saleAmountKes * 100);
  }
  if (
    typeof value.costsComplete !== "boolean" ||
    !Array.isArray(value.costs) ||
    value.costs.length > 20
  )
    return null;
  const costs: Array<{
    category: string;
    amountCents: number;
    note: string | null;
  }> = [];
  for (const item of value.costs) {
    if (
      !isRecord(item) ||
      !costCategories.includes(item.category as (typeof costCategories)[number])
    )
      return null;
    if (
      typeof item.amountKes !== "number" ||
      !Number.isFinite(item.amountKes) ||
      item.amountKes < 0 ||
      item.amountKes > 10_000_000
    )
      return null;
    const note =
      item.note === undefined || item.note === null
        ? null
        : typeof item.note === "string"
          ? item.note.trim()
          : false;
    if (note === false || (typeof note === "string" && note.length > 240))
      return null;
    costs.push({
      category: item.category as string,
      amountCents: Math.round(item.amountKes * 100),
      note,
    });
  }
  return {
    saleStatus: saleStatus as string,
    saleAmountCents,
    costsComplete: value.costsComplete,
    costs,
  };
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

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
