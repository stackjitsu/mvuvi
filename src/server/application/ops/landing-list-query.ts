// Query parameters for the BMU landing list: lookup by official number,
// date/status/species filters and a stable (occurredAt desc, id desc) cursor.
// Pure validation so it can be unit tested without a database.
import type { Prisma } from "@/generated/prisma/client";
import {
  parseRecordNumber,
  type ParsedRecordNumber,
} from "@/lib/record-number";

export const LANDING_STATUSES = [
  "pending",
  "returned",
  "verified",
  "correction_requested",
] as const;
export type LandingStatus = (typeof LANDING_STATUSES)[number];

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
/** Callers that send no query parameters keep the original 100-row list. */
export const LEGACY_PAGE_SIZE = 100;

const ALLOWED = [
  "from",
  "to",
  "status",
  "species",
  "cursor",
  "limit",
  "number",
];

export type LandingCursor = { occurredAt: string; id: string };

export type LandingListQuery = {
  limit: number;
  cursor: LandingCursor | null;
  /** Inclusive start, EAT midnight. */
  from: Date | null;
  /** Exclusive end: EAT midnight after the `to` date. */
  toExclusive: Date | null;
  status: LandingStatus | null;
  species: string | null;
  number: ParsedRecordNumber | null;
};

export type QueryError = { code: string; message: string };
export type ParseResult<T> =
  { ok: true; query: T } | { ok: false; error: QueryError };

const fail = (code: string, message: string) =>
  ({ ok: false, error: { code, message } }) as const;

export function parseLandingListQuery(
  params: URLSearchParams,
): ParseResult<LandingListQuery> {
  const keys = [...new Set(params.keys())];
  for (const key of keys) {
    if (!ALLOWED.includes(key))
      return fail("INVALID_QUERY", `Unknown query parameter: ${key}.`);
    if (params.getAll(key).length !== 1)
      return fail("INVALID_QUERY", `Send ${key} only once.`);
  }
  const query: LandingListQuery = {
    limit: keys.length === 0 ? LEGACY_PAGE_SIZE : DEFAULT_PAGE_SIZE,
    cursor: null,
    from: null,
    toExclusive: null,
    status: null,
    species: null,
    number: null,
  };

  const limit = params.get("limit");
  if (limit !== null) {
    if (!/^[1-9]\d{0,2}$/.test(limit) || Number(limit) > MAX_PAGE_SIZE)
      return fail(
        "INVALID_LIMIT",
        `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}.`,
      );
    query.limit = Number(limit);
  }

  const from = params.get("from");
  const to = params.get("to");
  if (from !== null) {
    query.from = parseEatDate(from);
    if (!query.from)
      return fail("INVALID_DATE", "from must be a calendar date (YYYY-MM-DD).");
  }
  if (to !== null) {
    const end = parseEatDate(to);
    if (!end)
      return fail("INVALID_DATE", "to must be a calendar date (YYYY-MM-DD).");
    query.toExclusive = new Date(end.getTime() + 86400000);
  }
  if (query.from && query.toExclusive && query.toExclusive <= query.from)
    return fail("INVALID_DATE", "to must be on or after from.");

  const status = params.get("status");
  if (status !== null) {
    if (!(LANDING_STATUSES as readonly string[]).includes(status))
      return fail(
        "INVALID_STATUS",
        `status must be one of: ${LANDING_STATUSES.join(", ")}.`,
      );
    query.status = status as LandingStatus;
  }

  const species = params.get("species");
  if (species !== null) {
    const trimmed = species.trim();
    if (!trimmed || trimmed.length > 120)
      return fail("INVALID_SPECIES", "species must be 1 to 120 characters.");
    query.species = trimmed;
  }

  const cursor = params.get("cursor");
  if (cursor !== null) {
    query.cursor = decodeLandingCursor(cursor);
    if (!query.cursor)
      return fail("INVALID_CURSOR", "The page cursor is not valid.");
  }

  const number = params.get("number");
  if (number !== null) {
    query.number = parseRecordNumber(number);
    if (
      !query.number ||
      (query.number.kind !== null && query.number.kind !== "landing")
    )
      return fail(
        "INVALID_RECORD_NUMBER",
        "Enter a landing number such as LDG-2026-00007, or just 7.",
      );
  }
  return { ok: true, query };
}

// Calendar date in East Africa Time (UTC+3, no daylight saving).
export function parseEatDate(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00+03:00`);
  if (
    !Number.isFinite(date.getTime()) ||
    new Date(date.getTime() + 3 * 3600000).toISOString().slice(0, 10) !== value
  )
    return null;
  return date;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function encodeLandingCursor(row: {
  occurredAt: Date;
  id: string;
}): string {
  return Buffer.from(
    JSON.stringify({ v: 1, o: row.occurredAt.toISOString(), id: row.id }),
  ).toString("base64url");
}

export function decodeLandingCursor(value: string): LandingCursor | null {
  if (value.length > 512 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const row: unknown = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    );
    if (
      typeof row !== "object" ||
      row === null ||
      Array.isArray(row) ||
      Object.keys(row).length !== 3
    )
      return null;
    const { v, o, id } = row as Record<string, unknown>;
    if (
      v !== 1 ||
      typeof o !== "string" ||
      !ISO.test(o) ||
      !Number.isFinite(Date.parse(o)) ||
      new Date(o).toISOString() !== o ||
      typeof id !== "string" ||
      !UUID.test(id)
    )
      return null;
    return { occurredAt: o, id };
  } catch {
    return null;
  }
}

// Prisma `where` for one site. Site scoping is always applied first so a
// number or cursor can never reach another site's records.
export function landingListWhere(
  siteId: string,
  query: LandingListQuery,
): Prisma.LandingWhereInput {
  const and: Prisma.LandingWhereInput[] = [{ siteId }];
  if (query.number) {
    and.push({ recordNumber: query.number.recordNumber });
    return { AND: and };
  }
  if (query.from || query.toExclusive)
    and.push({
      occurredAt: {
        ...(query.from ? { gte: query.from } : {}),
        ...(query.toExclusive ? { lt: query.toExclusive } : {}),
      },
    });
  if (query.status) and.push({ status: query.status });
  if (query.species)
    and.push({
      batches: {
        some: {
          isCurrent: true,
          speciesName: { contains: query.species, mode: "insensitive" },
        },
      },
    });
  if (query.cursor) {
    const occurredAt = new Date(query.cursor.occurredAt);
    and.push({
      OR: [
        { occurredAt: { lt: occurredAt } },
        { occurredAt, id: { lt: query.cursor.id } },
      ],
    });
  }
  return { AND: and };
}
