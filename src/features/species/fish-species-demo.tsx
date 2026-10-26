"use client";

import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Suggestion = { label: string; score: number; rank: number };
type Result = { suggestions: Suggestion[] };

export function FishSpeciesDemo() {
  const { t } = useReporterLocale();
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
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
    setError(null);
    setResult(null);
    try {
      const body = new FormData();
      body.append("image", photo, photo.name);
      const response = await fetch("/api/species/classify", {
        method: "POST",
        body,
        cache: "no-store",
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          isRecord(payload) &&
          isRecord(payload.error) &&
          typeof payload.error.message === "string"
            ? payload.error.message
            : t("The fish photo could not be classified. Try again.");
        throw new Error(message);
      }
      if (!isRecord(payload) || !Array.isArray(payload.suggestions)) {
        throw new Error(
          t("The fish-species service returned an invalid response."),
        );
      }
      setResult({ suggestions: payload.suggestions as Suggestion[] });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : t("The fish photo could not be classified. Try again."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl">
      <header className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">
          {t("Hackathon demo")}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {t("Fish species suggestions")}
        </h1>
        <p className="mt-2 leading-6 text-slate-600">
          {t(
            "Use one clear photo with a single visible fish. The model returns up to three candidate species.",
          )}
        </p>
      </header>

      <form
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        onSubmit={submit}
      >
        <label
          className="block space-y-2 text-sm font-semibold text-slate-900"
          htmlFor="fish-demo-photo"
        >
          {t("Fish photo")}
          <input
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:font-semibold file:text-teal-900"
            id="fish-demo-photo"
            onChange={(event) => selectPhoto(event.currentTarget.files?.[0])}
            type="file"
          />
        </label>
        <p className="text-sm text-slate-600">
          {t(
            "The photo is sent to the local demo model for this request and is not saved as a Mvuvi report.",
          )}
        </p>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={t("Selected fish photo preview")}
            className="max-h-96 w-full rounded-xl bg-slate-100 object-contain"
            src={preview}
          />
        ) : null}
        <button
          className="rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!photo || busy}
          type="submit"
        >
          {busy ? t("Checking the fish photo…") : t("Suggest species")}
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
          className="mt-5 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm"
          aria-labelledby="fish-suggestions-heading"
        >
          <h2
            className="text-lg font-bold text-slate-950"
            id="fish-suggestions-heading"
          >
            {t("Candidate species — confirm before relying on the result")}
          </h2>
          <ol className="mt-3 space-y-2">
            {result.suggestions.map((suggestion) => (
              <li
                className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-4 py-3"
                key={`${suggestion.rank}-${suggestion.label}`}
              >
                <span>
                  <span className="mr-2 font-bold text-teal-900">
                    {suggestion.rank}.
                  </span>
                  <i>{suggestion.label}</i>
                </span>
                <span className="shrink-0 text-sm text-slate-600">
                  {t("ranking score")}: {suggestion.score.toFixed(3)}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm leading-6 text-amber-900">
            {t(
              "Scores are uncalibrated ranking scores, not probabilities. This demo is not validated for schools, mixed catches, or fish outside its trained classes.",
            )}
          </p>
        </section>
      ) : null}
    </section>
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
