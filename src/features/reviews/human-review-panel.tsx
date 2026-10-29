"use client";
import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { formatReportDate } from "@/features/reports/report-presentation";
import { getOwnReview, type ReviewSummary } from "./review-api";
import {
  reviewControl,
  reviewPanel,
  reviewStateMessage,
} from "./reviewer-presentation";
import { ReviewFeedback } from "./review-feedback";
export function ReviewAttribution({
  actor,
  recordedAt,
  revision,
}: {
  actor: { userId: string };
  recordedAt: string;
  revision: number;
}) {
  const { t, locale } = useReporterLocale();
  return (
    <p className="break-all text-sm text-ink-muted">
      {t("Actor")}: {actor.userId} · {formatReportDate(recordedAt, locale)} ·{" "}
      {t("Revision")}: {revision}
    </p>
  );
}
export function HumanReviewPanel({ review }: { review: ReviewSummary }) {
  const { t } = useReporterLocale();
  return (
    <section className={reviewPanel} aria-label={t("Human review")}>
      <h2 className="text-lg font-semibold">{t("Human review")}</h2>
      <p className="font-medium">
        {t(reviewStateMessage(review.state))} · {t("Revision")}:{" "}
        {review.revision}
      </p>
      <div className="space-y-2">
        <h3 className="font-semibold">{t("Human classification")}</h3>
        {review.humanClassification ? (
          <>
            <p className="whitespace-pre-wrap break-words">
              {review.humanClassification.text}
            </p>
            <ReviewAttribution {...review.humanClassification} />
          </>
        ) : (
          <p>{t("No human classification recorded.")}</p>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">{t("Human decision")}</h3>
        {review.decision ? (
          <>
            <p>{t(reviewStateMessage(review.decision.outcome))}</p>
            <p className="whitespace-pre-wrap break-words">
              {review.decision.reason}
            </p>
            <ReviewAttribution {...review.decision} />
            <p className="text-sm">
              {t("Assessed classification revision")}:{" "}
              {review.decision.assessedClassification?.revision ?? "—"}
            </p>
          </>
        ) : (
          <p>{t("No human decision recorded.")}</p>
        )}
      </div>
      {review.classificationChangedAfterDecision ? (
        <p
          role="status"
          className="border-l-4 border-signal bg-surface-muted p-3"
        >
          {t(
            "Classification changed after this decision. The newer classification has not been assessed by that decision.",
          )}
        </p>
      ) : null}
      <p className="text-sm text-ink-muted">
        {t(
          "This records a human judgment, not cleanup or institutional response.",
        )}
      </p>
    </section>
  );
}
export function OwnHumanReview({ reportId }: { reportId: string }) {
  const { t } = useReporterLocale();
  const [review, setReview] = useState<ReviewSummary | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    getOwnReview(reportId)
      .then((value) => {
        if (active) setReview(value);
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [reportId, retry]);
  if (error)
    return (
      <section className={reviewPanel}>
        <h2 className="text-lg font-semibold">{t("Human review")}</h2>
        <ReviewFeedback error={error} />
        <button
          className={reviewControl}
          type="button"
          onClick={() => {
            setError(null);
            setReview(null);
            setRetry((n) => n + 1);
          }}
        >
          {t("Reload review")}
        </button>
      </section>
    );
  return review ? (
    <HumanReviewPanel review={review} />
  ) : (
    <section className={reviewPanel}>
      <h2 className="text-lg font-semibold">{t("Human review")}</h2>
      <p role="status">{t("Loading human review…")}</p>
    </section>
  );
}
