"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  getReport,
  ReportApiError,
  retryReportClassification,
  type ReportRecord,
} from "./report-api";
import {
  classificationFailureSummary,
  classificationRetryButtonLabel,
  classificationStatusSummary,
  displayFailureCode,
  formatDetectionCount,
  formatPredictionLabel,
  formatPredictionScore,
  formatReportDate,
  formatRetryability,
  formatSuggestionOutcome,
  translateReportApiError,
} from "./report-presentation";
import { useReporterLocale } from "@/features/locale/locale-provider";

const REFRESH_INTERVAL_MS = 10_000;
const MAX_AUTOMATIC_REFRESHES = 12;

export function ClassificationPanel({
  reportId,
  classification,
  onReport,
}: {
  reportId: string;
  classification: ReportRecord["classification"];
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
  const suggestion = classification?.suggestion;
  const labels = suggestion?.labels ?? [];
  const lastError = classification?.lastError;
  const failureCode = displayFailureCode(lastError?.code);
  const retryAvailable = classification?.retryAvailable === true;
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
    if (retryInFlight.current || !retryAvailable) return;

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

  const model = asRecord(suggestion?.model);
  const modelName = nonEmptyString(model?.name);
  const modelVersion = nonEmptyString(model?.version);
  const modelId = nonEmptyString(model?.id);
  const contractVersion = nonEmptyString(suggestion?.contractVersion);
  const processedAt = nonEmptyString(suggestion?.processedAt);
  const outcome = nonEmptyString(suggestion?.outcome);
  const attempts =
    typeof classification?.attempts === "number" &&
    Number.isFinite(classification.attempts)
      ? classification.attempts
      : null;
  const isMockFixture = isMockClassification({
    contractVersion,
    modelId,
    modelName,
    modelVersion,
    failureCode,
  });

  return (
    <section
      aria-labelledby="classification-suggestion-heading"
      className="border border-border bg-surface p-5 sm:p-6"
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
        {classificationStatusSummary(status, locale)}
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
          <p>
            {failureCode ? (
              <>
                {t("Failure code")}:{" "}
                <code className="font-semibold">{failureCode}</code>
              </>
            ) : (
              t("No safe failure code was provided.")
            )}
          </p>
          <p className="mt-1 text-xs text-red-800">
            {formatRetryability(lastError?.retryable, locale)}
            {attempts !== null
              ? ` · ${t("Classification attempts: {count}.", {
                  count: attempts,
                })}`
              : ""}
          </p>
          <p className="mt-2">
            {classificationFailureSummary(failureCode, locale)}
          </p>
          <p className="mt-2">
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
          {labels.length > 0 ? (
            <>
              <ul
                className="space-y-3"
                aria-label={t("AI suggestion predictions")}
              >
                {labels.map((label, index) => (
                  <li
                    className="rounded bg-surface-muted p-4"
                    key={`${label.label ?? "label"}-${index}`}
                  >
                    <p className="font-semibold text-slate-950">
                      {formatPredictionLabel(label.label, locale)}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-700">
                      {formatPredictionScore(label.score, locale)}
                      {formatRegionSuffix(label.detectionCount, locale)}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs leading-5 text-slate-600">
                {t(
                  "Scores are per-detection model confidence, not calibrated probabilities.",
                )}
              </p>
            </>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              {t(
                "No waste was detected above the model threshold. You can still see the photo and description you submitted.",
              )}
            </p>
          )}

          {modelName ||
          modelVersion ||
          outcome ||
          (processedAt && isValidDate(processedAt)) ||
          attempts !== null ? (
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              {modelName || modelVersion ? (
                <MetadataField
                  label={t("Model")}
                  value={[modelName, modelVersion]
                    .filter((value): value is string => value !== null)
                    .join(" · ")}
                />
              ) : null}
              {outcome ? (
                <MetadataField
                  label={t("Suggestion outcome")}
                  value={formatSuggestionOutcome(outcome, locale)}
                />
              ) : null}
              {processedAt && isValidDate(processedAt) ? (
                <MetadataField
                  label={t("Suggestion returned")}
                  value={formatReportDate(processedAt, locale)}
                />
              ) : null}
              {attempts !== null ? (
                <MetadataField
                  label={t("Classification attempts")}
                  value={t("Classification attempts: {count}.", {
                    count: attempts,
                  })}
                />
              ) : null}
            </dl>
          ) : null}

          {contractVersion || modelId ? (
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
                {modelId ? (
                  <MetadataField label={t("Model ID")} value={modelId} />
                ) : null}
              </dl>
              {typeof suggestion?.durationMs === "number" &&
              Number.isFinite(suggestion.durationMs) ? (
                <p className="mt-2">
                  {t("Processed in {count} ms.", {
                    count: suggestion.durationMs,
                  })}
                </p>
              ) : null}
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
            : translateReportApiError(locale, error)}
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

      {retryAvailable ? (
        <div className="mt-4">
          <button
            className="min-h-12 rounded bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-60"
            disabled={retrying}
            onClick={() => void retry()}
            type="button"
          >
            {classificationRetryButtonLabel(retrying, locale)}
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

function formatRegionSuffix(
  detectionCount: number | undefined,
  locale: "en" | "sw",
): string {
  const regions = formatDetectionCount(detectionCount, locale);
  return regions ? ` · ${regions}` : "";
}

function isMockClassification({
  contractVersion,
  modelId,
  modelName,
  modelVersion,
  failureCode,
}: {
  contractVersion: string | null;
  modelId: string | null;
  modelName: string | null;
  modelVersion: string | null;
  failureCode: string | null;
}): boolean {
  return (
    contractVersion === "mock-only-v1" ||
    modelId === "mock-mvuvi-beta" ||
    modelName === "mvuvi-mock-only-classifier" ||
    modelName === "Deterministic mock ML model" ||
    modelVersion === "mock-fixture-1" ||
    modelVersion === "mock-1" ||
    failureCode?.startsWith("mock_fixture_") === true
  );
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
