"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  formatReportDate,
  formatReportStatus,
} from "@/features/reports/report-presentation";
import { reviewRequest, type Page, type ReviewerReport } from "./review-api";
import { reviewControl, reviewStateMessage } from "./reviewer-presentation";
import { ReviewFeedback } from "./review-feedback";
export function ReviewerQueue() {
  const { t, locale } = useReporterLocale();
  const [state, setState] = useState("not_reviewed");
  const [cursor, setCursor] = useState<string | null>(null);
  const [page, setPage] = useState<Page<ReviewerReport> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    reviewRequest<Page<ReviewerReport>>(
      `/api/v1/reviewer/reports?state=${encodeURIComponent(state)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
    )
      .then((result) => {
        if (active) setPage(result);
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [state, cursor, retry]);
  function reload() {
    setPage(null);
    setError(null);
    setRetry((n) => n + 1);
  }
  return (
    <article className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("Review queue")}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {t("Oldest submissions first. Private reviewer access only.")}
          </p>
        </div>
        <button
          type="button"
          className={reviewControl}
          onClick={() => {
            setCursor(null);
            reload();
          }}
        >
          {t("Reload review")}
        </button>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <label className="flex flex-wrap items-center gap-3">
          <span className="block text-sm font-medium">{t("Review state")}</span>
          <select
            className={reviewControl}
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setCursor(null);
              setPage(null);
              setError(null);
            }}
          >
            <option value="not_reviewed">{t("Not human-reviewed")}</option>
            <option value="verified">{t("Human verified")}</option>
            <option value="rejected">{t("Human rejected")}</option>
            <option value="all">{t("All review states")}</option>
          </select>
        </label>
        {page ? (
          <p role="status" className="text-sm tabular-nums text-ink-muted">
            {t("Reports on this page: {count}", { count: page.items.length })}
          </p>
        ) : null}
      </div>
      {error ? (
        <ReviewFeedback error={error} retry={reload} />
      ) : !page ? (
        <p role="status">{t("Loading report…")}</p>
      ) : (
        <section aria-label={t("Review queue")}>
          {!page.items.length ? (
            <p>{t("No reports in this queue.")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {page.items.map((report) => (
                <li
                  key={report.id}
                  className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,auto)] sm:gap-6"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/review/${encodeURIComponent(report.id)}`}
                      aria-label={`${t("Waste observation")} · ${report.id}`}
                      className="inline-flex min-h-11 max-w-full items-center break-all font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      {t("Waste observation")} · {report.id.slice(0, 8)}…
                    </Link>
                    <p className="text-sm tabular-nums text-ink-muted">
                      {t("Submitted {date}", {
                        date: formatReportDate(report.submittedAt, locale),
                      })}
                    </p>
                    {report.description ? (
                      <p className="mt-1 line-clamp-2 break-words">
                        {report.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:block sm:text-right">
                    <p className="font-medium">
                      {t(reviewStateMessage(report.review.state))}
                    </p>
                    <p className="text-ink-muted sm:mt-2">
                      {t("Classification")}:{" "}
                      {formatReportStatus(report.classification.status, locale)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {page.nextCursor ? (
            <button
              className={`${reviewControl} mt-5`}
              type="button"
              onClick={() => {
                setCursor(page.nextCursor);
                setPage(null);
                setError(null);
              }}
            >
              {t("Next reports")}
            </button>
          ) : null}
        </section>
      )}
    </article>
  );
}
