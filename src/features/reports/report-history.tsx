"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getReportHistory,
  ReportApiError,
  reportIdOf,
  type ReportRecord,
} from "./report-api";

export function ReportHistory() {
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
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">
            Your reports
          </p>
          <h1
            className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
            id="report-history-heading"
          >
            Report history
          </h1>
          <p className="mt-2 max-w-xl leading-6 text-slate-600">
            Only you can view your reports and their private photos.
          </p>
        </div>
        <Link
          className="rounded-xl bg-teal-800 px-5 py-3 text-center font-semibold text-white shadow-sm hover:bg-teal-900 focus:outline-2 focus:outline-offset-2 focus:outline-teal-800"
          href="/reports/new"
        >
          Submit a report
        </Link>
      </div>

      {error ? <RequestError error={error} onRetry={retry} /> : null}

      {loading ? (
        <p
          className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600"
          role="status"
        >
          Loading your reports…
        </p>
      ) : reports.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No reports yet
          </h2>
          <p className="mt-2 text-slate-600">
            Share a photo and the details of a waste observation to get started.
          </p>
          <Link
            className="mt-5 inline-flex rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900"
            href="/reports/new"
          >
            Create your first report
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((report, index) => {
            const id = reportIdOf(report);
            const key = id ?? `report-${index}`;

            return (
              <li key={key}>
                {id ? (
                  <Link
                    className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md focus:outline-2 focus:outline-offset-2 focus:outline-teal-800 sm:p-6"
                    href={`/reports/${encodeURIComponent(id)}`}
                  >
                    <ReportCard report={report} />
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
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
            {loadingMore ? "Loading…" : "Load more reports"}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ReportCard({ report }: { report: ReportRecord }) {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-950">Waste observation</h2>
          <p className="mt-1 text-sm text-slate-600">
            Submitted {formatDate(report.submittedAt)}
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
          Submission: {statusLabel(report.submission?.status)}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900">
          Classification: {statusLabel(report.classification?.status)}
        </span>
        {report.correctionOf ? (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
            Correction
          </span>
        ) : null}
      </div>
      {report.description ? (
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-700">
          {report.description}
        </p>
      ) : null}
      <p className="mt-4 text-sm font-semibold text-teal-900">View report →</p>
    </div>
  );
}

export function statusLabel(status: string | undefined): string {
  if (!status) return "Unknown";

  return status
    .split(/[_-]/u)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatDate(value: string | undefined): string {
  if (!value || Number.isNaN(Date.parse(value))) return "date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function RequestError({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const needsSignIn = error instanceof ReportApiError && error.status === 401;

  return (
    <div
      className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
      role="alert"
    >
      {needsSignIn ? (
        <>
          Your session has ended.{" "}
          <Link className="font-semibold underline" href="/sign-in">
            Sign in
          </Link>{" "}
          to view your reports.
        </>
      ) : (
        <div>
          {error.message} Your reports are unchanged; check your connection and
          try again.{" "}
          <button
            className="font-semibold underline"
            onClick={onRetry}
            type="button"
          >
            Retry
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
