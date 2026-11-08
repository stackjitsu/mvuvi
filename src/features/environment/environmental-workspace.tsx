"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Field as InfoField,
  FieldList,
  RecordPlate,
  StatusLine,
} from "@/components/record-ui";
import { SiteHeader } from "@/components/site-header";
import {
  nextReferralStatus,
  referralActions,
  type ReferralAction,
  type ReferralStatus,
} from "@/server/application/ops/referral-status";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { SurveyAnalysisPanel, type SurveyAnalysis } from "./survey-analysis";
import { BinTelemetryPanel } from "./bin-telemetry-panel";
import { RecordLookup, type LookupStatus } from "@/features/bmu/record-lookup";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

type Site = { id: string; name: string; capabilities: string[] };
type Survey = {
  id: string;
  /** Official number, e.g. ENV-2026-00004. */
  officialNumber: string;
  /** Reference typed by the operator, if any; internal ids are never sent. */
  fieldReference: string | null;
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
  analyses?: SurveyAnalysis[];
  referral: {
    id: string;
    /** Official number, e.g. REF-2026-00002. */
    officialNumber: string;
    status: string;
    recipientCategory: string;
    summary: string;
    createdAt: string;
  } | null;
};

export function EnvironmentalWorkspace() {
  const { locale, t } = useReporterLocale();
  const [selectedSurveyId, setSelectedSurveyId] = useState("");
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState("");
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loadedSurveySiteId, setLoadedSurveySiteId] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<
    "intake" | "review" | "records" | "operations" | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [uploadUncertain, setUploadUncertain] = useState(false);
  const uploadAttempt = useRef<{ key: string; form: FormData } | null>(null);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>("idle");
  const [lookupNumber, setLookupNumber] = useState("");
  const [lookupSurvey, setLookupSurvey] = useState<Survey | null>(null);
  const lookupRequest = useRef(0);

  // Site-scoped lookup by ENV-/REF- number; other sites read as not found.
  async function lookup(value: string) {
    if (!siteId) return;
    const request = ++lookupRequest.current;
    setLookupNumber(value);
    setLookupStatus("searching");
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys?${new URLSearchParams({ number: value })}`,
        { credentials: "same-origin", cache: "no-store" },
      );
      if (!response.ok) throw new Error("Lookup unavailable");
      const result = (await response.json()) as { items: Survey[] };
      if (request !== lookupRequest.current) return;
      setLookupSurvey(result.items[0] ?? null);
      setLookupStatus(result.items[0] ? "found" : "not_found");
    } catch {
      if (request === lookupRequest.current) {
        setLookupSurvey(null);
        setLookupStatus("error");
      }
    }
  }

  function clearLookup() {
    lookupRequest.current++;
    setLookupNumber("");
    setLookupSurvey(null);
    setLookupStatus("idle");
  }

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
        if (active) {
          setSurveys(result.items);
          setLoadedSurveySiteId(siteId);
        }
      })
      .catch(() => {
        if (active) {
          setSurveys([]);
          setLoadedSurveySiteId(siteId);
          setNotice(t("Environmental records could not be loaded."));
          setNoticeError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [siteId, t]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setSelectedPhoto(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setBusy(true);
    setNotice("");
    setNoticeError(false);
    const formElement = event.currentTarget;
    const attempt = uploadAttempt.current ?? {
      key: crypto.randomUUID(),
      form: new FormData(formElement),
    };
    if (selectedPhoto) attempt.form.set("photo", selectedPhoto);
    if (!selectedPhoto) {
      setBusy(false);
      setNoticeError(true);
      setNotice(t("Choose an image or use the camera before saving."));
      return;
    }
    uploadAttempt.current = attempt;
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Idempotency-Key": attempt.key },
          body: attempt.form,
        },
      );
      if (!response.ok) {
        const message = await apiMessage(
          response,
          t("Image upload was not confirmed."),
        );
        if (response.status >= 500 || response.status === 429)
          setUploadUncertain(true);
        else {
          uploadAttempt.current = null;
          setUploadUncertain(false);
        }
        throw new Error(message);
      }
      const saved = (await response.json().catch(() => null)) as {
        officialNumber?: string;
      } | null;
      if (!saved?.officialNumber) {
        setUploadUncertain(true);
        throw new Error(
          t(
            "The server response could not be read. Retry the same upload to confirm its saved reference.",
          ),
        );
      }
      uploadAttempt.current = null;
      setUploadUncertain(false);
      setNoticeError(false);
      formElement.reset();
      setSelectedPhoto(null);
      setPreviewUrl(null);
      setView(canReview ? "review" : "records");
      setNotice(
        t("Image saved on the server as {reference}; awaiting human review.", {
          reference: saved.officialNumber,
        }),
      );
      try {
        const refreshed = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
          { credentials: "same-origin" },
        );
        if (refreshed.ok)
          setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
      } catch {
        // The confirmed save remains successful if a subsequent list refresh fails.
      }
    } catch (cause) {
      if (
        cause instanceof TypeError ||
        (cause instanceof Error &&
          /fetch|network|load failed/i.test(cause.message))
      )
        setUploadUncertain(true);
      setNoticeError(true);
      setNotice(
        uploadAttempt.current
          ? t(
              "Connection lost before confirmation. Your original file and details are held; retry the same upload safely.",
            )
          : cause instanceof Error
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
    setNoticeError(false);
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
      setNoticeError(false);
      void fetch(`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`, {
        credentials: "same-origin",
      })
        .then(async (refreshed) => {
          if (refreshed.ok)
            setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
        })
        .catch(() => undefined);
    } catch (cause) {
      setNoticeError(true);
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Referral package could not be prepared."),
      );
    } finally {
      setBusy(false);
    }
  }

  // Records an operator-reported handoff step (sent, acknowledged, actioned,
  // returned). Mvuvi itself never sends the referral.
  async function recordReferralStep(
    surveyId: string,
    action: ReferralAction,
    note: string,
  ) {
    if (!siteId) return;
    setBusy(true);
    setNotice("");
    setNoticeError(false);
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(surveyId)}/referral/events`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, note }),
        },
      );
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          body?.error?.message ?? t("The referral step could not be saved."),
        );
      }
      setNotice(t("Referral step saved."));
      const refreshed = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`,
        { credentials: "same-origin" },
      );
      if (refreshed.ok)
        setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
    } catch (cause) {
      setNoticeError(true);
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("The referral step could not be saved."),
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
    setNoticeError(false);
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
      setNoticeError(false);
      void fetch(`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys`, {
        credentials: "same-origin",
      })
        .then(async (refreshed) => {
          if (refreshed.ok)
            setSurveys(((await refreshed.json()) as { items: Survey[] }).items);
        })
        .catch(() => undefined);
    } catch (cause) {
      setNoticeError(true);
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Review could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  const loadingSurveys = Boolean(siteId && loadedSurveySiteId !== siteId);
  const selected = sites.find((site) => site.id === siteId);
  const canUpload =
    selected?.capabilities.includes("environment_operator") ?? false;
  const canReview =
    selected?.capabilities.includes("environment_reviewer") ?? false;
  const activeView =
    view === "intake" && !canUpload
      ? canReview
        ? "review"
        : "records"
      : view === "review" && !canReview
        ? canUpload
          ? "intake"
          : "records"
        : (view ?? (canUpload ? "intake" : canReview ? "review" : "records"));

  const pendingSurveys = surveys.filter(
    (item) => item.reviewStatus === "pending",
  );
  const reviewTarget =
    pendingSurveys.find((item) => item.id === selectedSurveyId) ??
    pendingSurveys[0];
  const role =
    canUpload && canReview
      ? t("Operator and reviewer")
      : canReview
        ? t("Reviewer")
        : canUpload
          ? t("Operator")
          : null;

  return (
    <main className="mx-auto max-w-7xl space-y-5 pb-10">
      <SiteHeader
        workspace={t("Coastal waste workspace")}
        role={role}
        siteName={selected?.name ?? t("Environmental evidence")}
        purpose={t(
          "Review the original image, preserve unknown location details, and record human decisions. No live drone connection is included; preparing a referral does not send it.",
        )}
        metrics={
          selected && !loadingSurveys
            ? [
                {
                  label: t("observations waiting for review"),
                  value: pendingSurveys.length.toLocaleString(locale),
                  emphasis: true,
                },
                {
                  label: t("reviewed"),
                  value: surveys
                    .filter((item) => item.reviewStatus === "reviewed")
                    .length.toLocaleString(locale),
                },
                {
                  label: t("referrals prepared"),
                  value: surveys
                    .filter((item) => item.referral)
                    .length.toLocaleString(locale),
                },
              ]
            : []
        }
        siteSelect={
          sites.length > 1 ? (
            <label className="block text-sm font-medium text-ink">
              {t("Assigned site")}
              <select
                className="mt-1 min-h-12 w-full rounded-lg border border-input bg-surface px-3 text-base text-ink"
                value={siteId}
                disabled={busy || uploadUncertain}
                onChange={(event) => {
                  setSiteId(event.target.value);
                  clearLookup();
                }}
              >
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
      />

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
          <nav
            aria-label={t("Environmental evidence views")}
            className="flex flex-wrap gap-2 border-b border-border pb-3"
          >
            {canUpload && (
              <button
                aria-pressed={activeView === "intake"}
                className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${activeView === "intake" ? "bg-brand text-white" : "border border-border bg-surface text-ink-muted hover:bg-surface-muted"}`}
                onClick={() => setView("intake")}
                type="button"
              >
                {t("Import original image")}
              </button>
            )}
            {canReview && (
              <button
                aria-pressed={activeView === "review"}
                className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${activeView === "review" ? "bg-brand text-white" : "border border-border bg-surface text-ink-muted hover:bg-surface-muted"}`}
                onClick={() => setView("review")}
                type="button"
              >
                {t("Review evidence")}
              </button>
            )}
            <button
              aria-pressed={activeView === "records"}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${activeView === "records" ? "bg-brand text-white" : "border border-border bg-surface text-ink-muted hover:bg-surface-muted"}`}
              onClick={() => setView("records")}
              type="button"
            >
              {t("Evidence records")}
            </button>
            <button
              aria-pressed={activeView === "operations"}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${activeView === "operations" ? "bg-brand text-white" : "border border-border bg-surface text-ink-muted hover:bg-surface-muted"}`}
              onClick={() => setView("operations")}
              type="button"
            >
              {t("Site operations")}
            </button>
          </nav>

          {canUpload && (
            <form
              className="space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-6"
              hidden={activeView !== "intake"}
              id="image-intake"
              onSubmit={upload}
            >
              <div>
                <h2 className="text-xl font-semibold text-ocean-deep">
                  {t("Import original image")}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {t(
                    "Manual image import completes this workflow without GPS, AI or a drone service. Unknown location stays unknown; a human reviewer still decides.",
                  )}
                </p>
              </div>
              <fieldset
                disabled={busy || uploadUncertain}
                className="space-y-4 border-0 p-0"
              >
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(14rem,0.9fr)] sm:items-start">
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-canvas">
                    {previewUrl ? (
                      <Image
                        alt={t(
                          "Preview of the selected coastal evidence image",
                        )}
                        className="object-contain"
                        fill
                        sizes="(max-width: 640px) 100vw, 55vw"
                        src={previewUrl}
                        unoptimized
                      />
                    ) : (
                      <p className="max-w-xs px-6 text-center text-sm text-ink-muted">
                        {t(
                          "Choose a coastal evidence image to preview it here.",
                        )}
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl border border-border bg-canvas p-4 text-sm">
                    <label
                      className="font-semibold"
                      htmlFor="environment-photo"
                    >
                      {t("Image file (JPEG, PNG, or WebP; max 10 MiB)")}
                    </label>
                    <input
                      className="mt-3 block min-h-12 w-full cursor-pointer rounded-lg border border-border bg-surface p-2 text-sm"
                      id="environment-photo"
                      name="photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={selectImage}
                      required={!selectedPhoto}
                    />
                    <div className="mt-3">
                      <button
                        className="min-h-11 rounded-lg border border-border bg-surface px-4 font-semibold text-brand-strong hover:bg-surface-muted"
                        onClick={() => cameraInput.current?.click()}
                        type="button"
                      >
                        {t("Open camera")}
                      </button>
                      <input
                        aria-hidden="true"
                        className="sr-only"
                        ref={cameraInput}
                        tabIndex={-1}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        onChange={selectImage}
                      />
                      <span className="mt-2 block text-xs leading-5 text-ink-muted">
                        {t(
                          "On supported phones, this asks for the rear camera. The original image is kept unchanged.",
                        )}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-ink-muted">
                      {t(
                        "The original file is stored privately. This preview does not change or enhance the image.",
                      )}
                    </p>
                  </div>
                </div>
                <details className="rounded-lg border border-border px-4">
                  <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-ocean-deep">
                    {t("Add known time, location, and reference (optional)")}
                  </summary>
                  <div className="grid gap-4 border-t border-border py-4 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      {t("Survey reference (optional)")}
                      <input
                        className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface px-3"
                        name="surveyReference"
                        maxLength={120}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      {t("Capture time (optional)")}
                      <input
                        className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface px-3"
                        name="capturedAt"
                        type="datetime-local"
                      />
                    </label>
                    <fieldset className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 sm:col-span-2">
                      <legend className="px-1 text-sm font-semibold">
                        {t("Camera GPS (not waste location)")}
                      </legend>
                      <input
                        aria-label={t("Camera latitude")}
                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                        name="cameraLatitude"
                        placeholder={t("Camera latitude")}
                        type="number"
                        step="any"
                        min="-90"
                        max="90"
                      />
                      <input
                        aria-label={t("Camera longitude")}
                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                        name="cameraLongitude"
                        placeholder={t("Camera longitude")}
                        type="number"
                        step="any"
                        min="-180"
                        max="180"
                      />
                    </fieldset>
                    <fieldset className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 sm:col-span-2">
                      <legend className="px-1 text-sm font-semibold">
                        {t("Observed waste position (optional)")}
                      </legend>
                      <input
                        aria-label={t("Observation latitude")}
                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                        name="observationLatitude"
                        placeholder={t("Observation latitude")}
                        type="number"
                        step="any"
                        min="-90"
                        max="90"
                      />
                      <input
                        aria-label={t("Observation longitude")}
                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                        name="observationLongitude"
                        placeholder={t("Observation longitude")}
                        type="number"
                        step="any"
                        min="-180"
                        max="180"
                      />
                      <input
                        aria-label={t("Observation accuracy in metres")}
                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                        name="observationAccuracyMeters"
                        placeholder={t("Accuracy (m)")}
                        type="number"
                        step="any"
                        min="0"
                      />
                      <select
                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                        name="observationPositionStatus"
                        defaultValue="unknown"
                      >
                        <option value="unknown">{t("Unknown")}</option>
                        <option value="estimated">{t("Estimated")}</option>
                        <option value="confirmed">{t("Confirmed")}</option>
                      </select>
                    </fieldset>
                  </div>
                </details>
              </fieldset>
              <button
                className="min-h-12 w-full rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60 sm:w-auto"
                disabled={busy}
                type="submit"
              >
                {busy
                  ? t("Saving…")
                  : uploadUncertain
                    ? t("Retry same upload")
                    : t("Save original image")}
              </button>
            </form>
          )}

          {notice && (
            <p
              aria-live={noticeError ? "assertive" : "polite"}
              className={`rounded-lg p-3 text-sm ${noticeError ? "border border-danger/40 bg-surface text-danger" : "bg-brand-soft"}`}
              role={noticeError ? "alert" : "status"}
            >
              {notice}
            </p>
          )}
          <section
            aria-labelledby="environmental-review-heading"
            className="space-y-4"
            hidden={activeView !== "review"}
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  className="text-xl font-semibold text-ocean-deep"
                  id="environmental-review-heading"
                >
                  {t("Review evidence")}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {t(
                    "Human reviewers make the decision from the original image and known context.",
                  )}
                </p>
              </div>
            </div>
            {loadingSurveys ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                {t("Loading environmental records…")}
              </p>
            ) : pendingSurveys.length === 0 || !reviewTarget ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                {t("No records are waiting for review.")}
              </p>
            ) : (
              <div className="grid items-start gap-4 lg:grid-cols-[minmax(14rem,0.6fr)_minmax(0,2fr)]">
                <ol
                  aria-label={t("Pending review")}
                  className="space-y-2 lg:sticky lg:top-6"
                >
                  {pendingSurveys.map((survey) => {
                    const isSelected = survey.id === reviewTarget.id;
                    const analysed = Boolean(survey.analyses?.[0]);
                    return (
                      <li key={survey.id}>
                        <button
                          aria-pressed={isSelected}
                          className={`block w-full rounded-lg border p-3 text-left ${isSelected ? "border-ink bg-surface ring-2 ring-ink" : "border-border bg-surface hover:border-ink"}`}
                          onClick={() => setSelectedSurveyId(survey.id)}
                          type="button"
                        >
                          <RecordPlate
                            label={t("Observation number")}
                            number={survey.officialNumber}
                            size="sm"
                          />
                          {survey.fieldReference && (
                            <span className="mt-2 block break-words text-sm text-ink">
                              {survey.fieldReference}
                            </span>
                          )}
                          <span className="mt-2 block text-sm text-ink-muted">
                            {survey.capturedAt
                              ? new Date(survey.capturedAt).toLocaleDateString(
                                  locale === "sw" ? "sw-KE" : "en-KE",
                                )
                              : t("Capture time unknown")}
                          </span>
                          <span className="block text-sm text-ink-muted">
                            {analysed
                              ? t("Model suggestion available")
                              : t("Not analysed")}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <SurveyCard
                  key={reviewTarget.id}
                  siteId={siteId}
                  survey={reviewTarget}
                  canReview={canReview}
                  busy={busy}
                  onReview={review}
                  onPrepareReferral={prepareReferral}
                  onReferralStep={recordReferralStep}
                />
              </div>
            )}
          </section>

          <section
            aria-labelledby="environmental-records-heading"
            className="space-y-3"
            hidden={activeView !== "records"}
          >
            <div>
              <h2
                className="text-xl font-semibold text-ocean-deep"
                id="environmental-records-heading"
              >
                {t("Evidence records")}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {t(
                  "Original images, saved review decisions and referral preparation remain separate records.",
                )}
              </p>
            </div>
            <RecordLookup
              accepts={(parsed) => parsed.kind !== "landing"}
              id="observation-lookup"
              invalidMessage={t(
                "Enter an observation number such as ENV-2026-00004, a referral number such as REF-2026-00002, or just 4.",
              )}
              label={t(
                "Observation or referral number, for example ENV-2026-00004 or REF-2026-00002",
              )}
              onClear={clearLookup}
              onSearch={(value) => void lookup(value)}
              searchedNumber={lookupNumber}
              status={lookupStatus}
            >
              {lookupSurvey && (
                <SurveyCard
                  key={`lookup-${lookupSurvey.id}`}
                  siteId={siteId}
                  survey={
                    // Prefer the refreshed list copy after a review action.
                    surveys.find((item) => item.id === lookupSurvey.id) ??
                    lookupSurvey
                  }
                  canReview={canReview}
                  busy={busy}
                  onReview={review}
                  onPrepareReferral={prepareReferral}
                  onReferralStep={recordReferralStep}
                />
              )}
            </RecordLookup>
            {loadingSurveys ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                {t("Loading environmental records…")}
              </p>
            ) : surveys.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                {t("No environmental records are available for this site yet.")}
              </p>
            ) : (
              (["pending", "reviewed", "dismissed"] as const).map(
                (reviewStatus) => {
                  const items = surveys.filter(
                    (survey) => survey.reviewStatus === reviewStatus,
                  );
                  const heading =
                    reviewStatus === "pending"
                      ? t("Pending review")
                      : reviewStatus === "reviewed"
                        ? t("Reviewed")
                        : t("Dismissed");
                  return (
                    <details
                      key={reviewStatus}
                      className="rounded-xl border border-border bg-surface px-3 sm:px-4"
                    >
                      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 font-semibold text-ocean-deep focus-visible:outline-2 focus-visible:outline-focus">
                        {heading}
                        <span className="rounded-full bg-canvas px-2.5 py-1 text-sm text-ink-muted">
                          {items.length}
                        </span>
                      </summary>
                      {items.length > 0 && (
                        <div className="space-y-3 border-t border-border py-3">
                          {items.map((survey) => (
                            <SurveyCard
                              key={survey.id}
                              siteId={siteId}
                              survey={survey}
                              canReview={canReview}
                              busy={busy}
                              onReview={review}
                              onPrepareReferral={prepareReferral}
                              onReferralStep={recordReferralStep}
                            />
                          ))}
                        </div>
                      )}
                    </details>
                  );
                },
              )
            )}
          </section>
          <section
            aria-labelledby="site-operations-heading"
            className="space-y-4"
            hidden={activeView !== "operations"}
          >
            <div>
              <h2
                className="text-xl font-semibold text-ocean-deep"
                id="site-operations-heading"
              >
                {t("Site operations")}
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">
                {t(
                  "Bring site-level bin readings and reviewed image evidence into one view without treating them as the same observation.",
                )}
              </p>
            </div>
            <BinTelemetryPanel
              key={siteId}
              siteId={siteId}
              canImport={canUpload}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-sm text-ink-muted">
                  {t("Recent image evidence")}
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink">
                  {loadingSurveys ? "…" : surveys.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-sm text-ink-muted">
                  {t("Awaiting human review")}
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink">
                  {loadingSurveys
                    ? "…"
                    : surveys.filter(
                        (survey) => survey.reviewStatus === "pending",
                      ).length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-sm text-ink-muted">
                  {t("Prepared referral packages")}
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink">
                  {loadingSurveys
                    ? "…"
                    : surveys.filter(
                        (survey) => survey.referral?.status === "prepared",
                      ).length}
                </p>
              </div>
            </div>
            <p className="rounded-xl border border-signal/40 bg-sand/50 p-4 text-sm leading-6 text-ink">
              {t(
                "A site view does not link a sensor reading to an individual fisher, landing, or image. Collection dispatch is not connected.",
              )}
            </p>
          </section>
          <CoastalBrief compact />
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
  onReferralStep,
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
  onReferralStep: (id: string, action: ReferralAction, note: string) => void;
}) {
  const { locale, t } = useReporterLocale();
  const [summary, setSummary] = useState(survey.reviewSummary ?? "");
  const [recipientCategory, setRecipientCategory] = useState("site_partner");
  const [imageUnavailable, setImageUnavailable] = useState(false);
  return (
    <article className="grid gap-4 rounded-2xl border border-border bg-surface p-3 sm:p-5 md:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.9fr)]">
      <div className="min-w-0">
        {imageUnavailable ? (
          <div
            className="flex aspect-[4/3] flex-col justify-center gap-2 rounded-xl border border-border bg-canvas p-4 text-sm text-ink-muted"
            role="img"
            aria-label={t("Stored original image unavailable")}
          >
            <p className="font-semibold text-ink">
              {t("Stored original image unavailable")}
            </p>
            <p>{t("The saved metadata remains available for review.")}</p>
          </div>
        ) : (
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-canvas">
            {/* The private route rechecks site capability before serving original bytes. */}
            <Image
              alt={t("Original uploaded coastal evidence")}
              className="object-contain"
              fill
              onError={() => setImageUnavailable(true)}
              sizes="(max-width: 768px) 100vw, 60vw"
              src={`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(survey.id)}/photo`}
              unoptimized
            />
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-3">
        <h3 className="sr-only">
          {t("Observation {number}", { number: survey.officialNumber })}
        </h3>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <RecordPlate
            label={t("Observation number")}
            number={survey.officialNumber}
          />
          <StatusLine
            tone={
              survey.reviewStatus === "pending"
                ? "waiting"
                : survey.reviewStatus === "reviewed"
                  ? "done"
                  : "none"
            }
          >
            {t(
              survey.reviewStatus === "pending"
                ? "Pending review"
                : survey.reviewStatus === "reviewed"
                  ? "Reviewed"
                  : "Dismissed",
            )}
          </StatusLine>
        </div>
        {survey.fieldReference && (
          <p className="text-sm text-ink-muted">
            {t("Field reference")}:{" "}
            <span className="text-ink">{survey.fieldReference}</span>
          </p>
        )}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-canvas px-3 py-3 text-sm">
          <dt className="font-medium text-ink-muted">{t("Captured")}</dt>
          <dd
            className={survey.capturedAt ? "text-ink" : "text-ink-muted italic"}
          >
            {survey.capturedAt
              ? new Date(survey.capturedAt).toLocaleString(
                  locale === "sw" ? "sw-KE" : "en-KE",
                )
              : t("Unknown")}
          </dd>
          <dt className="font-medium text-ink-muted">{t("Waste position")}</dt>
          <dd
            className={
              survey.observationLatitude === null
                ? "text-ink-muted italic"
                : "text-ink"
            }
          >
            {survey.observationLatitude === null
              ? t("Unknown")
              : `${formatPosition(
                  survey.observationLatitude,
                  survey.observationLongitude,
                  t,
                )} · ${t(
                  survey.observationPositionStatus === "confirmed"
                    ? "Confirmed"
                    : survey.observationPositionStatus === "estimated"
                      ? "Estimated"
                      : "Unknown",
                )}`}
          </dd>
        </dl>
        <SurveyAnalysisPanel
          key={survey.id}
          siteId={siteId}
          surveyId={survey.id}
          latest={survey.analyses?.[0] ?? null}
        />
        {survey.reviewSummary && (
          <div className="rounded-xl border border-brand/20 bg-brand-soft p-3">
            <p className="text-sm font-medium text-brand-strong">
              {t("Human review note")}
            </p>
            <p className="mt-1 text-sm text-ink">{survey.reviewSummary}</p>
          </div>
        )}
        <details className="rounded-xl border border-border px-3">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-focus">
            {t("Technical metadata")}
            <span className="text-xs font-normal text-ink-muted">
              {t("Capture and upload details")}
            </span>
          </summary>
          <dl className="grid gap-x-3 gap-y-2 border-t border-border py-3 text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
            <dt className="font-semibold text-ink-muted">SHA-256</dt>
            <dd className="break-all text-ink">{survey.sha256}</dd>
            <dt className="font-semibold text-ink-muted">{t("Uploaded")}</dt>
            <dd className="text-ink">
              {new Date(survey.createdAt).toLocaleString(
                locale === "sw" ? "sw-KE" : "en-KE",
              )}
            </dd>
            <dt className="font-semibold text-ink-muted">
              {t("Camera position")}
            </dt>
            <dd className="text-ink">
              {formatPosition(survey.cameraLatitude, survey.cameraLongitude, t)}
            </dd>
            <dt className="font-semibold text-ink-muted">
              {t("Observation accuracy")}
            </dt>
            <dd className="text-ink">
              {survey.observationAccuracyMeters === null
                ? t("Unknown")
                : `${survey.observationAccuracyMeters} m`}
            </dd>
          </dl>
        </details>
        {survey.referral && (
          <ReferralPanel
            busy={busy}
            canRecord={canReview}
            referral={survey.referral}
            onStep={(action, note) => onReferralStep(survey.id, action, note)}
            packageHref={`/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(survey.id)}/referral`}
          />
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

function formatPosition(
  latitude: number | null,
  longitude: number | null,
  t: (key: MessageKey) => string,
) {
  if (latitude === null || longitude === null) return t("Unknown");
  return `${latitude}, ${longitude}`;
}

function recipientLabel(value: string, t: (key: MessageKey) => string) {
  if (value === "site_partner") return t("Site partner");
  if (value === "local_authority") return t("Local authority");
  if (value === "environmental_agency") return t("Environmental agency");
  return value;
}

async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}

const referralStepLabels: Record<ReferralAction, MessageKey> = {
  sent_by_operator: "Record that it was sent",
  acknowledged: "Record that they acknowledged it",
  actioned: "Record that action was taken",
  returned: "Record that it was sent back",
};

const referralStatusText: Record<ReferralStatus, MessageKey> = {
  prepared: "Prepared, not yet sent",
  sent_by_operator: "Sent by the operator, waiting for a reply",
  acknowledged: "Acknowledged by the receiving organisation",
  actioned: "Action taken by the receiving organisation",
  returned: "Sent back by the receiving organisation",
};

// The referral handoff: official number, who it is for, and the next step the
// operator can record. Mvuvi records what the operator reports; it never sends.
function ReferralPanel({
  referral,
  busy,
  canRecord,
  onStep,
  packageHref,
}: {
  referral: NonNullable<Survey["referral"]>;
  busy: boolean;
  canRecord: boolean;
  onStep: (action: ReferralAction, note: string) => void;
  packageHref: string;
}) {
  const { t } = useReporterLocale();
  const [note, setNote] = useState("");
  const status = (referralActions as readonly string[]).includes(
    referral.status,
  )
    ? (referral.status as ReferralStatus)
    : "prepared";
  const nextSteps = referralActions.filter(
    (action) => nextReferralStatus(status, action) !== null,
  );
  const tone =
    status === "actioned"
      ? "done"
      : status === "returned"
        ? "returned"
        : "waiting";
  return (
    <section
      aria-label={t("Referral {number}", { number: referral.officialNumber })}
      className="space-y-4 rounded-lg border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <RecordPlate
          label={t("Referral number")}
          number={referral.officialNumber}
          size="sm"
        />
        <StatusLine tone={tone}>{t(referralStatusText[status])}</StatusLine>
      </div>
      <FieldList columns={1}>
        <InfoField label={t("Intended recipient")}>
          {recipientLabel(referral.recipientCategory, t)}
        </InfoField>
        <InfoField label={t("Referral summary")}>{referral.summary}</InfoField>
      </FieldList>
      {canRecord && nextSteps.length > 0 && (
        <div className="space-y-3">
          <label className="block text-sm font-medium text-ink">
            {t("Note for this step (optional)")}
            <textarea
              className="mt-1 min-h-20 w-full rounded-lg border border-input bg-surface px-3 py-2 text-base"
              maxLength={1000}
              onChange={(event) => setNote(event.target.value)}
              value={note}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {nextSteps.map((action, index) => (
              <button
                className={`min-h-12 rounded-lg px-4 text-base font-medium disabled:opacity-50 ${index === 0 ? "bg-brand text-white hover:bg-brand-strong" : "border border-border bg-surface text-ink hover:bg-surface-muted"}`}
                disabled={busy}
                key={action}
                onClick={() => {
                  onStep(action, note.trim());
                  setNote("");
                }}
                type="button"
              >
                {t(referralStepLabels[action])}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="text-sm leading-6 text-ink-muted">
        {t(
          "Mvuvi does not send referrals. Record each step after you have contacted the organisation yourself.",
        )}
      </p>
      <a
        className="inline-flex min-h-12 items-center rounded-lg border border-border px-4 text-base font-medium text-brand-strong hover:bg-surface-muted"
        href={packageHref}
      >
        {t("Download referral package {number}", {
          number: referral.officialNumber,
        })}
      </a>
    </section>
  );
}
