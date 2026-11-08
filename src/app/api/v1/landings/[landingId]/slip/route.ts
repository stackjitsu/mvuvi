import { prisma } from "@/db/client";
import { formatRecordNumber } from "@/lib/record-number";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// This is a site-scoped, nonfinancial prototype record, not an official receipt.
export async function GET(
  request: Request,
  context: { params: Promise<{ landingId: string }> },
) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { landingId } = await context.params;
    const landing = await prisma.landing.findFirst({
      where: {
        id: landingId,
        OR: [
          { participant: { userId: actor.userId } },
          {
            site: {
              assignments: {
                some: {
                  userId: actor.userId,
                  capabilities: {
                    hasSome: ["landing_attendant", "landing_checker"],
                  },
                },
              },
            },
          },
        ],
      },
      select: {
        id: true,
        recordNumber: true,
        createdAt: true,
        occurredAt: true,
        recordedAt: true,
        reportedLate: true,
        status: true,
        revision: true,
        vesselType: true,
        vesselLengthM: true,
        registrationRef: true,
        crewSize: true,
        gearType: true,
        gearCount: true,
        durationHours: true,
        site: { select: { name: true } },
        participant: { select: { displayName: true, externalReference: true } },
        recorder: { select: { name: true } },
        verifier: { select: { name: true } },
        batches: {
          where: { isCurrent: true },
          select: {
            speciesName: true,
            grossKg: true,
            tareKg: true,
            netKg: true,
            measurementSource: true,
            eventId: true,
            eventPayloadHash: true,
            recordedBy: { select: { name: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        reviewEvents: {
          select: {
            action: true,
            reason: true,
            createdAt: true,
            revision: true,
            actor: { select: { name: true } },
            beforeSnapshot: true,
            afterSnapshot: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!landing)
      return fail(404, "LANDING_NOT_FOUND", "This landing is unavailable.");
    const body = {
      schemaVersion: "mvuvi-weighing-record-v1",
      disclaimer:
        "Prototype nonfinancial weighing record; not an official receipt, payment or proof of legal status.",
      record: {
        recordNumber: formatRecordNumber(
          "landing",
          landing.recordNumber,
          landing.createdAt,
        ),
        id: landing.id,
        site: landing.site.name,
        participant: landing.participant,
        occurredAt: landing.occurredAt,
        recordedAt: landing.recordedAt,
        reportedLate: landing.reportedLate,
        status: landing.status,
        revision: landing.revision,
        trip: {
          vesselType: landing.vesselType,
          vesselLengthM: landing.vesselLengthM,
          registrationRef: landing.registrationRef,
          crewSize: landing.crewSize,
          gearType: landing.gearType,
          gearCount: landing.gearCount,
          durationHours: landing.durationHours,
        },
        recorder: landing.recorder.name,
        checker: landing.verifier?.name ?? null,
        batches: landing.batches.map((batch) => ({
          speciesName: batch.speciesName,
          grossKg: batch.grossKg,
          tareKg: batch.tareKg,
          netKg: batch.netKg,
          measurementSource: batch.measurementSource,
          speciesProvenance: {
            source: "station_staff_entered",
            note: "Model suggestions and human selections are separate context and do not replace the species recorded on this landing.",
          },
          measurementProvenance: {
            source: batch.measurementSource,
            description:
              batch.measurementSource === "simulated"
                ? "Synthetic local simulator value; not a physical measurement or device reading."
                : "Value entered by station staff; Mvuvi did not receive a connected scale reading.",
            eventId:
              batch.measurementSource === "simulated" ? batch.eventId : null,
            payloadSha256:
              batch.measurementSource === "simulated"
                ? batch.eventPayloadHash
                : null,
          },
          recordedBy: batch.recordedBy.name,
        })),
        history: landing.reviewEvents.map((event) => ({
          action: event.action,
          reason: event.reason,
          createdAt: event.createdAt,
          revision: event.revision,
          actor: event.actor.name,
          before: batchSnapshot(event.beforeSnapshot),
          after: batchSnapshot(event.afterSnapshot),
        })),
      },
    };
    return Response.json(body, {
      headers: {
        ...headers,
        "Content-Disposition": `attachment; filename="mvuvi-weighing-${body.record.recordNumber}.json"`,
      },
    });
  } catch (error) {
    if (error instanceof ReporterAuthorizationError)
      return fail(error.status, "AUTHENTICATION_REQUIRED", error.message);
    return fail(
      503,
      "SLIP_UNAVAILABLE",
      "This weighing record could not be retrieved.",
    );
  }
}

function batchSnapshot(snapshot: unknown) {
  if (
    !snapshot ||
    typeof snapshot !== "object" ||
    !("batches" in snapshot) ||
    !Array.isArray(snapshot.batches)
  )
    return null;
  return snapshot.batches
    .map((item: unknown) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const batch = item as Record<string, unknown>;
      return {
        speciesName: batch.speciesName ?? null,
        grossKg: batch.grossKg ?? null,
        tareKg: batch.tareKg ?? null,
        netKg: batch.netKg ?? null,
        measurementSource: batch.measurementSource ?? null,
      };
    })
    .filter(Boolean);
}
function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}
