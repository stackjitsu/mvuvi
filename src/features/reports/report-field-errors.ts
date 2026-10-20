import type { MessageKey } from "@/features/locale/messages";
import type { ReportFormField } from "./report-draft-validation";

const knownServerMessages = {
  "Provide an RFC 3339 timestamp with an offset.":
    "Provide an RFC 3339 timestamp with an offset.",
  "Provide a valid RFC 3339 timestamp with an offset.":
    "Provide a valid RFC 3339 timestamp with an offset.",
  "Provide confirmed latitude and longitude.":
    "Provide confirmed latitude and longitude.",
  "Latitude must be between -90 and 90.":
    "Latitude must be between -90 and 90.",
  "Longitude must be between -180 and 180.":
    "Longitude must be between -180 and 180.",
  "Confirm the reported coordinates.": "Confirm the reported coordinates.",
  "Description must be text.": "Description must be text.",
  "Description must be at most 1,000 characters.":
    "Description must be at most 1,000 characters.",
  "Provide one photo file.": "Provide one photo file.",
} satisfies Record<string, MessageKey>;

export function mapReportFieldErrors(
  errors: Record<string, string[]>,
): Partial<Record<ReportFormField, MessageKey>> {
  const mapped: Partial<Record<ReportFormField, MessageKey>> = {};

  for (const [field, messages] of Object.entries(errors)) {
    const normalized = field
      .toLowerCase()
      .replaceAll("_", "")
      .replaceAll("-", "");
    const target: ReportFormField | undefined = normalized.includes("photo")
      ? "photo"
      : normalized.includes("observedat")
        ? "observedAt"
        : normalized.includes("latitude")
          ? "latitude"
          : normalized.includes("longitude")
            ? "longitude"
            : normalized.includes("location")
              ? "locationConfirmation"
              : normalized.includes("description")
                ? "description"
                : undefined;

    if (target) mapped[target] = knownMessage(messages[0]);
  }

  return mapped;
}

function knownMessage(message: string | undefined): MessageKey {
  if (message !== undefined && Object.hasOwn(knownServerMessages, message)) {
    return knownServerMessages[message as keyof typeof knownServerMessages];
  }
  return "Please check this field and try again.";
}
