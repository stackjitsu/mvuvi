"use client";
import { useRef, useState, type FormEvent } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import { appendReview, ReviewApiError, type ReviewCommand } from "./review-api";
import {
  reviewControl,
  reviewPanel,
  reviewErrorMessage,
  shapeReviewCommand,
  type ReviewAction,
} from "./reviewer-presentation";
export function ReviewForm({
  reportId,
  revision,
  onSaved,
  onReload,
  disabled = false,
}: {
  reportId: string;
  revision: number;
  onSaved: () => Promise<void>;
  onReload: () => Promise<void>;
  disabled?: boolean;
}) {
  const { t } = useReporterLocale();
  const [label, setLabel] = useState("");
  const [reason, setReason] = useState("");
  const [action, setAction] = useState<ReviewAction>("classification");
  const [preview, setPreview] = useState<ReviewCommand | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  // Keep the same key for an uncertain network retry of this exact preview.
  const pending = useRef<{ body: string; key: string } | null>(null);
  const locked = disabled || blocked || conflict || busy;
  function prepare(event: FormEvent) {
    event.preventDefault();
    if (locked) return;
    const command = shapeReviewCommand(revision, label, action, reason);
    setSaved(false);
    if (!command) {
      setError("Check the classification and reason limits.");
      return;
    }
    setError(null);
    setPreview(command);
  }
  async function confirm() {
    if (!preview || locked) return;
    const body = JSON.stringify(preview);
    if (pending.current?.body !== body)
      pending.current = { body, key: crypto.randomUUID() };
    setBusy(true);
    setError(null);
    try {
      await appendReview(reportId, preview, pending.current.key);
      setBlocked(true); // A persisted/replayed event is not necessarily the current snapshot.
      try {
        await onSaved();
      } catch {
        setError(
          "Review saved, but the current snapshot could not be refreshed. Reload before continuing.",
        );
        return;
      }
      setLabel("");
      setReason("");
      setPreview(null);
      pending.current = null;
      setSaved(true);
      setBlocked(false);
    } catch (e) {
      if (e instanceof ReviewApiError && e.status === 409) {
        setConflict(true);
        setError(
          "This report changed. Your unsent text is preserved. Reload before making another decision.",
        );
      } else {
        if (
          e instanceof ReviewApiError &&
          (e.status === 401 || e.status === 403 || e.status === 404)
        )
          setBlocked(true);
        setError(reviewErrorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }
  async function reload() {
    setBusy(true);
    try {
      await onReload();
      setLabel("");
      setReason("");
      setPreview(null);
      pending.current = null;
      setConflict(false);
      setBlocked(false);
      setError(null);
    } catch (e) {
      setError(reviewErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={reviewPanel} aria-label={t("Record human review")}>
      <h2 className="text-lg font-semibold">{t("Record human review")}</h2>
      <form className="space-y-4" onSubmit={prepare} noValidate>
        <fieldset disabled={locked || !!preview} className="space-y-4">
          <label className="block space-y-2">
            <span className="block font-medium">{t("Action")}</span>
            <select
              className={`${reviewControl} w-full`}
              value={action}
              onChange={(e) => setAction(e.target.value as ReviewAction)}
            >
              <option value="classification">{t("Classification only")}</option>
              <option value="verified">{t("Verify report")}</option>
              <option value="rejected">{t("Reject report")}</option>
            </select>
          </label>
          <div className="space-y-2">
            <label className="block font-medium" htmlFor="human-classification">
              {t("Human classification")}
            </label>
            <textarea
              id="human-classification"
              className={`${reviewControl} w-full`}
              rows={2}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              aria-describedby="classification-help review-form-error"
            />
            <span
              id="classification-help"
              className="block text-sm text-ink-muted"
            >
              {t(
                action === "classification"
                  ? "Required for classification only. 1–200 characters after trimming."
                  : "Optional for a decision. 1–200 characters after trimming.",
              )}
            </span>
          </div>
          {action !== "classification" ? (
            <div className="space-y-2">
              <label className="block font-medium" htmlFor="review-reason">
                {t("Reason")}
              </label>
              <textarea
                id="review-reason"
                className={`${reviewControl} w-full`}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                aria-describedby="reason-help review-form-error"
              />
              <span id="reason-help" className="block text-sm text-ink-muted">
                {t(
                  "Required for verification or rejection. 1–2000 characters after trimming.",
                )}
              </span>
            </div>
          ) : null}
        </fieldset>
        {!preview ? (
          <button
            type="submit"
            className="min-h-11 rounded bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-70"
            disabled={locked}
          >
            {t("Preview review")}
          </button>
        ) : (
          <div className="space-y-3 bg-surface-muted p-4">
            <h3 className="font-semibold">{t("Preview review")}</h3>
            <p>
              {t(
                action === "classification"
                  ? "Classification only"
                  : action === "verified"
                    ? "Verify report"
                    : "Reject report",
              )}
            </p>
            {preview.humanClassification ? (
              <p className="whitespace-pre-wrap break-words">
                {t("Human classification")}: {preview.humanClassification}
              </p>
            ) : null}
            {preview.decision ? (
              <p className="whitespace-pre-wrap break-words">
                {t("Reason")}: {preview.decision.reason}
              </p>
            ) : null}
            <p className="text-sm">
              {t("Revision")}: {preview.expectedRevision} ·{" "}
              {t(
                "This records a human judgment, not cleanup or institutional response.",
              )}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={confirm}
                disabled={locked}
                className="min-h-11 bg-brand px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-70"
              >
                {t(busy ? "Please wait…" : "Confirm review")}
              </button>
              <button
                type="button"
                className={reviewControl}
                disabled={locked}
                onClick={() => {
                  setPreview(null);
                  setError(null);
                }}
              >
                {t("Edit review")}
              </button>
            </div>
          </div>
        )}
      </form>
      <div id="review-form-error">
        {error ? <p role="alert">{t(error)}</p> : null}
      </div>
      {saved ? <p role="status">{t("Review saved.")}</p> : null}
      {conflict || blocked ? (
        <button
          type="button"
          className={reviewControl}
          onClick={reload}
          disabled={busy}
        >
          {t("Reload and discard unsent text")}
        </button>
      ) : null}
    </section>
  );
}
