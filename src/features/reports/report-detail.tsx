"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getReport,
  ReportApiError,
  reportIdOf,
  type ReportRecord,
} from "./report-api";
import { ClassificationPanel } from "./classification-panel";
import { OwnHumanReview } from "@/features/reviews/human-review-panel";
import {
  formatCoordinate,
  formatReportDate,
  formatReportStatus,
} from "./report-presentation";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { Button, buttonClassName } from "@/components/ui/button";

export function ReportDetail({ reportId }: { reportId: string }) {
  const { t, locale } = useReporterLocale();
  const [report, setReport] = useState<ReportRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;

    getReport(reportId)
      .then((result) => {
        if (active) setReport(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError
              : new Error("We could not load this report."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return (
      <p
        className="rounded-2xl border border-border bg-surface p-6 text-ink-muted"
        role="status"
      >
        {t("Loading report…")}
      </p>
    );
  }

  if (error || !report) {
    return <ReportLoadError error={error} />;
  }

  const id = reportIdOf(report) ?? reportId;
  const photoHref = sameOriginPhotoHref(report.photo?.href, id);

  return (
    <article className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-muted">
            {t("Private report")}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {t("Waste observation")}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {t("Submitted {date}", {
              date: formatReportDate(report.submittedAt, locale),
            })}
          </p>
        </div>
        <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-ink-muted">
          {t("Ask the Mvuvi team for assistance with a correction.")}
        </p>
      </div>

      <section
        aria-label={t("Report status")}
        className="grid gap-3 sm:grid-cols-2"
      >
        <StatusCard
          description={t(
            "The report submission is separate from AI processing.",
          )}
          label={t("Submission")}
          value={formatReportStatus(report.submission?.status, locale)}
        />
        <StatusCard
          description={t(
            "This status describes classification processing only.",
          )}
          label={t("Classification")}
          value={formatReportStatus(report.classification?.status, locale)}
        />
      </section>

      <ClassificationPanel
        classification={report.classification}
        onReport={setReport}
        reportId={id}
      />

      {report.correctionOf ? (
        <p className="rounded-xl border border-signal/30 bg-sand px-4 py-3 text-sm leading-6 text-ink">
          {t("This is a correction. The original report remains unchanged.")}{" "}
          <Link
            className="font-semibold underline"
            href={`/reports/${encodeURIComponent(report.correctionOf)}`}
          >
            {t("View original report")}
          </Link>
        </p>
      ) : null}

      <section className="grid gap-6 rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)]">
        <div className="space-y-5">
          {photoHref ? (
            <div>
              <h2 className="mb-2 font-semibold text-ink">
                {t("Report photo")}
              </h2>
              <PrivateReportPhoto href={photoHref} key={photoHref} />
            </div>
          ) : (
            <p className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted">
              {t("Photo unavailable.")}
            </p>
          )}
          {report.description ? (
            <div>
              <h2 className="font-semibold text-ink">{t("Description")}</h2>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-ink-muted">
                {report.description}
              </p>
            </div>
          ) : null}
        </div>

        <dl className="space-y-4 border-t border-border pt-5 tabular-nums lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <DetailField
            label={t("Observed")}
            value={formatReportDate(report.observedAt, locale)}
          />
          <DetailField
            label={t("Submitted")}
            value={formatReportDate(report.submittedAt, locale)}
          />
          <DetailField
            label={t("Latitude (WGS84)")}
            value={formatCoordinate(report.location?.latitude, locale)}
          />
          <DetailField
            label={t("Longitude (WGS84)")}
            value={formatCoordinate(report.location?.longitude, locale)}
          />
          <DetailField
            label={t("Location source")}
            value={
              report.location?.source === "browser_geolocation"
                ? t("Browser geolocation")
                : t("Manually entered")
            }
          />
          {report.location?.source === "browser_geolocation" &&
          typeof report.location.accuracyMeters === "number" ? (
            <DetailField
              label={t("Approximate GPS accuracy")}
              value={`±${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(report.location.accuracyMeters)} m`}
            />
          ) : null}
          <DetailField label={t("Report ID")} value={id} />
        </dl>
      </section>

      <OwnHumanReview key={id} reportId={id} />

      <Link className={buttonClassName("quiet", "compact")} href="/dashboard">
        {t("← Back to report history")}
      </Link>
    </article>
  );
}

function PrivateReportPhoto({ href }: { href: string }) {
  const { t } = useReporterLocale();
  const signInHref = `/sign-in?next=${encodeURIComponent(
    typeof window !== "undefined" ? window.location.pathname : "/dashboard",
  )}`;
  const [photo, setPhoto] = useState<{ href: string; url: string } | null>(
    null,
  );
  const [error, setError] = useState<{
    href: string;
    kind: "unauthorized" | "failed";
  } | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    fetch(href, { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => {
        if (response.status === 401) {
          if (active) setError({ href, kind: "unauthorized" });
          return null;
        }
        if (!response.ok) throw new Error("The private photo is unavailable.");
        return response.blob();
      })
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setPhoto({ href, url: objectUrl });
      })
      .catch(() => {
        if (active) setError({ href, kind: "failed" });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [href]);

  if (error?.href === href && error.kind === "unauthorized") {
    return (
      <p
        className="rounded-xl border border-danger/25 bg-danger/5 p-4 text-sm text-danger"
        role="alert"
      >
        {t("Your session has ended.")}{" "}
        <Link className="font-semibold underline" href={signInHref}>
          {t("Sign in")}
        </Link>{" "}
        {t("to view this private photo.")}
      </p>
    );
  }
  if (error?.href === href && error.kind === "failed") {
    return (
      <p
        className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted"
        role="alert"
      >
        {t(
          "The private photo could not be loaded. Check your connection and try again.",
        )}
      </p>
    );
  }
  const photoUrl = photo?.href === href ? photo.url : null;
  if (!photoUrl) {
    return (
      <p
        className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted"
        role="status"
      >
        {t("Loading private photo…")}
      </p>
    );
  }

  return (
    // The API response is loaded into a revocable local URL after authorization.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={t("Photo attached to this private waste report")}
      className="h-auto max-h-[32rem] w-full rounded-xl bg-surface-muted object-contain"
      src={photoUrl}
    />
  );
}

function StatusCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-lg font-bold text-ink">{value}</p>
      <p className="mt-1 text-sm text-ink-muted">{description}</p>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm font-medium text-ink-muted">{label}</dt>
      <dd className="mt-1 break-all font-medium text-ink">{value}</dd>
    </div>
  );
}

function ReportLoadError({ error }: { error: Error | null }) {
  const { t } = useReporterLocale();
  const status = error instanceof ReportApiError ? error.status : undefined;
  const needsSignIn = status === 401;
  const notFound = status === 404;
  const signInHref = `/sign-in?next=${encodeURIComponent(
    typeof window !== "undefined" ? window.location.pathname : "/dashboard",
  )}`;

  return (
    <div
      className="rounded-2xl border border-danger/25 bg-surface p-6"
      role="alert"
    >
      <h1 className="text-xl font-bold text-ink">
        {needsSignIn
          ? t("Sign in to view this report")
          : notFound
            ? t("Report not found")
            : t("Could not load this report")}
      </h1>
      <p className="mt-2 leading-6 text-ink-muted">
        {needsSignIn
          ? t("Your session has ended. Sign in to continue.")
          : notFound
            ? t(
                "This report may not exist or may not be available to your account.",
              )
            : t("Check your connection and try again.")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {needsSignIn ? (
          <Link
            className={buttonClassName("secondary", "compact")}
            href={signInHref}
          >
            {t("Sign in")}
          </Link>
        ) : null}
        {!needsSignIn && !notFound ? (
          <Button
            onClick={() => window.location.reload()}
            size="compact"
            variant="quiet"
          >
            {t("Try again")}
          </Button>
        ) : null}
        <Link className={buttonClassName("quiet", "compact")} href="/dashboard">
          {t("Back to report history")}
        </Link>
      </div>
    </div>
  );
}

function sameOriginPhotoHref(href: string | undefined, reportId: string) {
  const fallback = `/api/v1/reports/${encodeURIComponent(reportId)}/photo`;
  if (!href) return fallback;

  try {
    const url = new URL(href, window.location.origin);
    return url.origin === window.location.origin
      ? `${url.pathname}${url.search}`
      : fallback;
  } catch {
    return fallback;
  }
}
