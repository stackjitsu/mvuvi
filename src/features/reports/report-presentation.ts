import {
  translate,
  type Locale,
  type MessageKey,
} from "@/features/locale/messages";

const statusMessages: Readonly<Record<string, MessageKey>> = {
  submitted: "Submitted",
  queued: "Queued",
  processing: "Processing",
  result_ready: "Result ready",
  needs_review: "Needs review",
  failed: "Failed",
};

export function formatReportStatus(
  status: string | undefined,
  locale: Locale = "en",
): string {
  if (!status) return translate(locale, "Unknown");
  const message = statusMessages[status];
  return message ? translate(locale, message) : status;
}

export function formatReportDate(
  value: string | undefined,
  locale: Locale = "en",
): string {
  if (!value || Number.isNaN(Date.parse(value))) {
    return translate(locale, "date unavailable");
  }

  return new Intl.DateTimeFormat(locale === "sw" ? "sw-KE" : "en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
