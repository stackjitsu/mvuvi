export function formatReportStatus(status: string | undefined): string {
  if (!status) return "Unknown";

  return status
    .split(/[_-]/u)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatReportDate(value: string | undefined): string {
  if (!value || Number.isNaN(Date.parse(value))) return "date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
