"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  getReviewerQueue,
  ReviewerApiError,
  type ReviewFilter,
} from "./reviewer-api";
import {
  formatReportDate,
  formatReportStatus,
} from "@/features/reports/report-presentation";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { ReportRecord } from "@/features/reports/report-api";

const FILTERS: ReviewFilter[] = ["attention", "unreviewed", "all"];

export function ReviewerQueue() {
  const { t, locale } = useReporterLocale();
  const [filter, setFilter] = useState<ReviewFilter>("attention");
  const [items, setItems] = useState<ReportRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (nextFilter: ReviewFilter) => {
      setLoading(true);
      setError(null);
      try {
        const page = await getReviewerQueue({ filter: nextFilter });
        setItems(page.items);
        setNextCursor(page.nextCursor);
      } catch (requestError) {
        setError(errorMessage(requestError, t));
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    let active = true;
    getReviewerQueue({ filter })
      .then((page) => {
        if (!active) return;
        setItems(page.items);
        setNextCursor(page.nextCursor);
      })
      .catch((requestError: unknown) => {
        if (active) setError(errorMessage(requestError, t));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, t]);

  function chooseFilter(nextFilter: ReviewFilter) {
    setFilter(nextFilter);
    setLoading(true);
    setError(null);
  }

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await getReviewerQueue({ cursor: nextCursor, filter });
      setItems((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (requestError) {
      setError(errorMessage(requestError, t));
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section aria-labelledby="reviewer-queue-heading">
      <p className="text-sm font-medium text-[var(--color-ink-muted)]">
        {t("Human verification")}
      </p>
      <h1
        className="mt-2 text-2xl font-semibold tracking-tight text-ink"
        id="reviewer-queue-heading"
      >
        {t("Review queue")}
      </h1>
      <p className="mt-3 max-w-2xl leading-7 text-[var(--color-ink-muted)]">
        {t(
          "Inspect private reports and record a human decision. AI suggestions remain separate from verification.",
        )}
      </p>

      <div
        aria-label={t("Queue filter")}
        className="mt-6 flex flex-wrap gap-2"
        role="group"
      >
        {FILTERS.map((option) => (
          <button
            aria-pressed={filter === option}
            className={`min-h-11 rounded border px-4 py-2 text-sm font-semibold ${
              filter === option
                ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                : "border-border bg-surface text-ink hover:bg-surface-muted"
            }`}
            key={option}
            onClick={() => chooseFilter(option)}
            type="button"
          >
            {filterLabel(option, t)}
          </button>
        ))}
      </div>

      {error ? (
        <div
          className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {error}{" "}
          <button
            className="font-semibold underline"
            onClick={() => void load(filter)}
            type="button"
          >
            {t("Retry")}
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="mt-5 text-[var(--color-ink-muted)]" role="status">
          {t("Loading reports…")}
        </p>
      ) : items.length === 0 ? (
        <p className="mt-5 border border-dashed border-border bg-surface p-8 text-center text-[var(--color-ink-muted)]">
          {t("No reports in this queue.")}
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-border border-y border-border bg-surface">
          {items.map((report) => (
            <li key={report.id}>
              <Link
                className="block p-5 transition-colors hover:bg-surface-muted focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)] sm:p-6"
                href={`/reviewer/reports/${encodeURIComponent(report.id ?? "")}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-ink">
                      {t("Waste observation")}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                      {t("Observed {date}", {
                        date: formatReportDate(report.observedAt, locale),
                      })}
                    </p>
                  </div>
                  <ReviewBadge report={report} />
                </div>
                {report.description ? (
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
                    {report.description}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-[var(--color-brand-strong)]">
                    {t("Classification")}:{" "}
                    {formatReportStatus(report.classification?.status, locale)}
                  </span>
                  <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-[var(--color-brand-strong)]">
                    {t("Submitted {date}", {
                      date: formatReportDate(report.submittedAt, locale),
                    })}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-[var(--color-brand)]">
                  {t("Open report")} →
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {nextCursor ? (
        <div className="mt-5 text-center">
          <button
            className="rounded border border-border px-5 py-3 font-semibold text-ink hover:bg-surface-muted disabled:opacity-60"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            type="button"
          >
            {loadingMore ? t("Loading…") : t("Load more reports")}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ReviewBadge({ report }: { report: ReportRecord }) {
  const { t } = useReporterLocale();
  switch (report.review?.status) {
    case "verified":
      return (
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
          {t("Verified")}
        </span>
      );
    case "rejected":
      return (
        <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-900">
          {t("Rejected")}
        </span>
      );
    default:
      return (
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">
          {t("Not reviewed")}
        </span>
      );
  }
}

function filterLabel(
  filter: ReviewFilter,
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  switch (filter) {
    case "all":
      return t("All");
    case "unreviewed":
      return t("Unreviewed");
    case "attention":
      return t("Needs attention");
  }
}

function errorMessage(
  error: unknown,
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  if (error instanceof ReviewerApiError) {
    return error.status === 401
      ? t("Your session has ended. Sign in again to continue.")
      : error.message;
  }
  return t("We could not load the review queue. Please try again.");
}
