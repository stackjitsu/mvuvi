"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Site = { id: string; name: string; capabilities: string[] };
type Survey = {
  id: string;
  surveyReference: string;
  sha256: string;
  capturedAt: string | null;
  cameraLatitude: number | null;
  cameraLongitude: number | null;
  observationLatitude: number | null;
  observationLongitude: number | null;
  observationPositionStatus: string;
  observationAccuracyMeters: number | null;
  reviewStatus: string;
  reviewedAt: string | null;
  reviewSummary: string | null;
  createdAt: string;
  uploaderId: string;
  referral: { id: string; status: string } | null;
};

export function EnvironmentalWorkspace() {
  const { t } = useReporterLocale();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState("");
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/v1/ops/sites", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load assigned sites");
        return (await response.json()) as { items: Site[] };
      })
      .then((result) => {
        if (!active) return;
        setSites(result.items);
        setSiteId(result.items[0]?.id ?? "");
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    void fetch(`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`, {
      credentials: "same-origin",
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Could not load environmental records");
        return (await response.json()) as { items: Survey[] };
      })
      .then((result) => {
        if (active) setSurveys(result.items);
      })
      .catch(() => {
        if (active) setNotice(t("Environmental records could not be loaded."));
      });
    return () => {
      active = false;
    };
  }, [siteId, t]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setBusy(true);
    setNotice("");
    try {
      const formElement = event.currentTarget;
      const form = new FormData(formElement);
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
        {
          method: "POST",
          credentials: "same-origin",
          body: form,
        },
      );
      if (!response.ok)
        throw new Error(
          t("Image upload failed; your original file is unchanged."),
        );
      formElement.reset();
      setNotice(t("Original image saved for human review."));
      const refreshed = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
        { credentials: "same-origin" },
      );
      if (refreshed.ok)
        setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Image upload failed; your original file is unchanged."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function prepareReferral(
    surveyId: string,
    recipientCategory: string,
    summary: string,
  ) {
    if (!siteId) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(surveyId)}/referral`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipientCategory, summary }),
        },
      );
      if (!response.ok)
        throw new Error(t("Referral package could not be prepared."));
      setNotice(t("Referral package prepared. No message was sent."));
      const refreshed = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
        { credentials: "same-origin" },
      );
      if (refreshed.ok)
        setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Referral package could not be prepared."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function review(
    surveyId: string,
    decision: "reviewed" | "dismissed",
    summary: string,
  ) {
    if (!siteId) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(surveyId)}/review`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, summary }),
        },
      );
      if (!response.ok) throw new Error(t("Review could not be saved."));
      setNotice(t("Human review saved."));
      const refreshed = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
        { credentials: "same-origin" },
      );
      if (refreshed.ok)
        setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Review could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  const selected = sites.find((site) => site.id === siteId);
  const canUpload =
    selected?.capabilities.includes("environment_operator") ?? false;
  const canReview =
    selected?.capabilities.includes("environment_reviewer") ?? false;

  return (
    <main className="mx-auto max-w-5xl space-y-6 pb-8">
      <header className="rounded-2xl bg-ocean-deep p-6 text-white sm:p-8">
        <p className="text-sm font-semibold text-seafoam">
          {t("Coastal waste workspace")}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          {t("Coastal evidence review")}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80">
          {t(
            "Upload an original coastal image from this device, keep known location details, and have an authorised person review it. No live drone connection is included; preparing a referral does not send it.",
          )}
        </p>
      </header>

      {status === "loading" ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("Loading assigned sites…")}
        </p>
      ) : status === "error" ? (
        <p
          className="rounded-xl border border-danger/40 bg-surface p-5 text-sm text-danger"
          role="alert"
        >
          {t("Assigned sites could not be loaded.")}
        </p>
      ) : sites.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("No environmental sites are assigned to your account.")}
        </p>
      ) : (
        <>
          <label className="block max-w-lg text-sm font-semibold text-ink">
            {t("Assigned site")}
            <select
              className="mt-2 min-h-12 w-full rounded-xl border border-border bg-surface px-3"
              value={siteId}
              onChange={(event) => setSiteId(event.target.value)}
            >
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </label>

          {canUpload && (
            <form
              className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 sm:p-7"
              onSubmit={upload}
            >
              <h2 className="text-xl font-semibold text-ocean-deep sm:col-span-2">
                {t("Import original image")}
              </h2>
              <label className="text-sm font-medium">
                {t("Image file (JPEG, PNG, or WebP; max 10 MiB)")}
                <input
                  className="mt-2 block w-full text-sm"
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                />
              </label>
              <label className="text-sm font-medium">
                {t("Survey reference (optional)")}
                <input
                  className="mt-2 min-h-11 w-full rounded-lg border border-border px-3"
                  name="surveyReference"
                  maxLength={120}
                />
              </label>
              <label className="text-sm font-medium">
                {t("Capture time (optional)")}
                <input
                  className="mt-2 min-h-11 w-full rounded-lg border border-border px-3"
                  name="capturedAt"
                  type="datetime-local"
                />
              </label>
              <fieldset className="grid grid-cols-2 gap-3 sm:col-span-2">
                <legend className="text-sm font-semibold">
                  {t("Camera GPS (not waste location)")}
                </legend>
                <input
                  aria-label={t("Camera latitude")}
                  className="min-h-11 rounded-lg border border-border px-3"
                  name="cameraLatitude"
                  placeholder={t("Camera latitude")}
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                />
                <input
                  aria-label={t("Camera longitude")}
                  className="min-h-11 rounded-lg border border-border px-3"
                  name="cameraLongitude"
                  placeholder={t("Camera longitude")}
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                />
              </fieldset>
              <fieldset className="grid grid-cols-2 gap-3 sm:col-span-2">
                <legend className="text-sm font-semibold">
                  {t("Observed waste position (optional)")}
                </legend>
                <input
                  aria-label={t("Observation latitude")}
                  className="min-h-11 rounded-lg border border-border px-3"
                  name="observationLatitude"
                  placeholder={t("Observation latitude")}
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                />
                <input
                  aria-label={t("Observation longitude")}
                  className="min-h-11 rounded-lg border border-border px-3"
                  name="observationLongitude"
                  placeholder={t("Observation longitude")}
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                />
                <input
                  aria-label={t("Observation accuracy in metres")}
                  className="min-h-11 rounded-lg border border-border px-3"
                  name="observationAccuracyMeters"
                  placeholder={t("Accuracy (m)")}
                  type="number"
                  step="any"
                  min="0"
                />
                <select
                  className="min-h-11 rounded-lg border border-border px-3"
                  name="observationPositionStatus"
                  defaultValue="unknown"
                >
                  <option value="unknown">{t("Unknown")}</option>
                  <option value="estimated">{t("Estimated")}</option>
                  <option value="confirmed">{t("Confirmed")}</option>
                </select>
              </fieldset>
              <button
                className="min-h-12 rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
                disabled={busy}
                type="submit"
              >
                {busy ? t("Saving…") : t("Save original image")}
              </button>
            </form>
          )}

          {notice && (
            <p
              aria-live="polite"
              className="rounded-lg bg-brand-soft p-3 text-sm"
            >
              {notice}
            </p>
          )}
          <section
            className="space-y-3"
            aria-labelledby="environmental-records-heading"
          >
            <h2
              className="text-2xl font-semibold text-ocean-deep"
              id="environmental-records-heading"
            >
              {t("Environmental evidence")}
            </h2>
            {surveys.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                {t("No image evidence has been uploaded for this site.")}
              </p>
            ) : (
              surveys.map((survey) => (
                <SurveyCard
                  key={survey.id}
                  siteId={siteId}
                  survey={survey}
                  canReview={canReview}
                  busy={busy}
                  onReview={review}
                  onPrepareReferral={prepareReferral}
                />
              ))
            )}
          </section>
        </>
      )}
    </main>
  );
}

function SurveyCard({
  siteId,
  survey,
  canReview,
  busy,
  onReview,
  onPrepareReferral,
}: {
  siteId: string;
  survey: Survey;
  canReview: boolean;
  busy: boolean;
  onReview: (
    id: string,
    decision: "reviewed" | "dismissed",
    summary: string,
  ) => void;
  onPrepareReferral: (
    id: string,
    recipientCategory: string,
    summary: string,
  ) => void;
}) {
  const { t } = useReporterLocale();
  const [summary, setSummary] = useState(survey.reviewSummary ?? "");
  const [recipientCategory, setRecipientCategory] = useState("site_partner");
  return (
    <article className="grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:p-5">
      {/* The private route rechecks site capability before serving original bytes. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="aspect-video w-full rounded-xl bg-canvas object-cover sm:aspect-square"
        src={`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(survey.id)}/photo`}
        alt={t("Original uploaded coastal evidence")}
      />
      <div className="min-w-0 space-y-2">
        <h3 className="font-semibold text-ink">{survey.surveyReference}</h3>
        <p className="break-all text-xs text-ink-muted">
          SHA-256: {survey.sha256}
        </p>
        <p className="text-sm text-ink-muted">
          {t("Captured")}:{" "}
          {survey.capturedAt
            ? new Date(survey.capturedAt).toLocaleString()
            : t("Unknown")}
        </p>
        <p className="text-sm text-ink-muted">
          {t("Camera position")}:{" "}
          {survey.cameraLatitude === null
            ? t("Unknown")
            : `${survey.cameraLatitude}, ${survey.cameraLongitude}`}
        </p>
        <p className="text-sm text-ink-muted">
          {t("Waste position")}:{" "}
          {survey.observationLatitude === null
            ? t("Unknown")
            : `${survey.observationLatitude}, ${survey.observationLongitude}`}{" "}
          (
          {t(
            survey.observationPositionStatus === "confirmed"
              ? "Confirmed"
              : survey.observationPositionStatus === "estimated"
                ? "Estimated"
                : "Unknown",
          )}
          )
        </p>
        <p className="text-sm font-medium">
          {t("Review status")}:{" "}
          {t(
            survey.reviewStatus === "pending"
              ? "Pending review"
              : survey.reviewStatus === "reviewed"
                ? "Reviewed"
                : "Dismissed",
          )}
        </p>
        {survey.reviewSummary && (
          <p className="text-sm">{survey.reviewSummary}</p>
        )}
        {survey.referral && (
          <div className="space-y-2 rounded-xl border border-signal/40 bg-sand/50 p-3 text-sm text-ink">
            <p className="font-semibold">
              {t("Referral package prepared — not sent")}
            </p>
            <p>
              {t(
                "Preparing or downloading this package does not contact the selected organisation.",
              )}
            </p>
            <a
              className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-strong"
              href={`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(survey.id)}/referral`}
            >
              {t("Download prepared referral package")}
            </a>
          </div>
        )}
        {canReview &&
          survey.reviewStatus === "reviewed" &&
          !survey.referral && (
            <div className="space-y-2 rounded-xl border border-border bg-canvas p-3">
              <h4 className="font-semibold">{t("Prepare referral package")}</h4>
              <p className="text-sm text-ink-muted">
                {t(
                  "This is a restricted evidence export only; nothing will be sent.",
                )}
              </p>
              <label className="block text-sm font-medium">
                {t("Recipient category")}
                <select
                  className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-2"
                  value={recipientCategory}
                  onChange={(event) => setRecipientCategory(event.target.value)}
                >
                  <option value="site_partner">{t("Site partner")}</option>
                  <option value="local_authority">
                    {t("Local authority")}
                  </option>
                  <option value="environmental_agency">
                    {t("Environmental agency")}
                  </option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                {t("Referral summary")}
                <textarea
                  className="mt-1 min-h-20 w-full rounded-lg border border-border bg-surface p-2"
                  maxLength={2000}
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                />
              </label>
              <button
                className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
                disabled={busy || !summary.trim()}
                onClick={() =>
                  onPrepareReferral(survey.id, recipientCategory, summary)
                }
                type="button"
              >
                {busy ? t("Preparing…") : t("Prepare referral package")}
              </button>
            </div>
          )}
        {canReview && survey.reviewStatus === "pending" && (
          <div className="space-y-2 pt-2">
            <label className="block text-sm font-medium">
              {t("Human review note")}
              <textarea
                className="mt-1 min-h-20 w-full rounded-lg border border-border p-2"
                maxLength={1000}
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
                disabled={busy || !summary.trim()}
                onClick={() => onReview(survey.id, "reviewed", summary)}
                type="button"
              >
                {t("Mark reviewed")}
              </button>
              <button
                className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold disabled:opacity-60"
                disabled={busy || !summary.trim()}
                onClick={() => onReview(survey.id, "dismissed", summary)}
                type="button"
              >
                {t("Dismiss")}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
