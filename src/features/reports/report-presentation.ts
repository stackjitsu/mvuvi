import {
  translate,
  translateKnownOrFallback,
  type Locale,
  type MessageKey,
} from "@/features/locale/messages";
import { ReportApiError } from "./report-api";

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

export function formatCoordinate(
  value: number | undefined,
  locale: Locale = "en",
): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(6)
    : translate(locale, "Unavailable");
}

const outcomeMessages: Readonly<Record<string, MessageKey>> = {
  completed: "Classification complete",
  no_match: "No waste detected",
  needs_review: "Needs review",
};

export function formatSuggestionOutcome(
  outcome: string | undefined,
  locale: Locale = "en",
): string {
  if (!outcome) return translate(locale, "Unknown");
  const message = outcomeMessages[outcome];
  return message ? translate(locale, message) : outcome;
}

const predictionLabelMessages: Readonly<Record<string, MessageKey>> = {
  waste: "Waste",
};

export function formatPredictionLabel(
  label: string | undefined,
  locale: Locale = "en",
): string {
  if (!label) return translate(locale, "Unknown");
  const message = predictionLabelMessages[label];
  return message
    ? translate(locale, message)
    : // Unknown labels stay as the model produced them, without being rewritten.
      formatReportStatus(label, locale);
}

export function formatPredictionScore(
  score: number | undefined,
  locale: Locale = "en",
): string {
  return typeof score === "number" && Number.isFinite(score)
    ? translate(locale, "{percent}% confidence", {
        percent: Math.round(score * 100),
      })
    : translate(locale, "confidence unavailable");
}

export function formatDetectionCount(
  count: number | undefined,
  locale: Locale = "en",
): string | null {
  return typeof count === "number" && Number.isFinite(count)
    ? translate(locale, "{count} region(s)", { count })
    : null;
}

const classificationStatusSummaries: Readonly<Record<string, MessageKey>> = {
  queued: "Classification is queued. Your report has already been submitted.",
  processing:
    "Classification is processing. Your report has already been submitted.",
  result_ready:
    "An AI suggestion is available below. It is not a verified finding.",
  needs_review: "The AI result needs review; the report remains submitted.",
  failed: "AI classification failed. The accepted report remains available.",
};

export function classificationStatusSummary(
  status: string | undefined,
  locale: Locale = "en",
): string {
  const message = status ? classificationStatusSummaries[status] : undefined;
  if (message) return translate(locale, message);
  return translate(locale, "Classification status: {status}.", {
    status: formatReportStatus(status, locale),
  });
}

/** Returns a bounded, control-character-free failure code, or null. */
export function displayFailureCode(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 128 ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return null;
  }
  return value;
}

const classificationFailureMessages: Readonly<Record<string, MessageKey>> = {
  SERVICE_UNAVAILABLE: "The classification service is temporarily unavailable.",
  SERVICE_OVERLOADED: "The classification service is overloaded right now.",
  INTERNAL_ERROR: "Classification hit an unexpected internal error.",
  INVALID_IMAGE: "The uploaded photo could not be processed.",
  REQUEST_TIMEOUT: "The classification request timed out.",
  MODEL_LOAD_FAILED: "The classification model could not be loaded.",
  PHOTO_UNAVAILABLE: "The report photo was unavailable for processing.",
};

/**
 * A localized failure summary for a safe classification failure code. Unknown
 * or missing codes fall back to the generic localized explanation instead of
 * surfacing raw server text.
 */
export function classificationFailureSummary(
  code: string | null,
  locale: Locale = "en",
): string {
  const message = code ? classificationFailureMessages[code] : undefined;
  if (message) return translate(locale, message);
  return translate(
    locale,
    "AI classification failed. The accepted report remains available.",
  );
}

export function formatRetryability(
  retryable: boolean | undefined,
  locale: Locale = "en",
): string {
  return translate(locale, retryable === true ? "Retryable" : "Not retryable");
}

export function classificationRetryButtonLabel(
  retrying: boolean,
  locale: Locale = "en",
): string {
  return translate(
    locale,
    retrying ? "Retrying classification…" : "Retry AI classification",
  );
}

/**
 * Known duplicate server message texts that are safe to translate verbatim.
 * The key is the raw server copy; the value is an existing message key.
 */
const knownServerMessages: Readonly<Record<string, MessageKey>> = {
  "Only a failed classification can be retried.":
    "Only a failed classification can be retried.",
  "Report not found.": "Report not found",
};

/**
 * Maps a report API error to localized copy through translateKnownOrFallback:
 * known server or client messages translate, unknown text falls back to the
 * safe localized fallback instead of leaking raw error content.
 */
export function translateReportApiError(
  locale: Locale,
  error: unknown,
  fallback: MessageKey = "We could not update classification status. Please try again.",
): string {
  if (
    error instanceof ReportApiError &&
    Object.hasOwn(knownServerMessages, error.message)
  ) {
    return translate(
      locale,
      knownServerMessages[error.message as keyof typeof knownServerMessages],
    );
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return translateKnownOrFallback(locale, error.message, fallback);
  }
  return translate(locale, fallback);
}
