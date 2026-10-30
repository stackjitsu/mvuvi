"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { getSpeciesProfile } from "@/features/species/species-catalog";

type WasteLabel = {
  label: string;
  score: number;
  detectionCount: number;
};
type WasteResult = {
  outcome: string;
  labels: WasteLabel[];
  model: { id: string; version: string };
};
type FishSuggestion = { label: string; score: number; rank: number };
type FishResult = { suggestions: FishSuggestion[] };
type ModelResult<T> =
  | { status: "completed"; result: T }
  | { status: "failed"; error: { code: string; message: string } };
type AnalysisResult = {
  requestId: string;
  waste: ModelResult<WasteResult>;
  fish: ModelResult<FishResult>;
  persistence: "none";
};

export function TwoModelPhotoDemo() {
  const { t } = useReporterLocale();
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function selectPhoto(file: File | undefined) {
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(file ?? null);
    setPreview(file ? URL.createObjectURL(file) : null);
    setResult(null);
    setError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo || busy) return;
    setBusy(true);
    setResult(null);
    setError(null);
    try {
      const body = new FormData();
      body.append("image", photo, photo.name);
      const response = await fetch("/api/image-analysis/classify", {
        method: "POST",
        body,
        cache: "no-store",
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          readErrorMessage(
            payload,
            t("Both models could not process this photo."),
          ),
        );
      }
      if (!isAnalysisResult(payload)) {
        throw new Error(t("The model services returned an invalid response."));
      }
      setResult(payload);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : t("Both models could not process this photo."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl">
      <header className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">
          {t("Local model demo")}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {t("Two-model photo demo")}
        </h1>
        <p className="mt-2 leading-6 text-slate-600">
          {t(
            "Send one selected photo to the waste and fish models independently.",
          )}
        </p>
      </header>

      <form
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        onSubmit={submit}
      >
        <label
          className="block space-y-2 text-sm font-semibold text-slate-900"
          htmlFor="two-model-photo"
        >
          {t("Photo for both models")}
          <input
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:font-semibold file:text-teal-900"
            id="two-model-photo"
            onChange={(event) => selectPhoto(event.currentTarget.files?.[0])}
            type="file"
          />
        </label>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <p className="font-semibold">{t("Demo limits")}</p>
          <p>
            {t(
              "Waste output is an AI suggestion, not a verified finding. The fish model classifies the whole image; it does not locate individual fish and is not validated for schools or mixed catches.",
            )}
          </p>
          <p className="mt-2">
            {t(
              "This demo does not create a report or save the photo or results.",
            )}{" "}
            <Link
              className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href="/reports/new"
            >
              {t("Open waste report form")}
            </Link>{" "}
            {t(
              "The photo and model results are not carried over; select the photo again and submit it separately.",
            )}
          </p>
        </div>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={t("Selected photo preview")}
            className="max-h-96 w-full rounded-xl bg-slate-100 object-contain"
            src={preview}
          />
        ) : null}
        <button
          className="rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!photo || busy}
          type="submit"
        >
          {busy ? t("Running both models…") : t("Run both model suggestions")}
        </button>
      </form>

      {error ? (
        <p
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {result ? (
        <section
          aria-live="polite"
          aria-labelledby="two-model-results-heading"
          className="mt-5"
        >
          <h2
            className="text-xl font-bold text-slate-950"
            id="two-model-results-heading"
          >
            {t("Independent model results")}
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <WasteResultCard result={result.waste} />
            <FishResultCard result={result.fish} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {t("Request reference")}: {result.requestId}
          </p>
        </section>
      ) : null}
    </section>
  );
}

function WasteResultCard({ result }: { result: ModelResult<WasteResult> }) {
  const { t } = useReporterLocale();
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-slate-950">
        {t("Waste-model suggestion")}
      </h3>
      {result.status === "failed" ? (
        <ModelFailure message={result.error.message} />
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-700">
            {result.result.labels.length === 0
              ? t("No waste was detected above the model threshold.")
              : t("{count} waste region(s) suggested", {
                  count: result.result.labels.reduce(
                    (sum, item) => sum + item.detectionCount,
                    0,
                  ),
                })}
          </p>
          {result.result.labels.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {result.result.labels.map((label) => (
                <li
                  className="rounded-lg bg-slate-50 p-3 text-sm"
                  key={label.label}
                >
                  <span className="font-semibold">{label.label}</span>
                  <span className="ml-2 text-slate-600">
                    {t("regions: {count}", { count: label.detectionCount })} ·{" "}
                    {t("model score")} {label.score.toFixed(3)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-3 text-xs text-slate-500">
            {result.result.model.id} · {result.result.model.version}
          </p>
        </>
      )}
    </article>
  );
}

function FishResultCard({ result }: { result: ModelResult<FishResult> }) {
  const { t } = useReporterLocale();
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-slate-950">
        {t("Fish-species suggestion")}
      </h3>
      {result.status === "failed" ? (
        <ModelFailure message={result.error.message} />
      ) : (
        <>
          <ol className="mt-3 space-y-2">
            {result.result.suggestions.map((suggestion) => {
              const profile = getSpeciesProfile(suggestion.label);
              return (
                <li
                  className="rounded-lg bg-slate-50 p-3 text-sm"
                  key={suggestion.rank}
                >
                  <span className="font-semibold">
                    {suggestion.rank}.{" "}
                    {profile?.englishCommonName ?? suggestion.label}
                  </span>
                  <span className="ml-2 text-slate-600">
                    <i>{suggestion.label}</i> · {t("ranking score")}{" "}
                    {suggestion.score.toFixed(3)}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="pt-3 text-xs text-slate-500">
            {t("Ranking scores are uncalibrated and are not probabilities.")}
          </p>
        </>
      )}
    </article>
  );
}

function ModelFailure({ message }: { message: string }) {
  const { t } = useReporterLocale();
  return (
    <p
      className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950"
      role="status"
    >
      {t("This model did not return a result.")} {message}
    </p>
  );
}

function readErrorMessage(value: unknown, fallback: string): string {
  if (
    isRecord(value) &&
    isRecord(value.error) &&
    typeof value.error.message === "string"
  ) {
    return value.error.message;
  }
  return fallback;
}

function isAnalysisResult(value: unknown): value is AnalysisResult {
  return (
    isRecord(value) &&
    typeof value.requestId === "string" &&
    value.persistence === "none" &&
    isModelResult(value.waste, "waste") &&
    isModelResult(value.fish, "fish")
  );
}

function isModelResult(value: unknown, model: "waste" | "fish"): boolean {
  if (!isRecord(value)) return false;
  if (value.status === "failed") {
    return (
      isRecord(value.error) &&
      typeof value.error.code === "string" &&
      typeof value.error.message === "string"
    );
  }
  if (value.status !== "completed" || !isRecord(value.result)) return false;
  if (model === "waste") {
    return (
      typeof value.result.outcome === "string" &&
      Array.isArray(value.result.labels) &&
      value.result.labels.every(
        (label) =>
          isRecord(label) &&
          typeof label.label === "string" &&
          typeof label.score === "number" &&
          Number.isFinite(label.score) &&
          typeof label.detectionCount === "number" &&
          Number.isInteger(label.detectionCount),
      ) &&
      isRecord(value.result.model) &&
      typeof value.result.model.id === "string" &&
      typeof value.result.model.version === "string"
    );
  }
  return (
    Array.isArray(value.result.suggestions) &&
    value.result.suggestions.length > 0 &&
    value.result.suggestions.every(
      (suggestion) =>
        isRecord(suggestion) &&
        typeof suggestion.label === "string" &&
        typeof suggestion.score === "number" &&
        Number.isFinite(suggestion.score) &&
        typeof suggestion.rank === "number" &&
        Number.isInteger(suggestion.rank),
    )
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
