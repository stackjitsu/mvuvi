"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getReport,
  ReportApiError,
  reportIdOf,
  retryReportClassification,
  type ReportRecord,
} from "./report-api";
import { formatReportDate, formatReportStatus } from "./report-presentation";

export function ReportDetail({ reportId }: { reportId: string }) {
  const [report, setReport] = useState<ReportRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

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
        className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600"
        role="status"
      >
        Loading report…
      </p>
    );
  }

  if (error || !report) {
    return <ReportLoadError error={error} />;
  }

  const id = reportIdOf(report) ?? reportId;
  const photoHref = sameOriginPhotoHref(report.photo?.href, id);

  async function retryClassification() {
    setRetrying(true);
    setRetryError(null);
    try {
      setReport(await retryReportClassification(id));
    } catch (requestError) {
      setRetryError(
        requestError instanceof Error
          ? requestError.message
          : "The classification could not be queued again.",
      );
    } finally {
      setRetrying(false);
    }
  }

  return (
    <article className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">
            Private report
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Waste observation
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Submitted {formatReportDate(report.submittedAt)}
          </p>
        </div>
        <Link
          className="rounded-xl border border-teal-800 px-4 py-3 text-center font-semibold text-teal-900 hover:bg-teal-50"
          href={`/reports/${encodeURIComponent(id)}/correct`}
        >
          Submit a correction
        </Link>
      </div>

      <section aria-label="Report status" className="grid gap-3 sm:grid-cols-2">
        <StatusCard
          description="Your observation has been accepted."
          label="Submission"
          value={formatReportStatus(report.submission?.status)}
        />
        <StatusCard
          description="This processing status is separate from submission."
          label="Classification"
          value={formatReportStatus(report.classification?.status)}
        />
      </section>

      <ClassificationSuggestion
        classification={report.classification}
        onRetry={retryClassification}
        retrying={retrying}
        retryError={retryError}
      />

      {report.correctionOf ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          This is a correction. The original report remains unchanged.{" "}
          <Link
            className="font-semibold underline"
            href={`/reports/${encodeURIComponent(report.correctionOf)}`}
          >
            View original report
          </Link>
        </p>
      ) : null}

      <section className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)] sm:p-6">
        <div className="space-y-5">
          {photoHref ? (
            <div>
              <h2 className="mb-2 font-semibold text-slate-900">
                Report photo
              </h2>
              <PrivateReportPhoto href={photoHref} key={photoHref} />
            </div>
          ) : (
            <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">
              Photo unavailable.
            </p>
          )}
          {report.description ? (
            <div>
              <h2 className="font-semibold text-slate-900">Description</h2>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-700">
                {report.description}
              </p>
            </div>
          ) : null}
        </div>

        <dl className="space-y-4">
          <DetailField
            label="Observed"
            value={formatReportDate(report.observedAt)}
          />
          <DetailField
            label="Submitted"
            value={formatReportDate(report.submittedAt)}
          />
          <DetailField
            label="Latitude (WGS84)"
            value={formatCoordinate(report.location?.latitude)}
          />
          <DetailField
            label="Longitude (WGS84)"
            value={formatCoordinate(report.location?.longitude)}
          />
          <DetailField label="Report ID" value={id} />
        </dl>
      </section>

      <Link
        className="inline-flex rounded-lg px-1 py-2 font-semibold text-teal-900 hover:underline"
        href="/dashboard"
      >
        ← Back to report history
      </Link>
    </article>
  );
}

function PrivateReportPhoto({ href }: { href: string }) {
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
        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        role="alert"
      >
        Your session has ended.{" "}
        <Link className="font-semibold underline" href="/sign-in">
          Sign in
        </Link>{" "}
        to view this private photo.
      </p>
    );
  }
  if (error?.href === href && error.kind === "failed") {
    return (
      <p
        className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600"
        role="alert"
      >
        The private photo could not be loaded. Check your connection and try
        again.
      </p>
    );
  }
  const photoUrl = photo?.href === href ? photo.url : null;
  if (!photoUrl) {
    return (
      <p
        className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600"
        role="status"
      >
        Loading private photo…
      </p>
    );
  }

  return (
    // The API response is loaded into a revocable local URL after authorization.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt="Photo attached to this private waste report"
      className="h-auto max-h-[32rem] w-full rounded-xl bg-slate-100 object-contain"
      src={photoUrl}
    />
  );
}

function ClassificationSuggestion({
  classification,
  onRetry,
  retrying,
  retryError,
}: {
  classification: ReportRecord["classification"];
  onRetry: () => void;
  retrying: boolean;
  retryError: string | null;
}) {
  const suggestion = classification?.suggestion;
  const labels = suggestion?.labels ?? [];
  const lastError = classification?.lastError;
  const status = classification?.status;

  if (labels.length > 0) {
    return (
      <section
        aria-label="AI classification suggestion"
        className="rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sky-950"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em]">
          AI suggestion — not verified
        </p>
        <ul className="mt-3 space-y-2">
          {labels.map((label, index) => (
            <li
              className="flex flex-wrap items-baseline justify-between gap-2"
              key={`${label.label ?? "label"}-${index}`}
            >
              <span className="font-semibold">
                {formatReportStatus(label.label)}
              </span>
              <span className="text-sm">
                {formatConfidence(label.score)}
                {typeof label.detectionCount === "number"
                  ? ` · ${label.detectionCount} region${label.detectionCount === 1 ? "" : "s"}`
                  : ""}
              </span>
            </li>
          ))}
        </ul>
        {status === "needs_review" ? (
          <p className="mt-3 text-sm leading-6">
            The model is not confident about this photo. It needs a human review
            before it can be treated as verified.
          </p>
        ) : null}
        <p className="mt-3 text-xs leading-5 text-sky-800">
          Model {suggestion?.model?.name ?? "unknown"} (
          {suggestion?.model?.version ?? "unknown version"}). Scores are
          per-detection model confidence, not calibrated probabilities.
          {typeof suggestion?.durationMs === "number"
            ? ` Processed in ${suggestion.durationMs} ms.`
            : ""}
        </p>
      </section>
    );
  }

  if (suggestion) {
    return (
      <section
        aria-label="AI classification suggestion"
        className="rounded-2xl border border-slate-200 bg-white p-5"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">
          AI suggestion — not verified
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          No waste was detected above the model threshold. You can still see the
          photo and description you submitted.
        </p>
      </section>
    );
  }

  if (lastError) {
    return (
      <section
        aria-label="Classification failure"
        className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-950"
        role="alert"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em]">
          Classification failed
        </p>
        <p className="mt-2 text-sm leading-6">{lastError.message}</p>
        <p className="mt-1 text-xs text-red-800">
          Code: {lastError.code ?? "UNKNOWN"} ·{" "}
          {lastError.retryable ? "retryable" : "not retryable"}
        </p>
        {classification?.retryAvailable ? (
          <button
            className="mt-3 rounded-xl bg-red-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            disabled={retrying}
            onClick={onRetry}
            type="button"
          >
            {retrying ? "Queueing…" : "Retry classification"}
          </button>
        ) : null}
        {retryError ? (
          <p className="mt-2 text-xs leading-5 text-red-900">{retryError}</p>
        ) : null}
        <p className="mt-2 text-xs leading-5 text-red-800">
          Your report and photo are safe. Failure never removes a submitted
          report.
        </p>
      </section>
    );
  }

  return null;
}

function formatConfidence(value: number | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${Math.round(value * 100)}% confidence`
    : "confidence unavailable";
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
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-950">{value}</p>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 break-all font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function ReportLoadError({ error }: { error: Error | null }) {
  const status = error instanceof ReportApiError ? error.status : undefined;
  const needsSignIn = status === 401;
  const notFound = status === 404;

  return (
    <div
      className="rounded-2xl border border-red-200 bg-white p-6"
      role="alert"
    >
      <h1 className="text-xl font-bold text-slate-950">
        {needsSignIn
          ? "Sign in to view this report"
          : notFound
            ? "Report not found"
            : "Could not load this report"}
      </h1>
      <p className="mt-2 leading-6 text-slate-600">
        {needsSignIn
          ? "Your session has ended. Sign in to continue."
          : notFound
            ? "This report may not exist or may not be available to your account."
            : "Check your connection and try again."}
      </p>
      <div className="mt-4 flex flex-wrap gap-4 font-semibold text-teal-900">
        {needsSignIn ? <Link href="/sign-in">Sign in</Link> : null}
        {!needsSignIn && !notFound ? (
          <button
            className="underline"
            onClick={() => window.location.reload()}
            type="button"
          >
            Try again
          </button>
        ) : null}
        <Link href="/dashboard">Back to report history</Link>
      </div>
    </div>
  );
}

function formatCoordinate(value: number | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(6)
    : "Unavailable";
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
