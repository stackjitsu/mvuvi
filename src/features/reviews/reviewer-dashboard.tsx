"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MvuviIcon } from "@/components/mvuvi-mark";
import { CoastalHorizonScene } from "@/components/coastal-horizon-scene";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { Button, buttonClassName } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  formatReportDate,
  formatReportStatus,
} from "@/features/reports/report-presentation";
import { reviewRequest, type Page, type ReviewerReport } from "./review-api";
import { getReviewerIssueGrid, type IssueGridResponse } from "./issue-grid-api";

export function ReviewerDashboard() {
  const { t, locale } = useReporterLocale();
  const month = useMemo(() => currentNairobiMonth(), []);
  const [response, setResponse] = useState<IssueGridResponse | null>(null);
  const [loadingSignals, setLoadingSignals] = useState(true);
  const [signalsError, setSignalsError] = useState(false);
  const [signalsRetry, setSignalsRetry] = useState(0);
  const [queue, setQueue] = useState<Page<ReviewerReport> | null>(null);
  const [queueError, setQueueError] = useState(false);
  const [queueRetry, setQueueRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getReviewerIssueGrid(month, month)
      .then((result) => {
        if (active) setResponse(result);
      })
      .catch(() => {
        if (active) {
          setResponse(null);
          setSignalsError(true);
        }
      })
      .finally(() => {
        if (active) setLoadingSignals(false);
      });
    return () => {
      active = false;
    };
  }, [month, signalsRetry]);

  useEffect(() => {
    let active = true;
    reviewRequest<Page<ReviewerReport>>(
      "/api/v1/reviewer/reports?state=not_reviewed&limit=3",
    )
      .then((result) => {
        if (active) setQueue(result);
      })
      .catch(() => {
        if (active) setQueueError(true);
      });
    return () => {
      active = false;
    };
  }, [queueRetry]);

  const cells = response?.cells ?? [];
  const eligibleCellCount = new Set(cells.map((cell) => cell.cellId)).size;
  const recordCount = cells.reduce((sum, cell) => sum + cell.reportCount, 0);
  const sightingCount = cells
    .filter((cell) => cell.layer === "observation_species_sighting")
    .reduce((sum, cell) => sum + cell.reportCount, 0);
  const formatter = new Intl.NumberFormat(locale === "sw" ? "sw-KE" : "en-KE");
  const monthLabel = formatMonth(month, locale);
  const count = (value: number) =>
    loadingSignals
      ? "—"
      : signalsError
        ? t("Unavailable")
        : formatter.format(value);

  return (
    <div className="space-y-7 pb-2">
      <MotionReveal>
        <header className="relative isolate overflow-hidden rounded-[1.75rem] bg-ocean-deep text-white">
          <CoastalHorizonScene className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-44 w-full opacity-60 sm:h-52" />
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-6 p-6 sm:p-9 lg:p-10">
            <div className="max-w-2xl">
              <p className="inline-flex min-h-8 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold tracking-wide text-seafoam">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-seafoam"
                />
                {t("Private reviewer workspace")}
              </p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                {t("Reviewer dashboard")}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
                {t(
                  "Start with reports that need a human decision, then explore privacy-protected coastal signals.",
                )}
              </p>
            </div>
            <Link
              className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-base font-bold text-ocean-deep transition-colors hover:bg-seafoam focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
              href="/review/queue"
            >
              <MvuviIcon aria-hidden="true" name="reports" size={20} />
              {t("Open review queue")}
            </Link>
          </div>
        </header>
      </MotionReveal>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
        <section
          aria-labelledby="reviewer-queue-preview-heading"
          className="overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-5 py-5 sm:px-6">
            <div>
              <p className="text-sm font-semibold text-brand-strong">
                {t("Oldest submissions first")}
              </p>
              <h2
                className="mt-1 text-xl font-semibold tracking-tight text-ocean-deep"
                id="reviewer-queue-preview-heading"
              >
                {t("Reports awaiting review")}
              </h2>
            </div>
            <Link
              className="inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-brand-strong underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href="/review/queue"
            >
              {t("View full queue")}
            </Link>
          </div>
          {queueError ? (
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-6 sm:px-6"
              role="alert"
            >
              <p className="text-sm leading-6 text-danger">
                {t("Could not load the review queue preview.")}
              </p>
              <Button
                onClick={() => {
                  setQueue(null);
                  setQueueError(false);
                  setQueueRetry((value) => value + 1);
                }}
                size="compact"
                variant="secondary"
              >
                {t("Try again")}
              </Button>
            </div>
          ) : !queue ? (
            <p className="px-5 py-6 text-sm text-ink-muted" role="status">
              {t("Loading report…")}
            </p>
          ) : queue.items.length === 0 ? (
            <p className="px-5 py-6 text-sm leading-6 text-ink-muted sm:px-6">
              {t("No reports in this queue.")}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {queue.items.map((report) => (
                <li key={report.id}>
                  <Link
                    aria-label={`${t("Open report")}: ${report.id.slice(0, 8)}`}
                    className="group grid min-h-20 gap-3 px-5 py-4 transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-focus sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6"
                    href={`/review/${encodeURIComponent(report.id)}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">
                        {t("Waste observation")} · {report.id.slice(0, 8)}
                      </span>
                      <span className="mt-1 block text-sm text-ink-muted">
                        {t("Submitted {date}", {
                          date: formatReportDate(report.submittedAt, locale),
                        })}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-3 sm:justify-end">
                      <Badge variant="secondary">
                        {t("Classification")}:{" "}
                        {formatReportStatus(
                          report.classification.status,
                          locale,
                        )}
                      </Badge>
                      <MvuviIcon
                        aria-hidden="true"
                        className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                        name="arrow"
                        size={18}
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="reviewer-signals-heading"
          className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-brand-strong">
                {t("Privacy-protected community data")}
              </p>
              <h2
                className="mt-1 text-xl font-semibold tracking-tight text-ocean-deep"
                id="reviewer-signals-heading"
              >
                {t("At a glance")}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {t("Eligible aggregate data for {month}.", {
                  month: monthLabel,
                })}
              </p>
            </div>
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
              <MvuviIcon aria-hidden="true" name="observation" size={21} />
            </span>
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-2">
            <SummaryCard
              label={t("Eligible 1 km cells")}
              value={count(eligibleCellCount)}
            />
            <SummaryCard
              label={t("Records in eligible cells")}
              value={count(recordCount)}
            />
            <SummaryCard
              label={t("Species sighting entries")}
              value={count(sightingCount)}
            />
          </dl>

          {loadingSignals ? (
            <p className="mt-4 text-sm text-ink-muted" role="status">
              {t("Loading privacy-protected map summary…")}
            </p>
          ) : signalsError ? (
            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-3"
              role="alert"
            >
              <p className="text-sm text-danger">
                {t("Could not load this month’s aggregate summary.")}
              </p>
              <Button
                onClick={() => {
                  setLoadingSignals(true);
                  setSignalsError(false);
                  setResponse(null);
                  setSignalsRetry((value) => value + 1);
                }}
                size="compact"
                variant="secondary"
              >
                {t("Try again")}
              </Button>
            </div>
          ) : cells.length === 0 ? (
            <p className="mt-4 rounded-xl bg-sand/60 px-4 py-3 text-sm leading-6 text-ink-muted">
              {t(
                "No cells met the privacy threshold this month. Smaller groups are suppressed; this does not mean no activity occurred.",
              )}
            </p>
          ) : null}
          <p className="mt-4 text-xs leading-5 text-ink-muted">
            {t(
              "Only 1 km cells with at least 5 distinct reporters per month and layer are included. Smaller groups are suppressed. Verified waste reports, unreviewed observations, and AI suggestions are not treated as the same evidence.",
            )}
          </p>
          <Link
            className={`${buttonClassName("secondary", "compact")} mt-5 w-full justify-center`}
            href="/review/hotspots"
          >
            {t("Explore issue map and sightings")}
            <MvuviIcon aria-hidden="true" name="arrow" size={17} />
          </Link>
        </section>
      </div>

      <section aria-labelledby="reviewer-work-areas-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-brand-strong">
              {t("More from the reviewer workspace")}
            </p>
            <h2
              className="mt-1 text-xl font-semibold tracking-tight text-ink"
              id="reviewer-work-areas-heading"
            >
              {t("Work areas")}
            </h2>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkAreaLink
            href="/review/hotspots"
            icon="observation"
            label={t("Issue map and sightings")}
            detail={t(
              "Explore eligible coarse cells and separate observation layers.",
            )}
          />
        </div>
      </section>

      <section
        aria-labelledby="reviewer-weather-heading"
        className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-border bg-surface px-5 py-5 sm:px-6"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-strong">
            {t("Official external reference")}
          </p>
          <h2
            className="mt-1 text-lg font-semibold text-ocean-deep"
            id="reviewer-weather-heading"
          >
            {t("Marine weather by area")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-ink-muted">
            {t(
              "Mvuvi does not fetch live or place-specific weather. Open the official KMD forecast for current marine guidance; Mvuvi is not a safety-alert service.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExternalLink
            href="https://meteo.go.ke/our-products/daily-marine-forecast/"
            label={t("KMD daily forecast")}
          />
          <ExternalLink
            href="https://meteo.go.ke/our-products/7-days-marine-forecast/"
            label={t("KMD 7-day forecast")}
          />
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="min-w-0 rounded-xl bg-canvas p-3 shadow-none sm:p-4">
      <dt className="min-h-10 text-xs font-medium leading-4 text-ink-muted sm:text-sm sm:leading-5">
        {label}
      </dt>
      <dd className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ocean-deep sm:text-3xl">
        {value}
      </dd>
    </Card>
  );
}

function WorkAreaLink({
  href,
  icon,
  label,
  detail,
}: {
  href: string;
  icon: "observation" | "catch";
  label: string;
  detail: string;
}) {
  return (
    <Link
      className="group flex min-h-24 items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-brand hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none sm:p-5"
      href={href}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
        <MvuviIcon aria-hidden="true" name={icon} size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{label}</span>
        <span className="mt-1 block text-sm leading-5 text-ink-muted">
          {detail}
        </span>
      </span>
      <MvuviIcon
        aria-hidden="true"
        className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        name="arrow"
        size={18}
      />
    </Link>
  );
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      className={buttonClassName("secondary", "compact")}
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {label}
      <MvuviIcon aria-hidden="true" name="arrow" size={16} />
    </a>
  );
}

function currentNairobiMonth(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Africa/Nairobi",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
}

function formatMonth(value: string, locale: string): string {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-KE" : "en-KE", {
    month: "long",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(Date.UTC(year!, month! - 1, 15)));
}
