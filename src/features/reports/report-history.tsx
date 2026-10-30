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
import { Button, buttonClassName } from "@/components/ui/button";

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
    <section
      aria-labelledby="report-history-heading"
      className="border-t border-border pt-8"
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-[var(--color-ink-muted)]">
            {t("Your reports")}
          </p>
          <h2
            className="mt-2 text-2xl font-semibold tracking-tight text-ink"
            id="report-history-heading"
          >
            {t("Report history")}
          </h2>
          <p className="mt-3 max-w-xl leading-7 text-[var(--color-ink-muted)]">
            {t("Only you can view your reports and their private photos.")}
          </p>
        </div>
        <Link
          className={buttonClassName("primary", "regular")}
          href="/reports/new"
        >
          {t("Submit a report")}
        </Link>
      </div>

      {error ? <RequestError error={error} onRetry={retry} /> : null}

      {loading ? (
        <p
          className="rounded-xl border border-border bg-surface px-5 py-4 text-ink-muted"
          role="status"
        >
          {t("Loading your reports…")}
        </p>
      ) : reports.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-ink">
            {t("No reports yet")}
          </h2>
          <p className="mt-2 text-ink-muted">
            {t(
              "Share a photo and the details of a waste observation to get started.",
            )}
          </p>
          <Link
            className={buttonClassName("primary", "regular", "mt-5")}
            href="/reports/new"
          >
            {t("Create your first report")}
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3">
          {reports.map((report, index) => {
            const id = reportIdOf(report);
            const key = id ?? `report-${index}`;

            return (
              <li key={key}>
                {id ? (
                  <Link
                    className="block rounded-2xl border border-border bg-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-[background-color,border-color] hover:border-brand hover:bg-surface-muted sm:p-6"
                    href={`/reports/${encodeURIComponent(id)}`}
                  >
                    <ReportCard report={report} />
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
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
          <Button
            variant="secondary"
            size="compact"
            disabled={loadingMore}
            onClick={loadMore}
            type="button"
          >
            {loadingMore ? t("Loading…") : t("Load more reports")}
          </Button>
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
          <h2 className="font-semibold text-ink">{t("Waste observation")}</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {t("Submitted {date}", {
              date: formatReportDate(report.submittedAt, locale),
            })}
          </p>
        </div>
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-sm font-semibold text-brand-strong">
          {t("Submission")}:{" "}
          {formatReportStatus(report.submission?.status, locale)}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-sm font-semibold text-brand-strong">
          {t("Classification")}:{" "}
          {formatReportStatus(report.classification?.status, locale)}
        </span>
        {report.correctionOf ? (
          <span className="rounded-full border border-signal/30 bg-sand px-2.5 py-1 text-sm font-semibold text-signal">
            {t("Correction")}
          </span>
        ) : null}
      </div>
      {report.description ? (
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-ink-muted">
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
      className="mb-4 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm leading-6 text-danger"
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
          <Button
            className="ml-2 align-middle"
            onClick={onRetry}
            size="compact"
            variant="quiet"
          >
            {t("Retry")}
          </Button>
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
