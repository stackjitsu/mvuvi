import { prisma } from "@/db/client";
import { formatRecordNumber } from "@/lib/record-number";
import { isReferralRecipientCategory } from "@/server/application/ops/referral-status";
import {
  CELL_SIZE_DEG,
  cellBounds,
  cellKey as keyFor,
} from "@/server/application/drone/hotspots";
import {
  DroneApiError,
  ENV_REVIEWER_CAPABILITIES,
  json,
  privateHeaders,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";
import { flightReference } from "@/server/application/drone/presenters";
import {
  hotspotsFor,
  loadEvaluatedImages,
  requireFlight,
} from "@/server/application/drone/repository";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

const REVIEWER_MESSAGE =
  "Environmental reviewer access is required for this site.";

/**
 * Prepare a referral for one hotspot cell of a flight. Same record, trail
 * (prepared -> sent -> acknowledged -> actioned / returned) and package as
 * survey referrals. Preparing does not send anything.
 */
export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "REFERRAL_PREPARE_FAILED",
      message: "The referral package could not be prepared.",
    },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_REVIEWER_CAPABILITIES,
        REVIEWER_MESSAGE,
      );
      requireIdempotencyKey(request);
      const body = await readJsonBody(request);
      const record =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : {};
      if (!isReferralRecipientCategory(record.recipientCategory))
        throw new DroneApiError(
          400,
          "INVALID_RECIPIENT_CATEGORY",
          "Choose a recipient category, not an unverified contact.",
        );
      const summary =
        typeof record.summary === "string" ? record.summary.trim() : "";
      if (!summary || summary.length > 2000)
        throw new DroneApiError(
          400,
          "INVALID_REFERRAL_SUMMARY",
          "The referral summary must be between 1 and 2000 characters.",
        );
      const cellKey =
        typeof record.cellKey === "string" ? record.cellKey.trim() : "";
      if (!cellBounds(cellKey))
        throw new DroneApiError(400, "INVALID_CELL", "Choose a hotspot cell.");
      const flight = await requireFlight(siteId, flightId);
      const cell = hotspotsFor(await loadEvaluatedImages(flight.id)).cells.find(
        (item) => item.cellKey === cellKey,
      );
      if (!cell || cell.countedTiles === 0)
        throw new DroneApiError(
          409,
          "CELL_NOT_COUNTED",
          "Only a cell with checked counts can be prepared for referral.",
        );
      const existing = await prisma.environmentalReferral.findUnique({
        where: {
          flightId_hotspotCellKey: {
            flightId: flight.id,
            hotspotCellKey: cellKey,
          },
        },
      });
      if (existing) {
        if (
          existing.preparedById === actor.userId &&
          existing.summary === summary &&
          existing.recipientCategory === record.recipientCategory
        )
          return json({
            id: existing.id,
            officialNumber: formatRecordNumber(
              "referral",
              existing.recordNumber,
              existing.createdAt,
            ),
            status: existing.status,
            cellKey,
            replay: true,
          });
        throw new DroneApiError(
          409,
          "REFERRAL_ALREADY_PREPARED",
          "A referral package already exists for this cell of this flight.",
        );
      }
      const referral = await prisma.environmentalReferral.create({
        data: {
          flightId: flight.id,
          hotspotCellKey: cellKey,
          preparedById: actor.userId,
          recipientCategory: record.recipientCategory,
          summary,
        },
        select: { id: true, recordNumber: true, status: true, createdAt: true },
      });
      return json(
        {
          ...referral,
          officialNumber: formatRecordNumber(
            "referral",
            referral.recordNumber,
            referral.createdAt,
          ),
          cellKey,
          replay: false,
        },
        201,
      );
    },
  );
}

/** Download the referral package for one cell (?cell=). */
export async function GET(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "REFERRAL_EXPORT_FAILED",
      message: "The referral package could not be exported.",
    },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_REVIEWER_CAPABILITIES,
        REVIEWER_MESSAGE,
      );
      const cellKey = new URL(request.url).searchParams.get("cell") ?? "";
      const bounds = cellBounds(cellKey);
      const flight = await requireFlight(siteId, flightId);
      const referral = bounds
        ? await prisma.environmentalReferral.findUnique({
            where: {
              flightId_hotspotCellKey: {
                flightId: flight.id,
                hotspotCellKey: cellKey,
              },
            },
            include: {
              events: {
                orderBy: { createdAt: "asc" },
                select: {
                  action: true,
                  toStatus: true,
                  note: true,
                  createdAt: true,
                },
              },
            },
          })
        : null;
      if (!referral || !bounds)
        throw new DroneApiError(
          404,
          "REFERRAL_NOT_FOUND",
          "No prepared referral package exists for this cell.",
        );
      const site = await prisma.landingSite.findUnique({
        where: { id: siteId },
        select: { name: true },
      });
      const images = await loadEvaluatedImages(flight.id);
      const cell = hotspotsFor(images).cells.find(
        (item) => item.cellKey === cellKey,
      );
      const inCell = images.filter(
        (image) =>
          image.latitude !== null &&
          image.longitude !== null &&
          keyFor(image.latitude, image.longitude) === cellKey,
      );
      const officialNumber = formatRecordNumber(
        "referral",
        referral.recordNumber,
        referral.createdAt,
      );
      const payload = {
        schemaVersion: "mvuvi-referral-v1",
        referral: {
          officialNumber,
          id: referral.id,
          status: referral.status,
          recipientCategory: referral.recipientCategory,
          summary: referral.summary,
          preparedAt: referral.createdAt.toISOString(),
          // Operator-reported steps only; Mvuvi does not dispatch referrals.
          history: referral.events.map((event) => ({
            action: event.action,
            status: event.toStatus,
            note: event.note,
            recordedAt: event.createdAt.toISOString(),
          })),
        },
        wasteCount: {
          source: "drone_flight",
          description:
            "Waste counted in this area by people, from drone photos.",
          site: site?.name ?? null,
          flightNumber: flightReference(flight),
          flownAt: flight.flownAt.toISOString(),
          route: flight.route
            ? { name: flight.route.name, revision: flight.route.revision }
            : null,
          cell: { key: cellKey, sizeDeg: CELL_SIZE_DEG, bounds },
          areaIsApproximate: true,
          itemsPerSquareMetre: cell?.density ?? null,
          maxItemsInOneImage: cell?.maxItemsInOneImage ?? null,
          imageCount: cell?.imageCount ?? 0,
          checkedTiles: cell?.countedTiles ?? 0,
          unusableTiles: cell?.unusableTiles ?? 0,
          // Originals stay private to people assigned to the site.
          images: inCell.map((image) => ({
            sha256: image.sha256,
            capturedAt: image.capturedAt?.toISOString() ?? null,
            latitude: image.latitude,
            longitude: image.longitude,
            metadataSource: image.metadataSource,
          })),
        },
      };
      return new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          ...privateHeaders,
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="mvuvi-referral-${officialNumber}.json"`,
        },
      });
    },
  );
}
