"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import { Button } from "@/components/ui/button";
import {
  COASTAL_AREA_IDS,
  type CoastalAreaId,
  type ReviewerCoastalMapResponse,
} from "@/contracts/coastal-brief";
import {
  getReviewerCoastalMap,
  ReviewerCoastalMapApiError,
} from "./reviewer-coastal-map-api";
import {
  getReviewerIssueGrid,
  IssueGridApiError,
  type IssueGridCell,
  type IssueLayer,
  type IssueGridResponse,
} from "./issue-grid-api";
import type { CoastalMapMarker } from "./issue-grid-renderer";

type MapRendererProps = {
  cells: IssueGridCell[];
  coastalAreas: CoastalMapMarker[];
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
const ISSUE_REFRESH_MS = 5 * 60 * 1_000;
const FORECAST_REFRESH_MS = 30 * 60 * 1_000;
const AREA_MAP_ANCHORS: Record<CoastalAreaId, [number, number]> = {
  mombasa: [39.7, -4.1],
  kilifi: [39.9, -3.7],
  kwale: [39.6, -4.3],
  lamu: [40.8, -2.3],
};
const areaLabels: Record<CoastalAreaId, MessageKey> = {
  mombasa: "Mombasa coast",
  kilifi: "Kilifi coast",
  kwale: "Kwale coast",
  lamu: "Lamu coast",
};

export function ReviewerIssueMap() {
  const { t, locale } = useReporterLocale();
  const currentMonth = useMemo(() => currentNairobiMonth(), []);
  const [fromMonth, setFromMonth] = useState(() =>
    shiftMonth(currentMonth, -11),
  );
  const [toMonth, setToMonth] = useState(currentMonth);
  const [response, setResponse] = useState<IssueGridResponse | null>(null);
  const [coastalMap, setCoastalMap] =
    useState<ReviewerCoastalMapResponse | null>(null);
  const [coastalLoading, setCoastalLoading] = useState(true);
  const [coastalError, setCoastalError] = useState(false);
  const [coastalCheckedAt, setCoastalCheckedAt] = useState<string | null>(null);
  const [issueCheckedAt, setIssueCheckedAt] = useState<string | null>(null);
  const [hotspotNoticeCount, setHotspotNoticeCount] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [selectedLayer, setSelectedLayer] = useState<IssueLayer | "all">("all");
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [showIssueCells, setShowIssueCells] = useState(true);
  const [showForecastMarkers, setShowForecastMarkers] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState(false);
  const [MapRenderer, setMapRenderer] =
    useState<ComponentType<MapRendererProps> | null>(null);
  const loadVersion = useRef(0);
  const coastalRequestActive = useRef(false);
  const translateRef = useRef(t);
  useEffect(() => {
    translateRef.current = t;
  }, [t]);
  const knownEligibleCells = useRef<Set<string> | null>(null);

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
  const localeTag = locale === "sw" ? "sw-KE" : "en-KE";
  const coastalMarkers = useMemo<CoastalMapMarker[]>(
    () =>
      COASTAL_AREA_IDS.map((area) => {
        const entry = coastalMap?.areas.find((item) => item.area === area);
        const brief = entry?.status === "available" ? entry.brief : null;
        const latest = brief?.hours[0];
        const metrics = [
          latest?.marine?.waveHeightM == null
            ? null
            : `${formatMapNumber(latest.marine.waveHeightM, localeTag)} m`,
          latest?.weather?.windSpeedKph == null
            ? null
            : `${formatMapNumber(latest.weather.windSpeedKph, localeTag)} km/h`,
        ].filter((value): value is string => value !== null);
        return {
          area,
          label: t(areaLabels[area]),
          details:
            metrics.length > 0
              ? metrics.join(" · ")
              : t("Forecast unavailable"),
          status: entry?.status === "available" ? "available" : "unavailable",
          coordinates: AREA_MAP_ANCHORS[area],
        };
      }),
    [coastalMap, localeTag, t],
  );

  const refreshIssueGrid = useCallback(
    async (announceNewCells: boolean) => {
      const version = ++loadVersion.current;
      try {
        const result = await getReviewerIssueGrid(fromMonth, toMonth);
        if (version !== loadVersion.current) return;
        const currentCells = result.cells.filter(
          (cell) => cell.month === currentMonth,
        );
        const nextKeys = new Set(currentCells.map(issueCellKey));
        const known = knownEligibleCells.current;
        if (announceNewCells && known) {
          const newCount = [...nextKeys].filter(
            (key) => !known.has(key),
          ).length;
          if (newCount > 0) setHotspotNoticeCount((count) => count + newCount);
        }
        knownEligibleCells.current = new Set([...(known ?? []), ...nextKeys]);
        setResponse(result);
        setIssueCheckedAt(new Date().toISOString());
        setError(null);
      } catch (requestError) {
        if (version !== loadVersion.current) return;
        setError(
          requestError instanceof IssueGridApiError
            ? requestError.message
            : translateRef.current(
                "Could not load the reviewer issue map. Please try again.",
              ),
        );
      } finally {
        if (version === loadVersion.current) setLoading(false);
      }
    },
    [currentMonth, fromMonth, toMonth],
  );

  const refreshCoastalMap = useCallback(async () => {
    if (coastalRequestActive.current) return;
    coastalRequestActive.current = true;
    setCoastalLoading(true);
    try {
      const result = await getReviewerCoastalMap();
      setCoastalMap(result);
      setCoastalCheckedAt(result.checkedAt);
      setCoastalError(false);
    } catch (requestError) {
      setCoastalError(true);
      if (requestError instanceof ReviewerCoastalMapApiError) {
        setCoastalLoading(false);
      }
    } finally {
      setCoastalLoading(false);
      coastalRequestActive.current = false;
    }
  }, []);

  useEffect(() => {
    knownEligibleCells.current = null;
    void refreshIssueGrid(false);
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshIssueGrid(true);
    };
    const interval = window.setInterval(refresh, ISSUE_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      loadVersion.current += 1;
    };
  }, [refreshIssueGrid]);

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refreshCoastalMap(), 0);
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshCoastalMap();
    };
    const interval = window.setInterval(refresh, FORECAST_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refreshCoastalMap]);

  useEffect(() => {
    let active = true;
    void import("./issue-grid-renderer")
      .then((rendererModule) => {
        if (active) setMapRenderer(() => rendererModule.IssueGridRenderer);
      })
      .catch(() => {
        if (active) setMapError(true);
      })
      .finally(() => {
        if (active) setMapLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
            onChange={(event) => {
              knownEligibleCells.current = null;
              setHotspotNoticeCount(0);
              setLoading(true);
              setError(null);
              setResponse(null);
              setSelectedMonth(null);
              setSelectedCellId(null);
              setFromMonth(event.currentTarget.value);
            }}
            type="month"
            value={fromMonth}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-ink">
          {t("To month")}
          <input
            className={inputClassName}
            min={fromMonth}
            onChange={(event) => {
              knownEligibleCells.current = null;
              setHotspotNoticeCount(0);
              setLoading(true);
              setError(null);
              setResponse(null);
              setSelectedMonth(null);
              setSelectedCellId(null);
              setToMonth(event.currentTarget.value);
            }}
            type="month"
            value={toMonth}
          />
        </label>
        <Button
          size="compact"
          disabled={loading || !fromMonth || !toMonth}
          onClick={() => void refreshIssueGrid(true)}
          type="button"
        >
          {loading
            ? t("Loading issue map…")
            : response
              ? t("Refresh issue data")
              : t("Load issues")}
        </Button>
      </section>
      <p className="text-xs text-ink-muted">
        {t("Issue data refreshes every 5 minutes while this map is visible.")}{" "}
        {issueCheckedAt
          ? t("Last checked at {time} EAT", {
              time: formatMapDateTime(issueCheckedAt, localeTag),
            })
          : t("Issue data has not been checked yet.")}
      </p>

      <p className="border-l-4 border-[var(--color-signal)] bg-[#fff7e8] px-4 py-3 text-sm leading-6 text-[#6f481d]">
        {t(
          "Only 1 km cells with at least 5 distinct reporters per month and issue layer are returned. Smaller groups are suppressed. Exact coordinates, reporter identities, photos, and descriptions are not sent to this map.",
        )}
      </p>

      {hotspotNoticeCount > 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
          role="status"
        >
          <p>
            {hotspotNoticeCount === 1
              ? t("A new hotspot cell now meets the reporting threshold.")
              : t(
                  "New hotspot cells now meet the reporting threshold ({count}).",
                  {
                    count: hotspotNoticeCount,
                  },
                )}{" "}
            {t("This notice is in-app only and is not a safety alert.")}{" "}
            {t(
              "It marks submitted reports or observations, not a confirmed incident.",
            )}
          </p>
          <Button
            onClick={() => setHotspotNoticeCount(0)}
            size="compact"
            variant="secondary"
          >
            {t("Cancel")}
          </Button>
        </div>
      ) : null}

      <section
        aria-labelledby="coastal-context-heading"
        className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6"
      >
        <div>
          <p className="text-sm font-semibold text-brand-strong">
            {t("Environmental context")}
          </p>
          <h2
            className="mt-1 text-xl font-semibold tracking-tight text-ocean-deep"
            id="coastal-context-heading"
          >
            {t("Latest coastal forecast by broad area")}
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-ink-muted">
            {t(
              "Wave forecasts use ECMWF WAM and weather forecasts use ECMWF IFS via Open-Meteo. These short-range model values are context only, not measurements, climate trends, or safety guidance.",
            )}
          </p>
          <p className="mt-1 text-xs leading-5 text-ink-muted">
            {t(
              "Map markers are approximate broad-area anchors, not landing sites or sensor locations.",
            )}
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {coastalMarkers.map((marker) => {
            const entry = coastalMap?.areas.find(
              (item) => item.area === marker.area,
            );
            const brief = entry?.status === "available" ? entry.brief : null;
            const hour = brief?.hours[0];
            return (
              <li
                className="rounded-xl border border-border bg-canvas p-4"
                key={marker.area}
              >
                <h3 className="font-semibold text-ocean-deep">
                  {marker.label}
                </h3>
                {brief && hour ? (
                  <>
                    <p className="mt-2 text-lg font-semibold text-ink">
                      {hour.marine?.waveHeightM == null
                        ? "—"
                        : `${formatMapNumber(hour.marine.waveHeightM, localeTag)} m`}
                      <span className="px-2 text-sm font-normal text-ink-muted">
                        {t("waves")}
                      </span>
                    </p>
                    <p className="text-sm text-ink-muted">
                      {hour.weather?.windSpeedKph == null
                        ? "—"
                        : `${formatMapNumber(hour.weather.windSpeedKph, localeTag)} km/h`}{" "}
                      {t("wind")}
                    </p>
                    <p className="mt-2 text-xs text-ink-muted">
                      {t("Valid at {time} EAT", {
                        time: formatMapDateTime(hour.validAt, localeTag),
                      })}
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-amber-900">
                    {coastalLoading
                      ? t("Loading forecast…")
                      : t("Forecast unavailable")}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <p className="text-xs leading-5 text-ink-muted">
          {coastalCheckedAt
            ? t("Forecast checked at {time} EAT", {
                time: formatMapDateTime(coastalCheckedAt, localeTag),
              })
            : coastalLoading
              ? t("Loading forecast…")
              : t("Forecast unavailable")}
          {coastalError
            ? ` · ${t("Refresh failed; the displayed forecast may be stale.")}`
            : ` · ${t("Forecast refreshes every 30 minutes while this map is visible.")}`}
        </p>
        <p className="rounded-lg border border-dashed border-border bg-canvas px-3 py-2 text-sm text-ink-muted">
          {t(
            "Satellite imagery and climate datasets are not connected. No imagery is shown until an approved Google Earth Engine project and source are available.",
          )}
        </p>
        <Button
          disabled={coastalLoading}
          onClick={() => void refreshCoastalMap()}
          size="compact"
          variant="secondary"
        >
          {coastalLoading ? t("Refreshing forecast…") : t("Refresh forecast")}
        </Button>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium">
          <a
            className="text-brand-strong underline underline-offset-2"
            href="https://open-meteo.com/"
            rel="noreferrer"
            target="_blank"
          >
            {t("Data served by Open-Meteo")}
          </a>
          <a
            className="text-brand-strong underline underline-offset-2"
            href="https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-wam"
            rel="noreferrer"
            target="_blank"
          >
            {t("ECMWF WAM wave model")}
          </a>
          <a
            className="text-brand-strong underline underline-offset-2"
            href="https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-ifs"
            rel="noreferrer"
            target="_blank"
          >
            {t("ECMWF IFS weather model")}
          </a>
          <a
            className="text-brand-strong underline underline-offset-2"
            href="https://meteo.go.ke/our-products/daily-marine-forecast/"
            rel="noreferrer"
            target="_blank"
          >
            {t("Official KMD marine guidance")}
          </a>
        </div>
        <p className="text-xs leading-5 text-ink-muted">
          {t(
            "The map loads Stadia basemap tiles; the provider receives your IP address and viewed area. Only thresholded aggregate cells are placed on the map; no report payload is sent to the tile provider.",
          )}
        </p>
        {mapLoading ? (
          <p className="text-sm text-ink-muted" role="status">
            {t("Loading map…")}
          </p>
        ) : null}
        {mapError ? (
          <p className="text-sm font-medium text-amber-900" role="alert">
            {t(
              "Map tiles are unavailable. Use the aggregated cell list below.",
            )}
          </p>
        ) : null}
        <fieldset className="rounded-xl border border-border bg-canvas p-4">
          <legend className="px-1 text-sm font-semibold text-ink">
            {t("Map layers")}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-ink">
              <input
                checked={showIssueCells}
                className="size-5 accent-[var(--color-brand)]"
                onChange={(event) =>
                  setShowIssueCells(event.currentTarget.checked)
                }
                type="checkbox"
              />
              {t("Privacy-thresholded report cells")}
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-ink">
              <input
                checked={showForecastMarkers}
                className="size-5 accent-[var(--color-brand)]"
                onChange={(event) =>
                  setShowForecastMarkers(event.currentTarget.checked)
                }
                type="checkbox"
              />
              {t("Broad-area forecast markers")}
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-ink-muted">
              <input
                checked={false}
                className="size-5"
                disabled
                readOnly
                type="checkbox"
              />
              {t("Satellite imagery — not connected")}
            </label>
          </div>
          <p className="mt-3 border-l-4 border-signal bg-sand/60 px-3 py-2 text-sm leading-6 text-ink">
            {t(
              "Satellite imagery needs an approved Google Earth Engine project and source, or a separately approved imagery provider. No satellite scenes are shown or substituted here.",
            )}
          </p>
        </fieldset>
        {MapRenderer ? (
          <div className="overflow-hidden rounded-xl border border-border bg-canvas p-2">
            <MapRenderer
              cells={showIssueCells ? visibleCells : []}
              coastalAreas={showForecastMarkers ? coastalMarkers : []}
              label={t("Reviewer aggregation map")}
              onError={() => setMapError(true)}
              onSelect={setSelectedCellId}
              selectedCellId={selectedCell?.cellId ?? null}
            />
          </div>
        ) : null}
      </section>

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
                  <option value="">{t("All available months")}</option>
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

function issueCellKey(cell: IssueGridCell): string {
  return `${cell.month}:${cell.cellId}:${cell.layer}`;
}

function formatMapNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

function formatMapDateTime(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Africa/Nairobi",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function shiftMonth(value: string, offset: number): string {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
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
