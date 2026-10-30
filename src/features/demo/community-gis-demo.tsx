"use client";

import { useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

type Layer = "overview" | "reports" | "forecast" | "satellite";
const layers: { id: Layer; label: MessageKey }[] = [
  { id: "overview", label: "Layer overview" },
  { id: "reports", label: "Report cells (demo)" },
  { id: "forecast", label: "Forecast context (demo)" },
  { id: "satellite", label: "Satellite access" },
];

export function CommunityGisDemo() {
  const { t } = useReporterLocale();
  const [activeLayer, setActiveLayer] = useState<Layer>("overview");

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface">
      <header className="border-b border-border px-5 py-5 sm:px-7">
        <p className="text-sm font-semibold text-brand-strong">
          {t("Illustrative layer explorer")}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ocean-deep">
          {t("GIS layers, kept separate")}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
          {t(
            "Switch between schematic layers to see the intended workflow. Demo cells and labels are invented; this is not a live map, satellite image, forecast, or report feed.",
          )}
        </p>
      </header>

      <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(14rem,0.7fr)_minmax(0,1.3fr)]">
        <nav
          aria-label={t("Choose a GIS layer")}
          className="grid content-start gap-2"
        >
          {layers.map((layer) => (
            <button
              aria-pressed={activeLayer === layer.id}
              className={`min-h-12 rounded-xl border px-4 py-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                activeLayer === layer.id
                  ? "border-brand bg-brand-soft text-brand-strong"
                  : "border-border bg-white text-ink hover:bg-canvas"
              }`}
              key={layer.id}
              onClick={() => setActiveLayer(layer.id)}
              type="button"
            >
              {t(layer.label)}
            </button>
          ))}
          <p className="rounded-xl border border-signal/30 bg-sand/50 p-4 text-sm leading-6 text-ink">
            {t(
              "Actual satellite scenes need an approved Google Earth Engine project and collection, or a separately approved imagery provider and terms. No scene is drawn here.",
            )}
          </p>
        </nav>

        <div className="space-y-4">
          <div
            aria-label={t("Schematic coastal map demo")}
            className="relative min-h-72 overflow-hidden rounded-2xl border border-border bg-[#d9edf0] p-5 sm:min-h-80"
            role="img"
          >
            <svg
              aria-hidden="true"
              className="absolute inset-0 size-full"
              preserveAspectRatio="none"
              viewBox="0 0 760 360"
            >
              <path
                d="M0 0h485c-40 42-30 68-74 98s-9 66-65 94-22 84-84 115-65 24-93 53H0z"
                fill="#d8e6d0"
              />
              <path
                d="M485 0c-40 42-30 68-74 98s-9 66-65 94-22 84-84 115-65 24-93 53"
                fill="none"
                stroke="#56796d"
                strokeDasharray="8 7"
                strokeWidth="3"
              />
            </svg>
            <div className="relative flex min-h-60 flex-col justify-between sm:min-h-64">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="rounded-full border border-white/70 bg-white/90 px-3 py-1 text-xs font-bold text-ink">
                  {t("SCHEMATIC · FICTIONAL DEMO ZONE")}
                </span>
                <span className="rounded-full border border-white/70 bg-white/90 px-3 py-1 text-xs font-semibold text-ink">
                  {t("Not satellite imagery")}
                </span>
              </div>
              <LayerPreview layer={activeLayer} />
              <span className="self-start rounded-lg bg-white/90 px-3 py-2 text-xs font-semibold text-ink">
                {t("Illustrative coastline · no real coordinates")}
              </span>
            </div>
          </div>

          <div
            aria-live="polite"
            className="rounded-xl border border-border bg-canvas p-4"
          >
            {activeLayer === "satellite" ? (
              <>
                <h3 className="font-semibold text-ink">
                  {t("Satellite layer not connected")}
                </h3>
                <p className="mt-1 text-sm leading-6 text-ink-muted">
                  {t(
                    "This control explains the missing integration; it does not show cached, mocked, or substituted imagery. Provide an approved GEE project/source or approve an alternative provider before connecting scenes.",
                  )}
                </p>
              </>
            ) : (
              <>
                <h3 className="font-semibold text-ink">
                  {t("One evidence layer at a time")}
                </h3>
                <p className="mt-1 text-sm leading-6 text-ink-muted">
                  {t(
                    "Report cells would come only from privacy-thresholded submissions. Forecasts are environmental context. Neither layer proves pollution or changes the other layer's counts.",
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function LayerPreview({ layer }: { layer: Layer }) {
  const { t } = useReporterLocale();

  if (layer === "reports") {
    const demoCells: MessageKey[] = [
      "Demo cell A",
      "Demo cell B",
      "Demo cell C",
    ];
    return (
      <div className="flex flex-wrap items-end gap-3" aria-hidden="true">
        {demoCells.map((label, index) => (
          <div
            className="grid size-20 place-items-center rounded-lg border-2 border-white bg-teal-600/70 text-center text-xs font-bold text-white shadow-sm"
            key={label}
            style={{ marginBottom: `${index * 0.6}rem` }}
          >
            {t(label)}
            <span className="font-medium">{t("synthetic only")}</span>
          </div>
        ))}
      </div>
    );
  }

  if (layer === "forecast") {
    return (
      <div className="max-w-xs rounded-xl border border-white/80 bg-white/90 p-4 text-sm text-ink shadow-sm">
        <p className="font-bold">{t("Environmental context · demo")}</p>
        <p className="mt-1 leading-5 text-ink-muted">
          {t("Forecasts describe conditions, not waste reports.")}
        </p>
      </div>
    );
  }

  if (layer === "satellite") {
    return (
      <div className="max-w-sm rounded-xl border border-white/80 bg-white/90 p-4 text-sm text-ink shadow-sm">
        <p className="font-bold">{t("Satellite access check")}</p>
        <p className="mt-1 leading-5 text-ink-muted">
          {t("No imagery request is made from this demo.")}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-sm rounded-xl border border-white/80 bg-white/90 p-4 text-sm text-ink shadow-sm">
      <p className="font-bold">{t("Layer separation")}</p>
      <p className="mt-1 leading-5 text-ink-muted">
        {t(
          "Report evidence, forecast context, and imagery are separate layers.",
        )}
      </p>
    </div>
  );
}
