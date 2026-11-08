import { prisma } from "@/db/client";
import {
  LANDING_STATUSES,
  parseEatDate,
} from "@/server/application/ops/landing-list-query";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Bounded site-only nonfinancial export. Dates are local calendar dates in EAT.
export async function GET(
  request: Request,
  context: { params: Promise<{ siteId: string }> },
) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true, site: { select: { name: true } } },
    });
    if (
      !assignment?.capabilities.some((c) =>
        ["landing_attendant", "landing_checker"].includes(c),
      )
    )
      return fail(
        403,
        "SITE_ACCESS_REQUIRED",
        "Assigned BMU station access is required.",
      );
    const url = new URL(request.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const start = parseEatDate(from);
    const end = parseEatDate(to);
    if (
      !start ||
      !end ||
      end.getTime() < start.getTime() ||
      end.getTime() - start.getTime() > 365 * 86400000
    )
      return fail(
        400,
        "INVALID_PERIOD",
        "Choose a valid date range of no more than 366 days.",
      );
    // Optional filters shared with the landing list.
    const status = url.searchParams.get("status");
    if (
      status !== null &&
      !(LANDING_STATUSES as readonly string[]).includes(status)
    )
      return fail(
        400,
        "INVALID_STATUS",
        `status must be one of: ${LANDING_STATUSES.join(", ")}.`,
      );
    const rawSpecies = url.searchParams.get("species");
    const species = rawSpecies === null ? null : rawSpecies.trim();
    if (species !== null && (!species || species.length > 120))
      return fail(
        400,
        "INVALID_SPECIES",
        "species must be 1 to 120 characters.",
      );
    const speciesFilter = species
      ? { contains: species, mode: "insensitive" as const }
      : undefined;
    const endExclusive = new Date(end.getTime() + 86400000);
    const landings = await prisma.landing.findMany({
      where: {
        siteId,
        occurredAt: { gte: start, lt: endExclusive },
        ...(status ? { status } : {}),
        ...(speciesFilter
          ? {
              batches: {
                some: { isCurrent: true, speciesName: speciesFilter },
              },
            }
          : {}),
      },
      orderBy: { occurredAt: "asc" },
      take: 5001,
      select: {
        id: true,
        status: true,
        batches: {
          where: {
            isCurrent: true,
            ...(speciesFilter ? { speciesName: speciesFilter } : {}),
          },
          select: {
            speciesName: true,
            grossKg: true,
            tareKg: true,
            netKg: true,
            measurementSource: true,
          },
        },
      },
    });
    if (landings.length > 5000)
      return fail(
        422,
        "PERIOD_TOO_LARGE",
        "Choose a shorter period; results were not exported.",
      );
    const groups = new Map<
      string,
      {
        status: string;
        species: string;
        source: string;
        batchCount: number;
        netKg: number;
        missingGross: number;
        missingTare: number;
      }
    >();
    const counts: Record<string, number> = {};
    for (const landing of landings) {
      counts[landing.status] = (counts[landing.status] ?? 0) + 1;
      for (const batch of landing.batches) {
        const key = JSON.stringify([
          landing.status,
          batch.speciesName,
          batch.measurementSource,
        ]);
        const group = groups.get(key) ?? {
          status: landing.status,
          species: batch.speciesName,
          source: batch.measurementSource,
          batchCount: 0,
          netKg: 0,
          missingGross: 0,
          missingTare: 0,
        };
        group.batchCount++;
        group.netKg += Number(batch.netKg);
        if (batch.grossKg === null) group.missingGross++;
        if (batch.tareKg === null) group.missingTare++;
        groups.set(key, group);
      }
    }
    const rows = [...groups.values()].sort(
      (a, b) =>
        a.status.localeCompare(b.status) ||
        a.species.localeCompare(b.species) ||
        a.source.localeCompare(b.source),
    );
    const output = {
      schemaVersion: "mvuvi-landing-summary-v1",
      disclaimer:
        "Prototype nonfinancial site summary; not an official report or external submission. No price or private finance included.",
      site: assignment.site.name,
      from,
      to,
      timezone: "Africa/Nairobi",
      filters: { status, species },
      landings: landings.length,
      landingsByStatus: counts,
      groups: rows.map((r) => ({
        ...r,
        sourceDescription: measurementSourceDescription(r.source),
        netKg: Math.round(r.netKg * 1000) / 1000,
      })),
    };
    if (url.searchParams.get("format") !== "csv")
      return Response.json(output, { headers });
    const csvRows: unknown[][] = [
      [
        "record_type",
        "site",
        "from",
        "to",
        "timezone",
        "status",
        "species",
        "measurement_source",
        "measurement_source_description",
        "landing_count",
        "batch_count",
        "net_kg",
        "missing_gross_count",
        "missing_tare_count",
        "disclaimer",
      ],
      [
        "summary",
        output.site,
        from,
        to,
        output.timezone,
        // Applied filters, blank when the export covers every status/species.
        status ?? "",
        species ?? "",
        "",
        "",
        output.landings,
        "",
        "",
        "",
        "",
        output.disclaimer,
      ],
      ...Object.entries(counts).map(([status, count]) => [
        "landing_count",
        output.site,
        from,
        to,
        output.timezone,
        status,
        "",
        "",
        "",
        count,
        "",
        "",
        "",
        "",
      ]),
      ...output.groups.map((row) => [
        "batch_group",
        output.site,
        from,
        to,
        output.timezone,
        row.status,
        row.species,
        row.source,
        row.sourceDescription,
        "",
        row.batchCount,
        row.netKg,
        row.missingGross,
        row.missingTare,
      ]),
    ];
    const csv =
      csvRows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
    return new Response(csv, {
      headers: {
        ...headers,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="mvuvi-landing-summary-${from}-${to}.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof ReporterAuthorizationError)
      return fail(error.status, "AUTHENTICATION_REQUIRED", error.message);
    return fail(
      503,
      "SUMMARY_UNAVAILABLE",
      "The landing summary could not be prepared.",
    );
  }
}
function measurementSourceDescription(source: string) {
  return source === "simulated"
    ? "Synthetic local simulator value; not a physical measurement or device reading."
    : "Value entered by station staff; Mvuvi did not receive a connected scale reading.";
}
function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}
