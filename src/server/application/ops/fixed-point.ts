export type VisitInput = {
  visitedAt: Date;
  areaSqm: number;
  itemCount: number;
  method: string;
  note: string | null;
};

export type VisitValidation =
  | { ok: true; value: VisitInput }
  | { ok: false; code: string; message: string };

// Validates one repeat-visit count. Counts are only comparable when the area
// and method are stated, so both are required.
export function validateVisit(input: unknown, now: Date): VisitValidation {
  if (!isRecord(input)) return invalid("INVALID_VISIT", "Send a visit record.");
  const visitedAt =
    typeof input.visitedAt === "string" ? new Date(input.visitedAt) : null;
  if (!visitedAt || Number.isNaN(visitedAt.getTime()))
    return invalid("INVALID_VISIT_DATE", "Give the visit date and time.");
  if (visitedAt.getTime() > now.getTime())
    return invalid(
      "VISIT_IN_FUTURE",
      "A visit cannot be recorded in the future.",
    );

  // Number(null) and Number("") are 0, so blank values must be rejected first.
  const areaSqm = isBlank(input.areaSqm) ? NaN : Number(input.areaSqm);
  if (!Number.isFinite(areaSqm) || areaSqm <= 0 || areaSqm > 10000)
    return invalid(
      "INVALID_AREA",
      "Give the surveyed area in square metres (more than 0, up to 10,000).",
    );

  const itemCount = isBlank(input.itemCount) ? NaN : Number(input.itemCount);
  if (!Number.isInteger(itemCount) || itemCount < 0 || itemCount > 100000)
    return invalid(
      "INVALID_COUNT",
      "The item count must be a whole number from 0 to 100,000.",
    );

  const method = typeof input.method === "string" ? input.method.trim() : "";
  if (method.length < 2 || method.length > 200)
    return invalid(
      "METHOD_REQUIRED",
      "State the counting method (2 to 200 characters).",
    );

  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length > 1000)
    return invalid(
      "INVALID_NOTE",
      "The note must be no longer than 1000 characters.",
    );

  return {
    ok: true,
    value: {
      visitedAt,
      areaSqm,
      itemCount,
      method,
      note: note || null,
    },
  };
}

export function validatePointLabel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const label = value.trim();
  return label.length >= 2 && label.length <= 80 ? label : null;
}

function invalid(code: string, message: string): VisitValidation {
  return { ok: false, code, message };
}

function isBlank(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
