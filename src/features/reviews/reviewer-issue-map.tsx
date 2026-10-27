"use client";

import { useMemo, useState, type ComponentType } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  getReviewerIssueGrid,
  IssueGridApiError,
  type IssueGridCell,
  type IssueLayer,
  type IssueGridResponse,
} from "./issue-grid-api";

type MapRendererProps = {
  cells: IssueGridCell[];
  selectedCellId: string | null;
  onSelect: (cellId: string) => void;
  onError: () => void;
  label: string;
};

const LAYERS: IssueLayer[] = [
  "waste_verified",
  "waste_pending",
  "waste_rejected",
  "observation_pollution",
  "observation_hazard",
  "observation_species_sighting",
  "observation_other",
];

const inputClassName =
  "min-h-11 rounded border border-border bg-surface px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function ReviewerIssueMap() {
  const { t, locale } = useReporterLocale();
  const currentMonth = useMemo(() => currentNairobiMonth(), []);
  const [fromMonth, setFromMonth] = useState(currentMonth);
  const [toMonth, setToMonth] = useState(currentMonth);
  const [response, setResponse] = useState<IssueGridResponse | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [selectedLayer, setSelectedLayer] = useState<IssueLayer | "all">("all");
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [MapRenderer, setMapRenderer] =
    useState<ComponentType<MapRendererProps> | null>(null);

  const months = useMemo(
    () => [...new Set(response?.cells.map((cell) => cell.month) ?? [])].sort(),
    [response],
  );
  const visibleCells = useMemo(
    () =>
      (response?.cells ?? []).filter(
        (cell) =>
          (selectedMonth === null || cell.month === selectedMonth) &&
          (selectedLayer === "all" || cell.layer === selectedLayer),
      ),
    [response, selectedLayer, selectedMonth],
  );
  const selectedRows = selectedCellId
    ? visibleCells.filter((cell) => cell.cellId === selectedCellId)
    : [];
  const selectedCell = selectedRows[0] ?? visibleCells[0] ?? null;

  async function loadIssueGrid() {
    setLoading(true);
    setError(null);
    setMapOpen(false);
    setMapError(false);
    try {
      const result = await getReviewerIssueGrid(fromMonth, toMonth);
      setResponse(result);
      setSelectedMonth(result.cells.at(-1)?.month ?? null);
      setSelectedCellId(null);
    } catch (requestError) {
      setResponse(null);
      setError(
        requestError instanceof IssueGridApiError
          ? requestError.message
          : t("Could not load the reviewer issue map. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }

  async function openMap() {
    if (mapLoading) return;
    setMapError(false);
    setMapLoading(true);
    try {
      const rendererModule = await import("./issue-grid-renderer");
      setMapRenderer(() => rendererModule.IssueGridRenderer);
      setMapOpen(true);
    } catch {
      setMapError(true);
    } finally {
      setMapLoading(false);
    }
  }

  const sortedCells = [...visibleCells].sort(
    (left, right) => right.reportCount - left.reportCount,
  );

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-medium text-[var(--color-ink-muted)]">
          {t("Reviewer workspace")}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          {t("Reviewer issue map")}
        </h1>
        <p className="mt-3 max-w-3xl leading-7 text-[var(--color-ink-muted)]">
          {t(
            "Explore coarse monthly aggregates of reviewed waste reports and reporter-submitted environmental observations. Unreviewed data is not verified.",
          )}
        </p>
      </header>

      <section
        aria-label={t("Map date range")}
        className="flex flex-wrap items-end gap-4 border border-border bg-surface p-4"
      >
        <label className="grid gap-1 text-sm font-semibold text-ink">
          {t("From month")}
          <input
            className={inputClassName}
            max={toMonth}
            onChange={(event) => setFromMonth(event.currentTarget.value)}
            type="month"
            value={fromMonth}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-ink">
          {t("To month")}
          <input
            className={inputClassName}
            min={fromMonth}
            onChange={(event) => setToMonth(event.currentTarget.value)}
            type="month"
            value={toMonth}
          />
        </label>
        <button
          className="min-h-11 rounded bg-[var(--color-brand)] px-4 py-2 font-semibold text-white hover:bg-[var(--color-brand-strong)] disabled:opacity-60"
          disabled={loading || !fromMonth || !toMonth}
          onClick={() => void loadIssueGrid()}
          type="button"
        >
          {loading ? t("Loading issue map…") : t("Load issues")}
        </button>
      </section>

      <p className="border-l-4 border-[var(--color-signal)] bg-[#fff7e8] px-4 py-3 text-sm leading-6 text-[#6f481d]">
        {t(
          "Only 1 km cells with at least 5 distinct reporters per month and issue layer are returned. Smaller groups are suppressed. Exact coordinates, reporter identities, photos, and descriptions are not sent to this map.",
        )}
      </p>

      {error ? (
        <p className="text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}

      {response && response.cells.length === 0 ? (
        <p className="border border-dashed border-border bg-surface p-6 text-[var(--color-ink-muted)]">
          {t(
            "No eligible issue cells in this period. Suppressed cells are omitted for privacy.",
          )}
        </p>
      ) : null}

      {response && response.cells.length > 0 ? (
        <>
          <section className="flex flex-wrap items-end gap-4">
            {months.length > 1 ? (
              <label className="grid gap-1 text-sm font-semibold text-ink">
                {t("Calendar month")}
                <select
                  className={inputClassName}
                  onChange={(event) =>
                    setSelectedMonth(event.currentTarget.value)
                  }
                  value={selectedMonth ?? ""}
                >
                  {months.map((month) => (
                    <option key={month} value={month}>
                      {formatMonth(month, locale)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="grid gap-1 text-sm font-semibold text-ink">
              {t("Issue layer")}
              <select
                className={inputClassName}
                onChange={(event) =>
                  setSelectedLayer(
                    event.currentTarget.value as IssueLayer | "all",
                  )
                }
                value={selectedLayer}
              >
                <option value="all">{t("All issue layers")}</option>
                {LAYERS.map((layer) => (
                  <option key={layer} value={layer}>
                    {layerLabel(layer, t)}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {visibleCells.length === 0 ? (
            <p
              className="border border-dashed border-border bg-surface p-4 text-sm text-[var(--color-ink-muted)]"
              role="status"
            >
              {t("No eligible cells for this month and issue layer.")}
            </p>
          ) : null}

          <section aria-label={t("Aggregated issue cells")}>
            <p className="mb-3 text-sm leading-6 text-[var(--color-ink-muted)]">
              {t(
                "Opening the map sends your IP address and viewed map area to Stadia Maps. Only thresholded aggregate cells are displayed; no report payload is sent to the tile provider.",
              )}
            </p>
            <button
              className="min-h-11 rounded border border-border bg-surface px-4 py-2 font-semibold text-ink hover:bg-surface-muted"
              disabled={mapLoading || visibleCells.length === 0}
              onClick={() => {
                if (mapOpen) setMapOpen(false);
                else void openMap();
              }}
              type="button"
            >
              {mapLoading
                ? t("Loading map…")
                : mapOpen
                  ? t("Close map")
                  : t("Open map")}
            </button>
            {mapError ? (
              <p
                className="mt-3 text-sm font-medium text-amber-900"
                role="alert"
              >
                {t(
                  "Map tiles are unavailable. Use the aggregated cell list below.",
                )}
              </p>
            ) : null}
            {mapOpen && MapRenderer && visibleCells.length > 0 ? (
              <div className="mt-3 border border-border bg-surface p-2">
                <MapRenderer
                  cells={visibleCells}
                  label={t("Reviewer aggregation map")}
                  onError={() => setMapError(true)}
                  onSelect={setSelectedCellId}
                  selectedCellId={selectedCell?.cellId ?? null}
                />
              </div>
            ) : null}
          </section>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section aria-labelledby="eligible-cells-heading">
              <h2
                className="text-lg font-semibold text-ink"
                id="eligible-cells-heading"
              >
                {t("Eligible aggregated cells")}
              </h2>
              <ul className="mt-3 divide-y divide-border border-y border-border bg-surface">
                {sortedCells.map((cell) => (
                  <li key={`${cell.month}:${cell.cellId}:${cell.layer}`}>
                    <button
                      aria-pressed={selectedCell?.cellId === cell.cellId}
                      className="flex min-h-16 w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"
                      onClick={() => setSelectedCellId(cell.cellId)}
                      type="button"
                    >
                      <span>
                        <span className="block font-semibold text-ink">
                          {layerLabel(cell.layer, t)}
                        </span>
                        <span className="text-sm text-[var(--color-ink-muted)]">
                          {formatMonth(cell.month, locale)} · {t("Cell")}{" "}
                          {cell.cellId}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-sm text-ink">
                        <span className="block font-semibold">
                          {cell.reportCount} {t("reports")}
                        </span>
                        <span className="text-[var(--color-ink-muted)]">
                          {cell.distinctReporterCount} {t("reporters")}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <aside
              aria-label={t("Selected issue cell")}
              className="h-fit border border-border bg-surface p-5"
            >
              <h2 className="font-semibold text-ink">
                {t("Selected cell summary")}
              </h2>
              {selectedCell ? (
                <>
                  <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
                    {t("Grid cell")}: {selectedCell.cellId}
                  </p>
                  <ul className="mt-3 divide-y divide-border text-sm">
                    {(selectedRows.length > 0
                      ? selectedRows
                      : [selectedCell]
                    ).map((cell) => (
                      <li
                        className="space-y-1 py-3"
                        key={`${cell.month}:${cell.cellId}:${cell.layer}`}
                      >
                        <p className="font-semibold text-ink">
                          {layerLabel(cell.layer, t)}
                        </p>
                        <p className="text-[var(--color-ink-muted)]">
                          {formatMonth(cell.month, locale)} · {cell.reportCount}{" "}
                          {t("reports")} · {cell.distinctReporterCount}{" "}
                          {t("reporters")}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
                  {t("Choose an eligible cell to inspect its aggregate.")}
                </p>
              )}
              <p className="mt-4 border-t border-border pt-3 text-xs leading-5 text-[var(--color-ink-muted)]">
                {t(
                  "A verified report is a reviewer decision only. It does not indicate cleanup, enforcement, or incident resolution.",
                )}
              </p>
            </aside>
          </div>
        </>
      ) : null}
    </div>
  );
}

function layerLabel(
  layer: IssueLayer,
  t: (message: MessageKey) => string,
): string {
  switch (layer) {
    case "waste_verified":
      return t("Verified waste reports");
    case "waste_pending":
      return t("Waste reports awaiting review");
    case "waste_rejected":
      return t("Rejected waste reports");
    case "observation_pollution":
      return t("Reporter pollution observations");
    case "observation_hazard":
      return t("Reporter hazard observations");
    case "observation_species_sighting":
      return t("Reporter species sightings");
    case "observation_other":
      return t("Other reporter observations");
  }
}

function formatMonth(value: string, locale: string): string {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-KE" : "en-KE", {
    month: "long",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(Date.UTC(year!, month! - 1, 15)));
}

function currentNairobiMonth(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Africa/Nairobi",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
}
