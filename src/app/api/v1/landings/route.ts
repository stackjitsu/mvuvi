import { prisma } from "@/db/client";
import { formatRecordNumber } from "@/lib/record-number";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  try {
    const identity = await getReporterIdentity(request.headers);
    const where = { participant: { userId: identity.userId } };
    const [landings, summaryBatches, landingCount] = await Promise.all([
      prisma.landing.findMany({
        where,
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
        take: 50,
        include: {
          site: { select: { name: true } },
          batches: {
            where: { isCurrent: true },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              speciesName: true,
              netKg: true,
              measurementSource: true,
              saleAmountCents: true,
              saleStatus: true,
              saleReceivedAt: true,
              costsComplete: true,
              costs: {
                select: {
                  id: true,
                  category: true,
                  amountCents: true,
                  currency: true,
                  note: true,
                },
              },
            },
          },
        },
      }),
      prisma.landingBatch.findMany({
        where: { landing: where, isCurrent: true },
        select: {
          netKg: true,
          saleAmountCents: true,
          saleStatus: true,
          costsComplete: true,
          costs: { select: { amountCents: true } },
          landing: { select: { status: true } },
        },
      }),
      prisma.landing.count({ where }),
    ]);
    const financeSummary = summaryBatches.reduce(
      (summary, batch) => {
        const costsCents = batch.costs.reduce(
          (sum, cost) => sum + Number(cost.amountCents),
          0,
        );
        if (batch.landing.status === "verified")
          summary.verifiedKg += Number(batch.netKg);
        summary.recordedCostsCents += costsCents;
        if (batch.saleStatus === "received" && batch.saleAmountCents !== null)
          summary.salesReceivedCents += Number(batch.saleAmountCents);
        if (
          batch.saleStatus === "received" &&
          batch.saleAmountCents !== null &&
          batch.costsComplete
        ) {
          summary.netOnCompleteCatchesCents +=
            Number(batch.saleAmountCents) - costsCents;
          summary.completeCount += 1;
        } else {
          summary.incompleteCount += 1;
        }
        return summary;
      },
      {
        verifiedKg: 0,
        salesReceivedCents: 0,
        recordedCostsCents: 0,
        netOnCompleteCatchesCents: 0,
        completeCount: 0,
        incompleteCount: 0,
      },
    );

    return Response.json(
      {
        financeSummary,
        hasMore: landingCount > landings.length,
        items: landings.map((landing) => ({
          id: landing.id,
          reference: formatRecordNumber(
            "landing",
            landing.recordNumber,
            landing.createdAt,
          ),
          siteName: landing.site.name,
          occurredAt: landing.occurredAt.toISOString(),
          recordedAt: landing.recordedAt.toISOString(),
          reportedLate: landing.reportedLate,
          status: landing.status,
          vesselType: landing.vesselType,
          vesselLengthM:
            landing.vesselLengthM === null
              ? null
              : Number(landing.vesselLengthM),
          registrationRef: landing.registrationRef,
          crewSize: landing.crewSize,
          gearType: landing.gearType,
          gearCount: landing.gearCount,
          fishingGround: landing.fishingGround,
          vesselOwnershipReference: landing.vesselOwnershipReference,
          durationHours:
            landing.durationHours === null
              ? null
              : Number(landing.durationHours),
          batches: landing.batches.map((batch) => ({
            id: batch.id,
            speciesName: batch.speciesName,
            netKg: Number(batch.netKg),
            measurementSource: batch.measurementSource,
            saleAmountCents:
              batch.saleAmountCents === null
                ? null
                : Number(batch.saleAmountCents),
            saleStatus: batch.saleStatus,
            saleReceivedAt: batch.saleReceivedAt?.toISOString() ?? null,
            costsComplete: batch.costsComplete,
            costs: batch.costs.map((cost) => ({
              id: cost.id,
              category: cost.category,
              amountCents: Number(cost.amountCents),
              currency: cost.currency,
              note: cost.note,
            })),
            totalCostsCents: batch.costs.reduce(
              (sum, cost) => sum + Number(cost.amountCents),
              0,
            ),
          })),
        })),
      },
      { headers: privateHeaders },
    );
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: error.message } },
        { status: error.status, headers: privateHeaders },
      );
    }
    return Response.json(
      {
        error: {
          code: "LANDINGS_UNAVAILABLE",
          message: "Your landing records could not be loaded.",
        },
      },
      { status: 500, headers: privateHeaders },
    );
  }
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
