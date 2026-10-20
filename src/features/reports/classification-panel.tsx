"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  getReport,
  ReportApiError,
  retryReportClassification,
  type ReportRecord,
} from "./report-api";
import { formatReportDate, formatReportStatus } from "./report-presentation";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

/** Mirrors the adopted classification shape of the beta ML bridge. */
type ReportClassification = {
  status?: string;
  attempts?: number;
  suggestion?: {
    outcome?: string;
    labels?: Array<{
      label?: string;
      score?: number;
      scoreSemantics?: string;
      detectionCount?: number;
    }>;
    model?: {
      id?: string;
      name?: string;
      version?: string;
    };
    contractVersion?: string;
    processedAt?: string;
    durationMs?: number;
  } | null;
  lastError?: {
    code?: string;
    message?: string;
    retryable?: boolean;
  } | null;
  retryAvailable?: boolean;
};

const REFRESH_INTERVAL_MS = 10_000;
const MAX_AUTOMATIC_REFRESHES = 12;

export function ClassificationPanel({
  reportId,
  classification,
  onReport,
}: {
  reportId: string;
  classification: ReportClassification | undefined;
  onReport: Dispatch<SetStateAction<ReportRecord | null>>;
}) {
  const { t, locale } = useReporterLocale();
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const refreshInFlight = useRef(false);
  const retryInFlight = useRef(false);
  const automaticRefreshCount = useRef(0);
  const status = classification?.status;
  const isProcessing = status === "queued" || status === "processing";

  const refresh = useCallback(async () => {
    if (refreshInFlight.current) return null;

    refreshInFlight.current = true;
    setRefreshing(true);
    setError(null);
    try {
      const latest = await getReport(reportId);
      onReport(latest);
      return latest;
    } catch (requestError) {
      setError(toError(requestError));
      return null;
    } finally {
      refreshInFlight.current = false;
      setRefreshing(false);
    }
  }, [onReport, reportId]);

  useEffect(() => {
    if (!isPendingStatus(status)) {
      automaticRefreshCount.current = 0;
      return;
    }

    let active = true;
    let timeout: number | undefined;

    function scheduleRefresh() {
      if (!active || automaticRefreshCount.current >= MAX_AUTOMATIC_REFRESHES) {
        return;
      }

      timeout = window.setTimeout(async () => {
        automaticRefreshCount.current += 1;
        await refresh();
        scheduleRefresh();
      }, REFRESH_INTERVAL_MS);
    }

    scheduleRefresh();
    return () => {
      active = false;
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, [refresh, status]);

  async function retry() {
    if (retryInFlight.current || classification?.retryAvailable !== true)
      return;

    retryInFlight.current = true;
    setRetrying(true);
    setError(null);
    try {
      const latest = await retryReportClassification(reportId);
      onReport(latest);
    } catch (requestError) {
      setError(toError(requestError));
    } finally {
      retryInFlight.current = false;
      setRetrying(false);
    }
  }

  const suggestion = asRecord(classification?.suggestion);
  const predictions = displayPredictions(suggestion?.labels);
  const model = asRecord(suggestion?.model);
  const modelName = nonEmptyString(model?.name);
  const modelVersion = nonEmptyString(model?.version);
  const contractVersion = nonEmptyString(suggestion?.contractVersion);
  const processedAt = nonEmptyString(suggestion?.processedAt);
  const failureCode = displayFailureCode(classification?.lastError?.code);
  const isMockFixture =
    contractVersion === "mock-only-v1" ||
    modelName === "mvuvi-mock-only-classifier" ||
    modelName === "Deterministic mock ML model" ||
    modelVersion === "mock-fixture-1" ||
    failureCode?.startsWith("mock_fixture_") === true;

  return (
    <section
      aria-labelledby="classification-suggestion-heading"
      className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-sky-900">
            {t("AI suggestion — not a human verification decision")}
          </p>
          <h2
            className="mt-1 text-xl font-bold text-slate-950"
            id="classification-suggestion-heading"
          >
            {t("Classification details")}
          </h2>
        </div>
        {isMockFixture ? (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-950">
            {t("Mock fixture only")}
          </span>
        ) : null}
      </div>

      <p className="mt-3 leading-6 text-slate-700" aria-live="polite">
        {classificationStatusMessage(status, locale, t)}
      </p>

      {status === "needs_review" ? (
        <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold leading-6 text-amber-950">
          {t(
            "This result needs review. This does not mean a person has reviewed this report.",
          )}
        </p>
      ) : null}

      {status === "failed" ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-950">
          {failureCode ? (
            <p>
              {t("Failure code")}:{" "}
              <code className="font-semibold">{failureCode}</code>
            </p>
          ) : (
            <p>{t("No safe failure code was provided.")}</p>
          )}
          <p>
            {t("Your submitted report and photo are unchanged.")}{" "}
            {failureCode
              ? t("If this persists, contact support and share this code.")
              : t(
                  "Check back later or contact support if classification remains unavailable.",
                )}
          </p>
        </div>
      ) : null}

      {suggestion ? (
        <div className="mt-4 border-t border-slate-200 pt-4">
          {predictions.length > 0 ? (
            <ul
              className="space-y-3"
              aria-label={t("AI suggestion predictions")}
            >
              {predictions.map((prediction, index) => (
                <li
                  className="rounded-xl bg-sky-50 p-4"
                  key={`${prediction.label}-${index}`}
                >
                  <p className="font-semibold text-slate-950">
                    {prediction.label}
                  </p>
                  {prediction.score !== undefined &&
                  prediction.scoreSemantics ? (
                    <p className="mt-1 text-sm leading-6 text-slate-700">
                      {t("Score")}: {String(prediction.score)} —{" "}
                      {prediction.scoreSemantics}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              {t("No prediction details are available for this suggestion.")}
            </p>
          )}

          {modelName ||
          modelVersion ||
          (processedAt && isValidDate(processedAt)) ? (
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              {modelName || modelVersion ? (
                <MetadataField
                  label={t("Model")}
                  value={[modelName, modelVersion]
                    .filter((value): value is string => value !== null)
                    .join(" · ")}
                />
              ) : null}
              {processedAt && isValidDate(processedAt) ? (
                <MetadataField
                  label={t("Suggestion returned")}
                  value={formatReportDate(processedAt, locale)}
                />
              ) : null}
            </dl>
          ) : null}

          {contractVersion ? (
            <details className="mt-3 text-sm text-slate-600">
              <summary className="w-fit cursor-pointer font-medium underline">
                {t("Technical suggestion details")}
              </summary>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                {contractVersion ? (
                  <MetadataField
                    label={t("Contract version")}
                    value={contractVersion}
                  />
                ) : null}
              </dl>
            </details>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-900"
          role="alert"
        >
          {error instanceof ReportApiError && error.status === 401
            ? t(
                "Your session has ended. Sign in again to update classification status.",
              )
            : t("We could not update classification status. Please try again.")}
        </p>
      ) : null}

      {isProcessing ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            disabled={refreshing}
            onClick={() => void refresh()}
            type="button"
          >
            {refreshing ? t("Checking") : t("Check status now")}
          </button>
          <p className="text-sm text-slate-600">
            {t("Automatically checks every 10 seconds for up to 2 minutes.")}
          </p>
        </div>
      ) : null}

      {status === "failed" && classification?.retryAvailable === true ? (
        <div className="mt-4">
          <button
            className="rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white hover:bg-teal-900 focus:outline-2 focus:outline-offset-2 focus:outline-teal-800 disabled:cursor-wait disabled:opacity-60"
            disabled={retrying}
            onClick={() => void retry()}
            type="button"
          >
            {retrying
              ? t("Retrying classification…")
              : t("Retry AI classification")}
          </button>
          <p className="mt-2 text-sm text-slate-600">
            {t(
              "This retries classification for this existing report; it does not submit another report.",
            )}
          </p>
        </div>
      ) : null}
    </section>
  );
}

function MetadataField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-all text-slate-900">{value}</dd>
    </div>
  );
}

function classificationStatusMessage(
  status: string | undefined,
  locale: "en" | "sw",
  t: (message: MessageKey, values?: Record<string, string | number>) => string,
): string {
  switch (status) {
    case "queued":
      return t(
        "Classification is queued. Your report has already been submitted.",
      );
    case "processing":
      return t(
        "Classification is processing. Your report has already been submitted.",
      );
    case "result_ready":
      return t(
        "An AI suggestion is available below. It is not a verified finding.",
      );
    case "needs_review":
      return t("The AI result needs review; the report remains submitted.");
    case "failed":
      return t(
        "AI classification failed. The accepted report remains available.",
      );
    default:
      return t("Classification status: {status}.", {
        status: formatReportStatus(status, locale),
      });
  }
}

function displayPredictions(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value.flatMap((entry) => {
    const prediction = asRecord(entry);
    const label = nonEmptyString(prediction?.label);
    if (!label) return [];

    const score = prediction?.score;
    const scoreSemantics = nonEmptyString(prediction?.scoreSemantics);
    return [
      {
        label,
        ...(typeof score === "number" &&
        Number.isFinite(score) &&
        scoreSemantics
          ? { score, scoreSemantics }
          : {}),
      },
    ];
  });
}

function displayFailureCode(value: unknown): string | null {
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

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function isValidDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

function isPendingStatus(status: string | undefined): boolean {
  return status === "queued" || status === "processing";
}

function toError(error: unknown): Error {
  return error instanceof Error
    ? error
    : new Error("We could not update classification status. Please try again.");
}
