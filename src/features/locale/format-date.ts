import { translate, type Locale } from "@/features/locale/messages";

export function formatDateTime(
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
