// Presentation helpers for the BMU trips UI. No network or storage access.

export type TripStatus =
  "dispatched" | "overdue" | "returned" | "closed_without_landing";

export type TripListFilter = "at_sea" | "overdue" | "returned" | "all";

export function tripMatchesFilter(
  status: TripStatus,
  filter: TripListFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "at_sea") return status === "dispatched";
  if (filter === "overdue") return status === "overdue";
  return status === "returned" || status === "closed_without_landing";
}

/** Age of a position in milliseconds at `now`, or null without a fix time. */
export function positionAgeMs(
  fixCapturedAt: string | null,
  now: number,
): number | null {
  if (!fixCapturedAt) return null;
  const at = Date.parse(fixCapturedAt);
  if (!Number.isFinite(at)) return null;
  return Math.max(0, now - at);
}

/** "5 minutes ago" style text in the given locale (Intl, no message keys). */
export function relativeAge(ageMs: number, locale: string): string {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const seconds = Math.round(ageMs / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps)
    if (seconds >= size)
      return format.format(-Math.floor(seconds / size), unit);
  return format.format(-seconds, "second");
}

export function formatDateTime(iso: string | null, locale: string): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(new Date(iso));
}

export function formatCoordinate(value: number): string {
  return value.toFixed(5);
}

export function formatHours(hours: number, locale: string): string {
  return hours.toLocaleString(locale, { maximumFractionDigits: 1 });
}

/** Value for <input type="datetime-local"> in the browser's time zone. */
export function toLocalInput(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

/** Parses a datetime-local value in the browser's time zone to ISO UTC. */
export function fromLocalInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

export function newIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
