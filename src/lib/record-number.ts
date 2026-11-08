// Official record numbers people see and quote, e.g. LDG-2026-00015.
// The number comes from a database sequence (unique across all years); the
// year is the creation year in East Africa Time, so a number never changes.
export type RecordKind =
  "landing" | "observation" | "referral" | "trip" | "flight";

const PREFIX: Record<RecordKind, string> = {
  landing: "LDG",
  observation: "ENV",
  referral: "REF",
  trip: "TRP",
  flight: "FLT",
};

export function formatRecordNumber(
  kind: RecordKind,
  recordNumber: number,
  createdAt: Date | string,
): string {
  const year = new Intl.DateTimeFormat("en-KE", {
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(createdAt));
  return `${PREFIX[kind]}-${year}-${String(recordNumber).padStart(5, "0")}`;
}

// Older observations fell back to a random id when no field reference was
// typed. Those are internal ids, not something a person can quote.
export function isInternalId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value.trim(),
  );
}

const KIND_BY_PREFIX: Record<string, RecordKind> = {
  LDG: "landing",
  ENV: "observation",
  REF: "referral",
};

export type ParsedRecordNumber = {
  /** Kind named by the typed prefix, or null when only digits were typed. */
  kind: RecordKind | null;
  /** Year typed by the person, or null when omitted. */
  year: number | null;
  recordNumber: number;
};

const MAX_RECORD_NUMBER = 2147483647; // Postgres INT upper bound.

// Accepts what people actually type when quoting a number:
// "LDG-2026-00007", "ldg-2026-7", "LDG 7", "2026-7", "#7" or "7".
export function parseRecordNumber(input: string): ParsedRecordNumber | null {
  if (typeof input !== "string" || input.length > 40) return null;
  const match =
    /^\s*#?\s*(?:(LDG|ENV|REF)\s*[-\s]?\s*)?(?:(\d{4})\s*[-\s/]\s*)?(\d{1,10})\s*$/i.exec(
      input,
    );
  if (!match) return null;
  const recordNumber = Number(match[3]);
  if (
    !Number.isSafeInteger(recordNumber) ||
    recordNumber < 1 ||
    recordNumber > MAX_RECORD_NUMBER
  )
    return null;
  return {
    kind: match[1] ? KIND_BY_PREFIX[match[1].toUpperCase()] : null,
    year: match[2] ? Number(match[2]) : null,
    recordNumber,
  };
}

// True when a stored record is the one a parsed number refers to. The year is
// checked only when the person typed one; the sequence is already unique.
export function matchesRecordNumber(
  parsed: ParsedRecordNumber,
  kind: RecordKind,
  recordNumber: number,
  createdAt: Date | string,
): boolean {
  if (parsed.kind !== null && parsed.kind !== kind) return false;
  if (parsed.recordNumber !== recordNumber) return false;
  if (parsed.year === null) return true;
  return formatRecordNumber(kind, recordNumber, createdAt).startsWith(
    `${PREFIX[kind]}-${parsed.year}-`,
  );
}
