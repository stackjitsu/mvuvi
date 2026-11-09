import type { BadgeVariant } from "@/components/ui/badge";
import type { MessageKey } from "@/features/locale/messages";

export function snapshotBatches(value: unknown): Array<{
  speciesName: string;
  netKg: number;
  measurementSource?: string;
}> {
  if (
    typeof value !== "object" ||
    value === null ||
    !("batches" in value) ||
    !Array.isArray(value.batches)
  )
    return [];
  return value.batches
    .filter(
      (batch): batch is { speciesName: string; netKg: number } =>
        typeof batch === "object" &&
        batch !== null &&
        "speciesName" in batch &&
        typeof batch.speciesName === "string" &&
        "netKg" in batch &&
        typeof batch.netKg === "number",
    )
    .map((batch) => ({
      ...batch,
      ...("measurementSource" in batch &&
      typeof batch.measurementSource === "string"
        ? { measurementSource: batch.measurementSource }
        : {}),
    }));
}
export function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "verified":
      return "success";
    case "pending":
    case "correction_requested":
      return "warning";
    case "returned":
      return "outline";
    case "rejected":
    case "rejected_copy":
      return "danger";
    default:
      return "secondary";
  }
}
export function eventLabel(action: string, t: (key: MessageKey) => string) {
  const labels: Record<string, MessageKey> = {
    verified: "Checked and verified",
    returned_for_correction: "Returned for correction",
    resubmitted_for_check: "Corrected and resubmitted",
    correction_requested: "Correction requested",
    correction_approved: "Correction approved and checked",
    correction_rejected: "Correction rejected; original kept",
  };
  return labels[action] ? t(labels[action]) : action;
}

// "3 hours ago" style age, so the checker can see how long a landing has waited.
export function relativeTime(iso: string, locale: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  if (!Number.isFinite(seconds)) return "";
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps)
    if (Math.abs(seconds) >= size)
      return format.format(Math.round(seconds / size), unit);
  return format.format(0, "minute");
}

export async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}
