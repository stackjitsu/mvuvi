"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  getReport,
  ReportApiError,
  type ReportRecord,
} from "@/features/reports/report-api";
import {
  formatPredictionLabel,
  formatPredictionScore,
  formatReportDate,
  formatSuggestionOutcome,
} from "@/features/reports/report-presentation";
import { newUuidV4 } from "@/features/reports/report-draft-storage";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { ReviewerApiError, submitReview } from "./reviewer-api";

const inputClassName =
  "min-h-12 w-full rounded border border-border bg-surface px-4 py-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const labelClassName = "block space-y-2 text-sm font-semibold text-slate-900";

export function ReviewerReportDetail({ reportId }: { reportId: string }) {
  const { t, locale } = useReporterLocale();
  const [report, setReport] = useState<ReportRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [decision, setDecision] = useState<"verified" | "rejected" | "">("");
  const [humanClassification, setHumanClassification] = useState("");
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const idempotencyKey = useRef(newUuidV4());

  useEffect(() => {
    let active = true;
    getReport(reportId)
      .then((value) => {
        if (active) setReport(value);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof ReportApiError && error.status === 401
              ? t("Your session has ended. Sign in again to continue.")
              : t("We could not load this report. Please try again."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reportId, t]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(false);
    const errors: Record<string, string[]> = {};
    if (decision !== "verified" && decision !== "rejected") {
      errors.decision = [t("Choose verified or rejected.")];
    }
    if (reason.trim().length < 3) {
      errors.reason = [t("Decision reason must be at least 3 characters.")];
    }
    if ([...reason.trim()].length > 1_000) {
      errors.reason = [t("Decision reason must be at most 1,000 characters.")];
    }
    if ([...humanClassification.trim()].length > 200) {
      errors.humanClassification = [
        t("Classification must be at most 200 characters."),
      ];
    }
    if (Object.keys(errors).length > 0 || decision === "") {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    try {
      const updated = await submitReview({
        reportId,
        decision,
        humanClassification: humanClassification.trim() || undefined,
        reason: reason.trim(),
        idempotencyKey: idempotencyKey.current,
      });
      setReport(updated);
      setDecision("");
      setHumanClassification("");
      setReason("");
      setSaved(true);
      idempotencyKey.current = newUuidV4();
    } catch (error) {
      if (error instanceof ReviewerApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.message);
      } else {
        setFormError(
          t("We could not save the decision. Check the fields and try again."),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="text-[var(--color-ink-muted)]" role="status">
        {t("Loading report…")}
      </p>
    );
  }
  if (loadError || !report) {
    return (
      <div>
        <p className="text-sm font-medium text-red-800" role="alert">
          {loadError ?? t("We could not load this report. Please try again.")}
        </p>
        <BackToQueue />
      </div>
    );
  }

  const suggestion = report.classification?.suggestion;
  return (
    <article className="space-y-8">
      <div>
        <BackToQueue />
        <p className="mt-6 text-sm font-medium text-[var(--color-ink-muted)]">
          {t("Human verification")}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          {t("Review waste report")}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          {t("Submitted {date}", {
            date: formatReportDate(report.submittedAt, locale),
          })}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="evidence-heading" className="space-y-4">
          <h2 className="text-lg font-semibold text-ink" id="evidence-heading">
            {t("Report evidence")}
          </h2>
          {report.photo?.href ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={t("Photo attached to this private waste report")}
              className="max-h-[32rem] w-full rounded border border-border bg-slate-100 object-contain"
              src={report.photo.href}
            />
          ) : null}
          <dl className="grid gap-4 border border-border bg-surface p-5 sm:grid-cols-2">
            <Detail label={t("Observed")}>
              {formatReportDate(report.observedAt, locale)}
            </Detail>
            <Detail label={t("Location")}>
              {report.location?.latitude?.toFixed(6)},{" "}
              {report.location?.longitude?.toFixed(6)}
              {report.location?.source === "browser_geolocation" &&
              report.location.accuracyMeters !== null &&
              report.location.accuracyMeters !== undefined ? (
                <span className="block text-xs text-[var(--color-ink-muted)]">
                  {t("GPS accuracy")}: ±
                  {report.location.accuracyMeters.toFixed(1)} m
                </span>
              ) : null}
            </Detail>
            <Detail label={t("Description")}>
              {report.description ?? t("No description provided.")}
            </Detail>
          </dl>

          <div className="border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold text-ink">
              {t("AI suggestion")}
            </h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              {t("The model output is a suggestion, not verification.")}
            </p>
            <p className="mt-3 text-sm font-semibold text-ink">
              {t("Outcome")}:{" "}
              {formatSuggestionOutcome(suggestion?.outcome, locale)}
            </p>
            {suggestion?.labels?.length ? (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {suggestion.labels.map((label, index) => (
                  <li key={`${label.label ?? "label"}-${index}`}>
                    {formatPredictionLabel(label.label, locale)}
                    {typeof label.score === "number"
                      ? ` · ${formatPredictionScore(label.score, locale)}`
                      : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                {t("No model labels are available.")}
              </p>
            )}
            {suggestion?.model?.name ? (
              <p className="mt-3 text-xs text-[var(--color-ink-muted)]">
                {suggestion.model.name}
                {suggestion.model.version
                  ? ` · ${suggestion.model.version}`
                  : ""}
              </p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="decision-heading" className="space-y-4">
          <h2 className="text-lg font-semibold text-ink" id="decision-heading">
            {t("Human decision")}
          </h2>
          <CurrentReview report={report} />
          <form
            className="space-y-5 border border-border bg-surface p-5"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <fieldset>
              <legend className="text-sm font-semibold text-slate-900">
                {t("Decision")}
              </legend>
              <div className="mt-2 grid gap-2">
                {(["verified", "rejected"] as const).map((option) => (
                  <label
                    className="flex min-h-11 items-center gap-3 rounded border border-border px-4 py-2"
                    key={option}
                  >
                    <input
                      checked={decision === option}
                      className="size-5 accent-teal-800"
                      name="decision"
                      onChange={() => setDecision(option)}
                      type="radio"
                      value={option}
                    />
                    <span className="font-semibold text-ink">
                      {decisionLabel(option, t)}
                    </span>
                  </label>
                ))}
              </div>
              {fieldErrors.decision?.[0] ? (
                <p
                  className="mt-1 text-sm font-medium text-red-800"
                  role="alert"
                >
                  {fieldErrors.decision[0]}
                </p>
              ) : null}
            </fieldset>

            <div>
              <label className={labelClassName} htmlFor="review-classification">
                {t("Human classification")}{" "}
                <span className="font-normal text-slate-500">
                  {t("(optional)")}
                </span>
                <input
                  className={inputClassName}
                  id="review-classification"
                  maxLength={200}
                  onChange={(event) =>
                    setHumanClassification(event.currentTarget.value)
                  }
                  type="text"
                  value={humanClassification}
                />
              </label>
              {fieldErrors.humanClassification?.[0] ? (
                <p
                  className="mt-1 text-sm font-medium text-red-800"
                  role="alert"
                >
                  {fieldErrors.humanClassification[0]}
                </p>
              ) : null}
            </div>

            <div>
              <label className={labelClassName} htmlFor="review-reason">
                {t("Reason")}
                <textarea
                  className={`${inputClassName} min-h-28 resize-y`}
                  id="review-reason"
                  maxLength={1_000}
                  onChange={(event) => setReason(event.currentTarget.value)}
                  required
                  rows={4}
                  value={reason}
                />
              </label>
              {fieldErrors.reason?.[0] ? (
                <p
                  className="mt-1 text-sm font-medium text-red-800"
                  role="alert"
                >
                  {fieldErrors.reason[0]}
                </p>
              ) : null}
            </div>

            {formError ? (
              <p className="text-sm font-medium text-red-800" role="alert">
                {formError}
              </p>
            ) : null}
            {saved ? (
              <p className="text-sm font-medium text-emerald-800" role="status">
                {t("Decision saved.")}
              </p>
            ) : null}

            <button
              className="min-h-12 w-full rounded-md bg-[var(--color-brand)] px-5 py-3 font-semibold text-white hover:bg-[var(--color-brand-strong)] disabled:opacity-60"
              disabled={submitting}
              type="submit"
            >
              {submitting ? t("Saving decision…") : t("Record decision")}
            </button>
          </form>
        </section>
      </div>
    </article>
  );
}

function BackToQueue() {
  const { t } = useReporterLocale();
  return (
    <Link
      className="text-sm font-semibold text-[var(--color-brand)] underline"
      href="/reviewer"
    >
      {t("Back to review queue")}
    </Link>
  );
}

function CurrentReview({ report }: { report: ReportRecord }) {
  const { t, locale } = useReporterLocale();
  const review = report.review;
  if (!review?.current) {
    return (
      <p className="border border-dashed border-border bg-surface p-4 text-sm text-[var(--color-ink-muted)]">
        {t("No human decision yet.")}
      </p>
    );
  }
  return (
    <div className="border border-border bg-[var(--color-surface-muted)] p-4 text-sm">
      <p className="font-semibold text-ink">
        {t("Current decision")}: {decisionLabel(review.current.decision, t)}
      </p>
      {review.current.humanClassification ? (
        <p className="mt-2 text-slate-700">
          {t("Human classification")}: {review.current.humanClassification}
        </p>
      ) : null}
      <p className="mt-2 leading-6 text-slate-700">{review.current.reason}</p>
      <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
        {formatReportDate(review.current.createdAt, locale)}
      </p>
    </div>
  );
}

function Detail({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
        {label}
      </dt>
      <dd className="mt-1 leading-6 text-slate-800">{children}</dd>
    </div>
  );
}

function decisionLabel(
  decision: "verified" | "rejected" | undefined,
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  if (decision === "verified") return t("Verified");
  if (decision === "rejected") return t("Rejected");
  return t("Not reviewed");
}
