"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { newUuidV4 } from "@/features/reports/report-draft-storage";
import { useReporterLocale } from "@/features/locale/locale-provider";

type SpeciesItem = {
  id: string;
  selectedName: string | null;
  selectionMode: string | null;
  selectedAt: string | null;
  result: {
    scoreSemantics: string;
    model: { id: string; version: string };
    suggestions: { label: string; score: number; rank: number }[];
  };
};
export function SpeciesAssist({
  siteId,
  batchId,
  recordedSpecies,
  canAnalyse,
}: {
  siteId: string;
  batchId: string;
  recordedSpecies: string;
  canAnalyse: boolean;
}) {
  const { t, locale } = useReporterLocale();
  const [item, setItem] = useState<SpeciesItem | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [selected, setSelected] = useState("");
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const key = useRef<string | null>(null);
  const url = `/api/v1/ops/sites/${encodeURIComponent(siteId)}/batches/${encodeURIComponent(batchId)}/species-analysis`;
  async function load() {
    setError(false);
    try {
      const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Unavailable");
      const body = (await response.json()) as { item: SpeciesItem | null };
      setItem(body.item);
      setLoaded(true);
    } catch {
      setError(true);
    }
  }
  async function analyse() {
    if (!file || busy) return;
    key.current ??= newUuidV4();
    setBusy(true);
    setError(false);
    try {
      const form = new FormData();
      form.set("image", file);
      const response = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Idempotency-Key": key.current },
        body: form,
      });
      if (!response.ok) throw new Error("Unavailable");
      const body = (await response.json()) as { item: SpeciesItem };
      setItem(body.item);
      setSelected("");
      setManual("");
      key.current = null;
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!item || busy || !selected) return;
    const selectedName = selected === "manual" ? manual.trim() : selected;
    if (!selectedName) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(url, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysisId: item.id,
          selectionMode: selected === "manual" ? "manual" : "candidate",
          selectedName,
        }),
      });
      if (!response.ok) throw new Error("Unavailable");
      await load();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="border-t border-border p-3"
      onToggle={(event) => {
        if (event.currentTarget.open && !loaded && !error) void load();
      }}
    >
      <summary className="min-h-10 cursor-pointer text-sm font-semibold text-brand-strong">
        {t("Species suggestions — not the landing species")}
      </summary>
      <div className="mt-2 rounded-lg bg-canvas p-3 text-sm">
        <p className="text-sm font-medium text-ink-muted">
          {t("Species recorded on landing")}
        </p>
        <p className="mt-1 font-semibold">{recordedSpecies}</p>
        <p className="mt-1 text-xs leading-5 text-ink-muted">
          {t(
            "Suggestions and human selections below are context only; they do not replace this recorded species.",
          )}
        </p>
      </div>
      <p className="mt-2 text-xs leading-5 text-ink-muted">
        {t(
          "Use one clear fish image. Suggestions are uncalibrated and not verified species decisions; the sample image is not retained.",
        )}
      </p>
      <p className="mt-1 text-xs leading-5 text-ink-muted">
        {t(
          "A selection is recorded as model context; it does not change the saved species or verify this landing.",
        )}
      </p>
      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {t(
            "Species assistance is unavailable or could not be saved. Manual station work can continue.",
          )}
        </p>
      )}
      {error && !loaded && (
        <Button
          className="mt-2"
          onClick={() => void load()}
          size="compact"
          variant="secondary"
        >
          {t("Try again")}
        </Button>
      )}
      {canAnalyse && (
        <div className="mt-3 space-y-2">
          <label className="block text-sm font-medium">
            {t("Choose one fish photo")}
            <input
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="mt-1 block w-full text-sm"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                key.current = null;
              }}
              type="file"
            />
          </label>
          <Button
            disabled={!file || busy}
            onClick={() => void analyse()}
            size="compact"
            variant="secondary"
          >
            {busy ? t("Please wait…") : t("Analyse fish image")}
          </Button>
        </div>
      )}
      {item && (
        <div className="mt-3 space-y-2">
          <p className="break-all text-xs text-ink-muted">
            {item.result.model.id} · {item.result.model.version} ·{" "}
            {t("Uncalibrated ranking score")}
          </p>
          <fieldset
            className="mt-1 space-y-1"
            disabled={!canAnalyse || !!item.selectedAt || busy}
          >
            <legend className="sr-only">
              {t("Species suggestions — not the landing species")}
            </legend>
            {item.result.suggestions.map((candidate) => (
              <label
                className="flex min-h-10 items-center gap-2 text-sm"
                key={candidate.rank}
              >
                <input
                  checked={selected === candidate.label}
                  disabled={!canAnalyse || !!item.selectedAt || busy}
                  name={`species-${batchId}`}
                  onChange={() => setSelected(candidate.label)}
                  type="radio"
                />
                {candidate.label} ·{" "}
                {candidate.score.toLocaleString(locale, {
                  maximumFractionDigits: 3,
                })}
              </label>
            ))}
            {canAnalyse && !item.selectedAt && (
              <>
                <label className="flex min-h-10 items-center gap-2 text-sm">
                  <input
                    checked={selected === "manual"}
                    name={`species-${batchId}`}
                    onChange={() => setSelected("manual")}
                    type="radio"
                  />
                  {t("Enter another name")}
                </label>
                {selected === "manual" && (
                  <input
                    aria-label={t("Enter another name")}
                    className="min-h-11 w-full rounded-lg border border-border bg-surface px-3"
                    maxLength={120}
                    onChange={(event) => setManual(event.target.value)}
                    value={manual}
                  />
                )}
                <Button
                  className="self-start"
                  disabled={
                    busy ||
                    !selected ||
                    (selected === "manual" && !manual.trim())
                  }
                  onClick={() => void confirm()}
                  size="compact"
                >
                  {t("Save human selection")}
                </Button>
              </>
            )}
          </fieldset>
          {item.selectedAt && (
            <p className="text-sm font-semibold text-brand-strong">
              {t("Human selection (context only)")}: {item.selectedName}
            </p>
          )}
        </div>
      )}
    </details>
  );
}
