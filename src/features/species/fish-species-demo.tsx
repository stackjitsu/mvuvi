"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  getSpeciesProfile,
  speciesCatalogVersion,
  type SpeciesProfile,
} from "@/features/species/species-catalog";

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
    <section className="mx-auto max-w-3xl">
      <header className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-strong">
          {t("Hackathon demo")}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("Fish species suggestions")}
        </h1>
        <p className="mt-2 leading-6 text-ink-muted">
          {t(
            "Use one clear photo with a single visible fish. The model returns up to three candidate species.",
          )}
        </p>
      </header>

      <form
        className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7"
        onSubmit={submit}
      >
        <label
          className="block space-y-2 text-sm font-semibold text-ink"
          htmlFor="fish-demo-photo"
        >
          {t("Fish photo")}
          <input
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="block w-full rounded-xl border border-border bg-white px-3 py-3 text-base font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:font-semibold file:text-brand-strong"
            id="fish-demo-photo"
            onChange={(event) => selectPhoto(event.currentTarget.files?.[0])}
            type="file"
          />
        </label>
        <p className="text-sm text-ink-muted">
          {t(
            "The photo is sent to the local demo model for this request and is not saved as a Mvuvi report.",
          )}
        </p>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={t("Selected fish photo preview")}
            className="max-h-96 w-full rounded-xl bg-surface-muted object-contain"
            src={preview}
          />
        ) : null}
        <button
          className="rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!photo || busy}
          type="submit"
        >
          {busy ? t("Checking the fish photo…") : t("Suggest species")}
        </button>
      </form>

      {error ? (
        <p
          className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4 text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {result ? (
        <section
          aria-live="polite"
          className="mt-5 rounded-2xl border border-seafoam bg-white p-5 shadow-sm"
          aria-labelledby="fish-suggestions-heading"
        >
          <h2
            className="text-lg font-bold text-ink"
            id="fish-suggestions-heading"
          >
            {t("Candidate species — confirm before relying on the result")}
          </h2>
          <ol className="mt-3 space-y-3">
            {result.suggestions.map((suggestion) => {
              const profile = getSpeciesProfile(suggestion.label);
              return (
                <li
                  className="rounded-xl border border-border bg-surface p-4"
                  key={`${suggestion.rank}-${suggestion.label}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div>
                      <span className="mr-2 font-bold text-brand-strong">
                        {suggestion.rank}.
                      </span>
                      <span className="font-semibold text-ink">
                        {profile?.englishCommonName ?? suggestion.label}
                      </span>
                      <span className="ml-2 text-sm text-ink-muted">
                        <i>{suggestion.label}</i>
                      </span>
                    </div>
                    <span className="text-sm text-ink-muted">
                      {t("ranking score")}: {suggestion.score.toFixed(3)}
                    </span>
                  </div>
                  {profile ? (
                    <SpeciesFacts profile={profile} />
                  ) : (
                    <p className="mt-2 text-sm text-ink-muted">
                      {t("No reference profile is available for this label.")}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-sm leading-6 text-signal">
            {t(
              "Scores are uncalibrated ranking scores, not probabilities. This demo is not validated for schools, mixed catches, or fish outside its trained classes.",
            )}
          </p>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            {t(
              "If you independently confirm the sighting, you can record it as a private field observation. This demo does not transfer its suggestion.",
            )}{" "}
            <Link
              className="font-semibold text-brand-strong underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href="/observations"
            >
              {t("Open field observations")}
            </Link>
          </p>
        </section>
      ) : null}
    </section>
  );
}

function SpeciesFacts({ profile }: { profile: SpeciesProfile }) {
  const { t } = useReporterLocale();
  const maxLength = profile.maxLength;
  const lengthBasis = maxLength ? t(lengthBasisMessage(maxLength.basis)) : null;

  return (
    <div className="mt-3 border-t border-border pt-3">
      <p className="text-sm font-medium text-ink">
        {t("Kiswahili names recorded in source")}:{" "}
        {profile.swahiliNames.length > 0 ? (
          profile.swahiliNames.map((name) => (
            <span
              className="mr-2 inline-block rounded-md bg-white px-2 py-1"
              key={`${name.name}-${name.country}`}
            >
              {name.name}{" "}
              <span className="text-ink-muted">({name.country})</span>
            </span>
          ))
        ) : (
          <span className="font-normal text-ink-muted">
            {t("No Kiswahili name is recorded in these references.")}
          </span>
        )}
      </p>
      <details className="mt-3 rounded-lg bg-white p-3">
        <summary className="cursor-pointer font-semibold text-brand-strong">
          {t("Species facts and sources")}
        </summary>
        <dl className="mt-3 space-y-3 text-sm leading-6">
          {profile.family ? (
            <Fact label={t("Family")} value={profile.family} />
          ) : null}
          {profile.habitat ? (
            <Fact label={t("Habitat and depth")} value={profile.habitat} />
          ) : null}
          {profile.distribution ? (
            <Fact
              label={t("Recorded range summary")}
              value={profile.distribution}
            />
          ) : null}
          {maxLength && lengthBasis ? (
            <Fact
              label={t("Maximum recorded length")}
              value={`${maxLength.value} ${maxLength.unit} (${lengthBasis})`}
            />
          ) : null}
        </dl>
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          {t(
            "Names are source-listed for Kenya or Tanzania, not validated by Mombasa landing-site communities; a local name can be shared by different species. Source facts are in English, and maximum lengths are reported records, not typical catch sizes.",
          )}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {t("Reference data snapshot")}: {speciesCatalogVersion}
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-medium">
          <a
            className="text-brand-strong underline"
            href={profile.fishBaseUrl}
            rel="noreferrer"
            target="_blank"
          >
            {t("FishBase species record")}
          </a>
          {profile.iNaturalistUrl ? (
            <a
              className="text-brand-strong underline"
              href={profile.iNaturalistUrl}
              rel="noreferrer"
              target="_blank"
            >
              {t("iNaturalist common-name record")}
            </a>
          ) : null}
        </div>
      </details>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="text-ink-muted">{value}</dd>
    </div>
  );
}

function lengthBasisMessage(basis: "TL" | "FL" | "SL") {
  switch (basis) {
    case "TL":
      return "total length";
    case "FL":
      return "fork length";
    case "SL":
      return "standard length";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
