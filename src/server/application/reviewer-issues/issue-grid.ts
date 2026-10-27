import { validationError } from "../reports/errors";

export const ISSUE_GRID_SIZE_METERS = 1_000;
export const MIN_DISTINCT_REPORTERS = 5;
export const ISSUE_GRID_TIME_ZONE = "Africa/Nairobi";
const MAX_MONTHS_PER_QUERY = 12;
const WEB_MERCATOR_RADIUS_METERS = 6_378_137;

export type IssueLayer =
  | "waste_verified"
  | "waste_pending"
  | "waste_rejected"
  | "observation_pollution"
  | "observation_hazard"
  | "observation_species_sighting"
  | "observation_other";

export type IssueGridMonthRange = {
  fromMonth: string;
  toMonth: string;
  from: Date;
  until: Date;
};

export type IssueGridCell = {
  cellId: string;
  month: string;
  layer: IssueLayer;
  reportCount: number;
  distinctReporterCount: number;
  bounds: {
    west: number;
    south: number;
    east: number;
    north: number;
  };
};

type IssueGridDatabaseRow = {
  month: string;
  layer: string;
  cellX: number;
  cellY: number;
  reportCount: bigint | number;
  distinctReporterCount: bigint | number;
};

export type IssueGridRepository = {
  aggregate(range: IssueGridMonthRange): Promise<IssueGridCell[]>;
};

export type PrismaIssueGridClient = {
  $queryRaw<T = unknown>(
    query: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T>;
};

export function parseIssueGridMonthRange(
  fromMonthValue: string | null,
  toMonthValue: string | null,
): IssueGridMonthRange {
  if (!fromMonthValue || !toMonthValue) {
    throw validationError({
      fromMonth: ["Choose a start month."],
      toMonth: ["Choose an end month."],
    });
  }
  const from = parseMonth(fromMonthValue, "fromMonth");
  const to = parseMonth(toMonthValue, "toMonth");
  const fromIndex = from.year * 12 + from.month - 1;
  const toIndex = to.year * 12 + to.month - 1;
  if (toIndex < fromIndex) {
    throw validationError({
      toMonth: ["End month must not precede start month."],
    });
  }
  if (toIndex - fromIndex + 1 > MAX_MONTHS_PER_QUERY) {
    throw validationError({
      toMonth: [`Choose a range of at most ${MAX_MONTHS_PER_QUERY} months.`],
    });
  }
  return {
    fromMonth: fromMonthValue,
    toMonth: toMonthValue,
    from: nairobiMonthStart(from.year, from.month),
    until:
      to.month === 12
        ? nairobiMonthStart(to.year + 1, 1)
        : nairobiMonthStart(to.year, to.month + 1),
  };
}

function parseMonth(value: string, field: "fromMonth" | "toMonth") {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!match) {
    throw validationError({ [field]: ["Use a month in YYYY-MM format."] });
  }
  return { year: Number(match[1]), month: Number(match[2]) };
}

function nairobiMonthStart(year: number, month: number): Date {
  // Kenya is UTC+03:00 without seasonal clock changes.
  return new Date(Date.UTC(year, month - 1, 1, -3));
}

export class PrismaIssueGridRepository implements IssueGridRepository {
  constructor(
    private readonly clientProvider: () => Promise<PrismaIssueGridClient> = loadPrismaIssueGridClient,
  ) {}

  async aggregate(range: IssueGridMonthRange): Promise<IssueGridCell[]> {
    const prisma = await this.clientProvider();
    const rows = await prisma.$queryRaw<IssueGridDatabaseRow[]>`
      WITH latest_reviews AS (
        SELECT DISTINCT ON ("reportId") "reportId", decision
        FROM report_review
        ORDER BY "reportId", "createdAt" DESC, id DESC
      ), issue_records AS (
        SELECT
          r."reporterId",
          r."observedAt" AS observed_at,
          r.latitude,
          r.longitude,
          CASE
            WHEN lr.decision = 'verified'::"ReviewDecision" THEN 'waste_verified'
            WHEN lr.decision = 'rejected'::"ReviewDecision" THEN 'waste_rejected'
            ELSE 'waste_pending'
          END AS layer
        FROM report r
        LEFT JOIN latest_reviews lr ON lr."reportId" = r.id
        WHERE r."observedAt" >= ${range.from}
          AND r."observedAt" < ${range.until}

        UNION ALL

        SELECT
          o."reporterId",
          o."observedAt" AS observed_at,
          o.latitude,
          o.longitude,
          ('observation_' || o.kind) AS layer
        FROM field_observation o
        WHERE o."observedAt" >= ${range.from}
          AND o."observedAt" < ${range.until}
      ), projected AS (
        SELECT
          "reporterId",
          layer,
          to_char(
            date_trunc('month', observed_at AT TIME ZONE 'Africa/Nairobi'),
            'YYYY-MM'
          ) AS month,
          floor((6378137 * radians(longitude)) / 1000)::integer AS cell_x,
          floor((6378137 * ln(tan(
            pi() / 4 + radians(least(85.05112878, greatest(-85.05112878, latitude))) / 2
          )) / 1000)::integer AS cell_y
        FROM issue_records
      ), grouped AS (
        SELECT
          month,
          layer,
          cell_x,
          cell_y,
          count(*)::bigint AS report_count,
          count(DISTINCT "reporterId")::bigint AS distinct_reporter_count
        FROM projected
        GROUP BY month, layer, cell_x, cell_y
        HAVING count(DISTINCT "reporterId") >= ${MIN_DISTINCT_REPORTERS}
      )
      SELECT
        month,
        layer,
        cell_x AS "cellX",
        cell_y AS "cellY",
        report_count AS "reportCount",
        distinct_reporter_count AS "distinctReporterCount"
      FROM grouped
      ORDER BY month, layer, cell_y, cell_x
    `;

    return rows.map((row) => {
      if (!isIssueLayer(row.layer)) {
        throw new Error("Issue grid returned an unsupported layer.");
      }
      const west = mercatorXToLongitude(row.cellX * ISSUE_GRID_SIZE_METERS);
      const east = mercatorXToLongitude(
        (row.cellX + 1) * ISSUE_GRID_SIZE_METERS,
      );
      const south = mercatorYToLatitude(row.cellY * ISSUE_GRID_SIZE_METERS);
      const north = mercatorYToLatitude(
        (row.cellY + 1) * ISSUE_GRID_SIZE_METERS,
      );
      return {
        cellId: `${row.cellX}:${row.cellY}`,
        month: row.month,
        layer: row.layer,
        reportCount: Number(row.reportCount),
        distinctReporterCount: Number(row.distinctReporterCount),
        bounds: { west, south, east, north },
      };
    });
  }
}

async function loadPrismaIssueGridClient(): Promise<PrismaIssueGridClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaIssueGridClient;
}

function isIssueLayer(value: string): value is IssueLayer {
  return (
    value === "waste_verified" ||
    value === "waste_pending" ||
    value === "waste_rejected" ||
    value === "observation_pollution" ||
    value === "observation_hazard" ||
    value === "observation_species_sighting" ||
    value === "observation_other"
  );
}

function mercatorXToLongitude(x: number): number {
  return (x / WEB_MERCATOR_RADIUS_METERS) * (180 / Math.PI);
}

function mercatorYToLatitude(y: number): number {
  return (
    (2 * Math.atan(Math.exp(y / WEB_MERCATOR_RADIUS_METERS)) - Math.PI / 2) *
    (180 / Math.PI)
  );
}

export function createIssueGridService(repository: IssueGridRepository) {
  return {
    async list(fromMonth: string | null, toMonth: string | null) {
      const range = parseIssueGridMonthRange(fromMonth, toMonth);
      const cells = await repository.aggregate(range);
      return {
        fromMonth: range.fromMonth,
        toMonth: range.toMonth,
        timeZone: ISSUE_GRID_TIME_ZONE,
        gridSizeMeters: ISSUE_GRID_SIZE_METERS,
        minimumDistinctReporters: MIN_DISTINCT_REPORTERS,
        cells,
      };
    },
  };
}
