"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  formatCoordinate,
  formatReportDate,
  formatReportStatus,
} from "@/features/reports/report-presentation";
import type { ClassificationSuggestion } from "@/server/application/reports/types";
import {
  getReviewerReport,
  reviewRequest,
  reviewerPath,
  ReviewApiError,
  type ReviewerReport,
  type Page,
  type AiAttempt,
  type ReviewEvent,
} from "./review-api";
import {
  reviewControl,
  reviewPanel,
  reviewStateMessage,
} from "./reviewer-presentation";
import { HumanReviewPanel, ReviewAttribution } from "./human-review-panel";
import { ReviewForm } from "./review-form";
import { ReviewFeedback } from "./review-feedback";
export function ReviewerDetail({ reportId }: { reportId: string }) {
  const { t, locale } = useReporterLocale();
  const [report, setReport] = useState<ReviewerReport | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [retry, setRetry] = useState(0);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [accessLost, setAccessLost] = useState(false);
  useEffect(() => {
    let active = true;
    getReviewerReport(reportId)
      .then((value) => {
        if (active) setReport(value);
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [reportId, retry]);
  function handleAccess(error: unknown) {
    if (
      error instanceof ReviewApiError &&
      (error.status === 401 || error.status === 403)
    )
      setAccessLost(true);
  }
  async function refresh() {
    try {
      const current = await getReviewerReport(reportId);
      setReport(current);
      setHistoryVersion((n) => n + 1);
      setAccessLost(false);
    } catch (e) {
      handleAccess(e);
      throw e;
    }
  }
  if (!report)
    return (
      <article className="space-y-4">
        <h1 className="text-2xl font-semibold">{t("Waste observation")}</h1>
        {error ? (
          <ReviewFeedback
            error={error}
            retry={() => {
              setError(null);
              setRetry((n) => n + 1);
            }}
          />
        ) : (
          <p role="status">{t("Loading report…")}</p>
        )}
      </article>
    );
  return (
    <article className="space-y-6">
      <div>
        <div>
          <h1 className="text-2xl font-semibold">{t("Waste observation")}</h1>
          <p className="mt-1 break-all text-sm tabular-nums text-ink-muted">
            {report.id}
          </p>
          <p className="mt-2 text-sm font-medium">
            {t(reviewStateMessage(report.review.state))}
          </p>
        </div>
      </div>
      {/* One reading path at every width: evidence, AI, current human review, form, history. */}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section
          className={`${reviewPanel} min-w-0 rounded-lg xl:col-span-2`}
          aria-label={t("Immutable evidence")}
        >
          <h2 className="text-lg font-semibold">{t("Immutable evidence")}</h2>
          <div className="min-w-0 xl:grid xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] xl:items-start xl:gap-6">
            <ReviewerPhoto reportId={reportId} onAccessLost={handleAccess} />
            <div className="min-w-0 space-y-4 max-xl:mt-4">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-4 text-sm max-[430px]:grid-cols-1">
                <EvidenceField
                  label={t("Observed")}
                  value={formatReportDate(report.observedAt, locale)}
                />
                <EvidenceField
                  label={t("Submitted")}
                  value={formatReportDate(report.submittedAt, locale)}
                />
                <EvidenceField
                  label={t("Latitude (WGS84)")}
                  value={formatCoordinate(report.location.latitude, locale)}
                />
                <EvidenceField
                  label={t("Longitude (WGS84)")}
                  value={formatCoordinate(report.location.longitude, locale)}
                />
                <EvidenceField
                  label={t("Location source")}
                  value={t(
                    report.location.source === "browser_geolocation"
                      ? "Browser geolocation"
                      : "Manually entered",
                  )}
                />
                {report.location.accuracyMeters !== null ? (
                  <EvidenceField
                    label={t("Approximate GPS accuracy")}
                    value={`±${report.location.accuracyMeters} m`}
                  />
                ) : null}
              </dl>
              {report.description ? (
                <div>
                  <h3 className="font-semibold">{t("Description")}</h3>
                  <p className="mt-2 whitespace-pre-wrap break-words">
                    {report.description}
                  </p>
                </div>
              ) : null}
              {report.correctionOf ? (
                <p className="break-all text-sm">
                  {t(
                    "This is a correction. The original report remains unchanged.",
                  )}{" "}
                  <Link
                    className="underline"
                    href={`/review/${encodeURIComponent(report.correctionOf)}`}
                  >
                    {t("View original report")}
                  </Link>
                </p>
              ) : null}
            </div>
          </div>
        </section>
        <section
          className={`${reviewPanel} min-w-0 rounded-lg xl:col-span-2`}
          aria-label={t("AI attempts")}
        >
          <h2 className="text-lg font-semibold">{t("AI attempts")}</h2>
          <p className="text-sm text-ink-muted">
            {t("AI suggestion only — not a human decision.")}
          </p>
          <p className="font-medium">
            {t("Classification")}:{" "}
            {formatReportStatus(report.classification.status, locale)}
          </p>
          {report.classification.lastError ? (
            <p className="break-words border-l-4 border-signal bg-surface-muted p-3 text-sm">
              {report.classification.lastError.code}:{" "}
              {report.classification.lastError.message}
            </p>
          ) : null}
          <Suggestion suggestion={report.classification.suggestion} />
          <details className="border-t border-border pt-3">
            <summary className="min-h-11 cursor-pointer py-2 font-medium text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              {t("Attempt history")}
            </summary>
            <ReviewCollection
              kind="attempts"
              reportId={reportId}
              onAccessLost={handleAccess}
            />
          </details>
        </section>
        <div className="min-w-0 [&>section]:rounded-lg">
          <HumanReviewPanel review={report.review} />
        </div>
        <div className="min-w-0 [&>section]:rounded-lg">
          <ReviewForm
            reportId={reportId}
            revision={report.review.revision}
            onSaved={refresh}
            onReload={refresh}
            disabled={accessLost}
          />
        </div>
        <section
          className={`${reviewPanel} min-w-0 rounded-lg xl:col-span-2`}
          aria-label={t("Review history")}
        >
          <h2 className="text-lg font-semibold">{t("Review history")}</h2>
          <ReviewCollection
            key={historyVersion}
            kind="events"
            reportId={reportId}
            onAccessLost={handleAccess}
          />
        </section>
      </div>
    </article>
  );
}
function EvidenceField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words font-medium tabular-nums">{value}</dd>
    </div>
  );
}
function ReviewerPhoto({
  reportId,
  onAccessLost,
}: {
  reportId: string;
  onAccessLost: (e: unknown) => void;
}) {
  const { t } = useReporterLocale();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    fetch(`${reviewerPath(reportId)}/photo`, {
      cache: "no-store",
      credentials: "same-origin",
    })
      .then(async (response) => {
        if (!response.ok)
          throw new ReviewApiError(response.status, "PHOTO_UNAVAILABLE");
        if (!response.headers.get("Content-Type")?.startsWith("image/"))
          throw new Error("Invalid photo");
        return response.blob();
      })
      .then((blob) => {
        if (active) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e);
          onAccessLost(e);
        }
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // Callback only signals access revocation; report identity owns this request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId]);
  if (error) return <ReviewFeedback error={error} />;
  if (!url)
    return (
      <p className="bg-surface-muted p-4" role="status">
        {t("Loading private photo…")}
      </p>
    );
  return (
    // Private authorized blob URL must not pass through a public image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={t("Photo attached to this private waste report")}
      src={url}
      className="max-h-[28rem] w-full rounded bg-surface-muted object-contain"
    />
  );
}
function Suggestion({
  suggestion,
}: {
  suggestion: ClassificationSuggestion | null;
}) {
  const { t } = useReporterLocale();
  if (!suggestion) return <p>{t("No AI suggestion available.")}</p>;
  return (
    <div className="space-y-2 break-words text-sm">
      <p>
        {t("Outcome")}: {suggestion.outcome}
      </p>
      <ul>
        {suggestion.labels.map((label, index) => (
          <li key={index}>
            {label.label} · {label.score} · {label.scoreSemantics} ·{" "}
            {label.detectionCount}
          </li>
        ))}
      </ul>
      <p>
        {t("Model ID")}: {suggestion.model.id} · {suggestion.model.name} ·{" "}
        {suggestion.model.version}
      </p>
      <p>
        {suggestion.contractVersion} · {suggestion.processedAt} ·{" "}
        {suggestion.durationMs} ms
      </p>
    </div>
  );
}
function ReviewCollection({
  kind,
  reportId,
  onAccessLost,
}: {
  kind: "events" | "attempts";
  reportId: string;
  onAccessLost: (e: unknown) => void;
}) {
  const { t, locale } = useReporterLocale();
  const [items, setItems] = useState<Array<ReviewEvent | AiAttempt>>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  async function load(cursor?: string) {
    setLoading(true);
    setError(null);
    try {
      const page = await reviewRequest<Page<ReviewEvent | AiAttempt>>(
        `${reviewerPath(reportId)}/${kind}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      setItems((previous) =>
        cursor ? [...previous, ...page.items] : page.items,
      );
      setNext(page.nextCursor);
    } catch (e) {
      setError(e);
      onAccessLost(e);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    reviewRequest<Page<ReviewEvent | AiAttempt>>(
      `${reviewerPath(reportId)}/${kind}`,
    )
      .then((page) => {
        if (active) {
          setItems(page.items);
          setNext(page.nextCursor);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e);
          onAccessLost(e);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, reportId]);
  return (
    <div className="space-y-4">
      <ol className="space-y-4">
        {items.map((item) =>
          "revision" in item ? (
            <li key={item.id} className="space-y-2 border-t border-border pt-3">
              <ReviewAttribution {...item} />
              {item.humanClassification ? (
                <p className="whitespace-pre-wrap break-words">
                  {t("Human classification")}: {item.humanClassification.text}
                </p>
              ) : null}
              {item.decision ? (
                <>
                  <p>{t(reviewStateMessage(item.decision.outcome))}</p>
                  <p className="whitespace-pre-wrap break-words">
                    {item.decision.reason}
                  </p>
                  <p className="text-sm">
                    {t("Assessed classification revision")}:{" "}
                    {item.decision.assessedClassification?.revision ?? "—"}
                  </p>
                </>
              ) : null}
            </li>
          ) : (
            <li
              key={item.attemptNumber}
              className="space-y-2 border-t border-border pt-3 text-sm"
            >
              <p className="font-semibold">
                {t("Attempt")} {item.attemptNumber} ·{" "}
                {item.outcome ?? t("In progress or interrupted")}
              </p>
              <p>
                {formatReportDate(item.startedAt, locale)} —{" "}
                {item.finishedAt
                  ? formatReportDate(item.finishedAt, locale)
                  : "—"}
              </p>
              {item.error ? (
                <p className="break-words">
                  {item.error.code}: {item.error.message}
                </p>
              ) : null}
              <p className="break-words">
                {item.model?.id ?? "—"} · {item.model?.version ?? "—"} ·{" "}
                {item.contractVersion ?? "—"} · {item.durationMs ?? "—"} ms
              </p>
              <Suggestion suggestion={item.suggestion} />
            </li>
          ),
        )}
      </ol>
      {loading ? <p role="status">{t("Please wait…")}</p> : null}
      {error ? (
        <ReviewFeedback
          error={error}
          retry={() => load(items.length ? (next ?? undefined) : undefined)}
        />
      ) : !loading && !items.length ? (
        <p>
          {t(
            kind === "events"
              ? "No review events."
              : "No AI attempts recorded.",
          )}
        </p>
      ) : null}
      {next && !error ? (
        <button
          type="button"
          className={reviewControl}
          disabled={loading}
          onClick={() => load(next)}
        >
          {t(kind === "events" ? "More history" : "More AI attempts")}
        </button>
      ) : null}
    </div>
  );
}
