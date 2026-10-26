"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getReportHistory,
  ReportApiError,
  reportIdOf,
  type ReportRecord,
} from "./report-api";
import { formatReportDate, formatReportStatus } from "./report-presentation";
import { ReportDraftList } from "./report-draft-list";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReportHistory({ userId }: { userId: string }) {
  const { t } = useReporterLocale();
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<ReportApiError | Error | null>(null);

  useEffect(() => {
    let active = true;

    getReportHistory()
      .then((result) => {
        if (!active) return;
        setReports(result.items);
        setNextCursor(result.nextCursor);
      })
      .catch((requestError: unknown) => {
        if (active) setError(toError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;

    setLoadingMore(true);
    setError(null);
    try {
      const result = await getReportHistory(nextCursor);
      setReports((current) => [...current, ...result.items]);
      setNextCursor(result.nextCursor);
    } catch (requestError) {
      setError(toError(requestError));
    } finally {
      setLoadingMore(false);
    }
  }

  async function retry() {
    if (reports.length > 0 && nextCursor) {
      await loadMore();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await getReportHistory();
      setReports(result.items);
      setNextCursor(result.nextCursor);
    } catch (requestError) {
      setError(toError(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="report-history-heading">
      <div className="mb-6 border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[var(--color-brand-soft)] text-[var(--color-brand)]"
          >
            <span className="text-lg">•</span>
          </div>
          <div>
            <p className="font-semibold text-[var(--color-ink)]">
              {t("Private report")}
            </p>
            <p className="mt-1 text-sm leading-6 text-[var(--color-ink-muted)]">
              {t("Only you can view your reports and their private photos.")}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Link
            className="flex min-h-12 items-center justify-center rounded bg-[var(--color-brand)] px-4 py-3 text-center font-semibold text-white hover:bg-[var(--color-brand-strong)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
            href="/reports/new"
          >
            {t("Submit a report")}
          </Link>
          <a
            className="flex min-h-12 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3 text-center font-semibold text-[var(--color-ink)] hover:bg-[var(--color-brand-soft)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
            href="/offline"
          >
            {t("Offline workspace")}
          </a>
        </div>
      </div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-[var(--color-ink-muted)]">
            {t("Your reports")}
          </p>
          <h1
            className="mt-2 text-3xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-4xl"
            id="report-history-heading"
          >
            {t("Report history")}
          </h1>
          <p className="mt-3 max-w-xl leading-7 text-[var(--color-ink-muted)]">
            {t("Only you can view your reports and their private photos.")}
          </p>
        </div>
        <Link
          className="rounded-md bg-[var(--color-brand)] px-5 py-3 text-center font-semibold text-white hover:bg-[var(--color-brand-strong)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
          href="/reports/new"
        >
          {t("Submit a report")}
        </Link>
      </div>

      {error ? <RequestError error={error} onRetry={retry} /> : null}

      {loading ? (
        <p
          className="border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-ink-muted)]"
          role="status"
        >
          {t("Loading your reports…")}
        </p>
      ) : reports.length === 0 && !error ? (
        <div className="border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {t("No reports yet")}
          </h2>
          <p className="mt-2 text-slate-600">
            {t(
              "Share a photo and the details of a waste observation to get started.",
            )}
          </p>
          <Link
            className="mt-5 inline-flex rounded-md bg-[var(--color-brand)] px-5 py-3 font-semibold text-white hover:bg-[var(--color-brand-strong)]"
            href="/reports/new"
          >
            {t("Create your first report")}
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] bg-[var(--color-surface)]">
          {reports.map((report, index) => {
            const id = reportIdOf(report);
            const key = id ?? `report-${index}`;

            return (
              <li key={key}>
                {id ? (
                  <Link
                    className="block border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-colors hover:border-[var(--color-brand)] hover:bg-[var(--color-surface-muted)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)] sm:p-6"
                    href={`/reports/${encodeURIComponent(id)}`}
                  >
                    <ReportCard report={report} />
                  </Link>
                ) : (
                  <div className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
                    <ReportCard report={report} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {nextCursor ? (
        <div className="mt-5 text-center">
          <button
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
            disabled={loadingMore}
            onClick={loadMore}
            type="button"
          >
            {loadingMore ? t("Loading…") : t("Load more reports")}
          </button>
        </div>
      ) : null}
      <ReportDraftList userId={userId} />
    </section>
  );
}

function ReportCard({ report }: { report: ReportRecord }) {
  const { t, locale } = useReporterLocale();

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-950">
            {t("Waste observation")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {t("Submitted {date}", {
              date: formatReportDate(report.submittedAt, locale),
            })}
          </p>
        </div>
        <span className="rounded-full bg-[var(--color-brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-brand-strong)]">
          {t("Submission")}:{" "}
          {formatReportStatus(report.submission?.status, locale)}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--color-brand-strong)]">
          {t("Classification")}:{" "}
          {formatReportStatus(report.classification?.status, locale)}
        </span>
        {report.correctionOf ? (
          <span className="rounded-full border border-[#f0d5be] bg-[#fdf2e9] px-2.5 py-1 text-xs font-semibold text-[var(--color-signal)]">
            {t("Correction")}
          </span>
        ) : null}
      </div>
      {report.description ? (
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-700">
          {report.description}
        </p>
      ) : null}
      <p className="mt-4 text-sm font-semibold text-[var(--color-brand)]">
        {t("View report →")}
      </p>
    </div>
  );
}

function RequestError({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const { t } = useReporterLocale();
  const needsSignIn = error instanceof ReportApiError && error.status === 401;

  return (
    <div
      className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
      role="alert"
    >
      {needsSignIn ? (
        <>
          {t("Your session has ended.")}{" "}
          <Link className="font-semibold underline" href="/sign-in">
            {t("Sign in")}
          </Link>{" "}
          {t("to view your reports.")}
        </>
      ) : (
        <div>
          {t("Could not load your reports. Please try again.")}{" "}
          {t(
            "Your reports are unchanged; check your connection and try again.",
          )}{" "}
          <button
            className="font-semibold underline"
            onClick={onRetry}
            type="button"
          >
            {t("Retry")}
          </button>
        </div>
      )}
    </div>
  );
}

function toError(error: unknown): Error {
  return error instanceof Error
    ? error
    : new Error("We could not load your reports. Please try again.");
}
