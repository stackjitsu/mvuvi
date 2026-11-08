// Official record numbers people see and quote, e.g. LDG-2026-00015.
// The number comes from a database sequence (unique across all years); the
// year is the creation year in East Africa Time, so a number never changes.
export type RecordKind = "landing" | "observation" | "referral" | "trip";

const PREFIX: Record<RecordKind, string> = {
  landing: "LDG",
  observation: "ENV",
  referral: "REF",
  trip: "TRP",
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
