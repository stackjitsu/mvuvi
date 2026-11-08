"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type ReactNode,
} from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { GroundsMapProps } from "./grounds-map";
import {
  defaultPeriod,
  formatMonth,
  formatNumber,
  trendSeries,
  type MonthRow,
  type SpeciesRow,
  type TrendSeries,
} from "./trip-analytics-format";

// BMU trip analytics: CPUE roll-ups and the fishing-grounds grid. Shows what
// was recorded at this BMU, with its base (trips, hours). It makes no claim
// about stock health. Grounds come back from the API as cells only.

type CpueGroup = {
  trips: number;
  hours: number;
  simulatedTrips: number;
  enoughTrips: boolean;
  species: SpeciesRow[];
};

export type CpueData = {
  period: { from: string; to: string };
  site: CpueGroup;
  byMonth: Array<CpueGroup & MonthRow>;
  byVessel: Array<
    CpueGroup & {
      vesselId: string;
      vessel: { label: string; registrationRef: string } | null;
    }
  >;
  counts: {
    tripsInPeriod: number;
    openTrips: number;
    includedTrips: number;
    excludedTrips: number;
    excludedWithoutLanding: number;
    excludedInvalidHours: number;
    unverifiedLandingTrips: number;
    simulatedTrips: number;
  };
  minTrips: number;
  speciesOptions: string[];
  simulated: boolean;
  truncated: boolean;
};

export type GroundsCell = {
  id: string;
  latIndex: number;
  lonIndex: number;
  south: number;
  west: number;
  north: number;
  east: number;
  vessels: number;
  positions: number;
  hoursShare: number;
  simulated: boolean;
};

export type GroundsData = {
  scope: "home" | "shared";
  cells: GroundsCell[];
  minVessels: number;
  suppressedCells: number;
  totalCells: number;
  positionsCounted: number;
  tripsInPeriod: number;
  simulated: boolean;
  truncated: boolean;
};

type Filters = {
  from: string;
  to: string;
  species: string;
  vesselId: string;
  view: "shared" | "home";
};

const SHARED_MIN_VESSELS = 3;
const MAX_TRIPS = 5000;

function analyticsUrl(siteId: string, path: string, params: URLSearchParams) {
  return `/api/v1/bmu/sites/${encodeURIComponent(siteId)}/analytics/${path}?${params}`;
}

async function getJson<T>(url: string, fallback: string): Promise<T> {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(body?.error?.message ?? fallback);
  }
  return (await response.json()) as T;
}

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-base text-ink";
const cellClass = "border-b border-border px-2 py-1.5 align-top";

function SimulatedNotice() {
  const { t } = useReporterLocale();
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
      <Badge variant="warning">{t("Simulated")}</Badge>
      {t("Includes simulated tracker data. Not real vessel effort.")}
    </p>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums text-ink">
        {children}
      </dd>
    </div>
  );
}

export function TripAnalytics({
  siteId,
  vessels,
}: {
  siteId: string;
  vessels: Array<{ id: string; label: string; registrationRef: string }>;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const [initial] = useState(() => defaultPeriod(new Date()));
  const [filters, setFilters] = useState<Filters>({
    ...initial,
    species: "",
    vesselId: "",
    view: "shared",
  });
  const [cpue, setCpue] = useState<CpueData | null>(null);
  const [grounds, setGrounds] = useState<GroundsData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef(0);

  const load = useCallback(
    async (applied: Filters) => {
      const current = ++request.current;
      setLoading(true);
      setError("");
      const base = new URLSearchParams({ from: applied.from, to: applied.to });
      if (applied.species) base.set("species", applied.species);
      const cpueParams = new URLSearchParams(base);
      if (applied.vesselId) cpueParams.set("vesselId", applied.vesselId);
      const groundsParams = new URLSearchParams(base);
      groundsParams.set(
        "minVessels",
        applied.view === "home" ? "1" : String(SHARED_MIN_VESSELS),
      );
      const fallback = t("Analytics could not be loaded.");
      try {
        const [cpueData, groundsData] = await Promise.all([
          getJson<CpueData>(analyticsUrl(siteId, "cpue", cpueParams), fallback),
          getJson<GroundsData>(
            analyticsUrl(siteId, "grounds", groundsParams),
            fallback,
          ),
        ]);
        if (current !== request.current) return;
        setCpue(cpueData);
        setGrounds(groundsData);
      } catch (cause) {
        if (current !== request.current) return;
        setError(cause instanceof Error ? cause.message : fallback);
      } finally {
        if (current === request.current) setLoading(false);
      }
    },
    [siteId, t],
  );

  useEffect(() => {
    const first = window.setTimeout(() => void load(filters), 0);
    return () => window.clearTimeout(first);
    // Load once per site; later loads come from the filter form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: Filters = {
      from: String(form.get("from") || initial.from),
      to: String(form.get("to") || initial.to),
      species: String(form.get("species") ?? ""),
      vesselId: String(form.get("vesselId") ?? ""),
      view: form.get("view") === "home" ? "home" : "shared",
    };
    setFilters(next);
    void load(next);
  }

  const speciesOptions = cpue?.speciesOptions ?? [];
  return (
    <section aria-labelledby="trip-analytics-heading" className="space-y-4">
      <div>
        <h2
          className="text-xl font-semibold text-ink"
          id="trip-analytics-heading"
        >
          {t("Trip analytics")}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-muted">
          {t(
            "Catch per hour at sea (CPUE) and fishing-grounds cells from trips recorded at this BMU. These figures describe recorded trips only; they do not show stock health.",
          )}
        </p>
        <p className="mt-1 max-w-3xl text-sm text-ink-muted">
          {t(
            "CPUE changes from month to month need many trips before they mean anything. Weather, gear, crew and how many boats went out all change the figure.",
          )}
        </p>
      </div>
      <form
        aria-label={t("Analytics filters")}
        className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
        onSubmit={submit}
      >
        <label className="block text-sm text-ink">
          {t("Period from")}
          <input
            className={inputClass}
            defaultValue={filters.from}
            name="from"
            type="date"
          />
        </label>
        <label className="block text-sm text-ink">
          {t("Period to")}
          <input
            className={inputClass}
            defaultValue={filters.to}
            name="to"
            type="date"
          />
        </label>
        <label className="block text-sm text-ink">
          {t("Species")}
          <select
            className={inputClass}
            defaultValue={filters.species}
            key={speciesOptions.join("|")}
            name="species"
          >
            <option value="">{t("All species")}</option>
            {speciesOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-ink">
          {t("Vessel")}
          <select
            className={inputClass}
            defaultValue={filters.vesselId}
            name="vesselId"
          >
            <option value="">{t("All vessels")}</option>
            {vessels.map((vessel) => (
              <option key={vessel.id} value={vessel.id}>
                {vessel.label} · {vessel.registrationRef}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-ink">
          {t("Grounds view")}
          <select
            className={inputClass}
            defaultValue={filters.view}
            name="view"
          >
            <option value="shared">
              {t("Shared view: only cells with {count} or more vessels", {
                count: SHARED_MIN_VESSELS,
              })}
            </option>
            <option value="home">
              {t("This BMU's own vessels: all cells")}
            </option>
          </select>
        </label>
        <div className="sm:col-span-2 lg:col-span-5">
          <Button disabled={loading} size="compact" type="submit">
            {loading ? t("Loading analytics…") : t("Show analytics")}
          </Button>
        </div>
      </form>
      {error && (
        <p
          className="rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      {!cpue && !error && (
        <p className="text-sm text-ink-muted">{t("Loading analytics…")}</p>
      )}
      {cpue && <CpueSection data={cpue} dateLocale={dateLocale} />}
      {grounds && <GroundsSection data={grounds} dateLocale={dateLocale} />}
    </section>
  );
}

// ---------------------------------------------------------------- CPUE

function KgPerHour({
  row,
  enough,
  dateLocale,
}: {
  row: SpeciesRow;
  enough: boolean;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  if (!enough || row.kgPerHour === null)
    return <span className="text-ink-muted">{t("Not enough trips")}</span>;
  return <>{formatNumber(row.kgPerHour, dateLocale, 2)}</>;
}

function CpueSection({
  data,
  dateLocale,
}: {
  data: CpueData;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  const { counts, site } = data;
  const series = trendSeries(data.byMonth);
  return (
    <div className="space-y-4">
      {data.simulated && <SimulatedNotice />}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label={t("Trips counted")}>
          {counts.includedTrips.toLocaleString(dateLocale)}
        </Stat>
        <Stat label={t("Hours at sea")}>
          {formatNumber(site.hours, dateLocale)}
        </Stat>
        <Stat label={t("Excluded trips")}>
          {counts.excludedTrips.toLocaleString(dateLocale)}
        </Stat>
        <Stat label={t("At sea")}>
          {counts.openTrips.toLocaleString(dateLocale)}
        </Stat>
      </dl>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
        <li>
          {t(
            "{count} finished trips have no linked landing (or no valid hours at sea) and are left out of CPUE.",
            { count: counts.excludedTrips.toLocaleString(dateLocale) },
          )}
        </li>
        {counts.openTrips > 0 && (
          <li>
            {t("{count} trips are still at sea and not counted yet.", {
              count: counts.openTrips.toLocaleString(dateLocale),
            })}
          </li>
        )}
        {counts.unverifiedLandingTrips > 0 && (
          <li>
            {t(
              "{count} counted trips have a landing that is not verified yet.",
              {
                count: counts.unverifiedLandingTrips.toLocaleString(dateLocale),
              },
            )}
          </li>
        )}
        {data.truncated && (
          <li>
            {t("Only the latest {count} trips were used.", {
              count: MAX_TRIPS.toLocaleString(dateLocale),
            })}
          </li>
        )}
      </ul>
      {!site.enoughTrips && (
        <p
          className="rounded-lg border border-waiting/40 bg-waiting-soft p-3 text-sm text-ink"
          role="status"
        >
          <strong>{t("Not enough trips")}.</strong>{" "}
          {t(
            "Fewer than {count} returned trips with a linked landing in this period. Figures are shown with their base but should not be read as a trend.",
            { count: data.minTrips },
          )}
        </p>
      )}
      {counts.includedTrips === 0 ? (
        <p className="text-sm text-ink-muted">
          {t("No returned trips with a linked landing in this period.")}
        </p>
      ) : (
        <>
          <p className="max-w-3xl text-xs text-ink-muted">
            {t(
              "CPUE is total landed net kg divided by total hours at sea of every counted trip in the row, so trips that did not land a species still count as effort.",
            )}
          </p>
          <TableBlock title={t("CPUE by species")}>
            <thead>
              <tr>
                <th className={cellClass}>{t("Species")}</th>
                <th className={cellClass}>{t("Net kg")}</th>
                <th className={cellClass}>{t("Trips with species")}</th>
                <th className={cellClass}>{t("Trips counted")}</th>
                <th className={cellClass}>{t("Hours at sea")}</th>
                <th className={cellClass}>{t("kg per hour")}</th>
              </tr>
            </thead>
            <tbody>
              {site.species.map((row) => (
                <tr key={row.speciesName}>
                  <td className={cellClass}>{row.speciesName}</td>
                  <td className={cellClass}>
                    {formatNumber(row.netKg, dateLocale)}
                  </td>
                  <td className={cellClass}>{row.tripsWithSpecies}</td>
                  <td className={cellClass}>{site.trips}</td>
                  <td className={cellClass}>
                    {formatNumber(site.hours, dateLocale)}
                  </td>
                  <td className={cellClass}>
                    <KgPerHour
                      dateLocale={dateLocale}
                      enough={site.enoughTrips}
                      row={row}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </TableBlock>
          <TrendCharts
            dateLocale={dateLocale}
            minTrips={data.minTrips}
            series={series}
          />
          <GroupTable
            dateLocale={dateLocale}
            firstHeader={t("Month")}
            rows={data.byMonth.map((row) => ({
              key: row.month,
              label: formatMonth(row.month, dateLocale),
              group: row,
            }))}
            title={t("CPUE by month")}
          />
          <GroupTable
            dateLocale={dateLocale}
            firstHeader={t("Vessel")}
            rows={data.byVessel.map((row) => ({
              key: row.vesselId,
              label: row.vessel
                ? `${row.vessel.label} · ${row.vessel.registrationRef}`
                : row.vesselId,
              group: row,
            }))}
            title={t("CPUE by vessel")}
          />
        </>
      )}
    </div>
  );
}

function TableBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="max-w-full overflow-x-auto rounded-xl border border-border bg-surface p-3">
      <table className="w-full text-left text-sm">
        <caption className="pb-2 text-left font-semibold text-ink">
          {title}
        </caption>
        {children}
      </table>
    </div>
  );
}

function GroupTable({
  title,
  firstHeader,
  rows,
  dateLocale,
}: {
  title: string;
  firstHeader: string;
  rows: Array<{ key: string; label: string; group: CpueGroup }>;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  return (
    <TableBlock title={title}>
      <thead>
        <tr>
          <th className={cellClass}>{firstHeader}</th>
          <th className={cellClass}>{t("Trips counted")}</th>
          <th className={cellClass}>{t("Hours at sea")}</th>
          <th className={cellClass}>{t("Species")}</th>
          <th className={cellClass}>{t("Net kg")}</th>
          <th className={cellClass}>{t("kg per hour")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, label, group }) =>
          (group.species.length ? group.species : [null]).map((row, index) => (
            <tr key={`${key}-${row?.speciesName ?? "none"}`}>
              {index === 0 && (
                <>
                  <th
                    className={`${cellClass} font-normal`}
                    rowSpan={Math.max(1, group.species.length)}
                    scope="rowgroup"
                  >
                    {label}
                    {group.simulatedTrips > 0 && (
                      <Badge className="ml-2" variant="warning">
                        {t("Simulated")}
                      </Badge>
                    )}
                  </th>
                  <td
                    className={cellClass}
                    rowSpan={Math.max(1, group.species.length)}
                  >
                    {group.trips}
                  </td>
                  <td
                    className={cellClass}
                    rowSpan={Math.max(1, group.species.length)}
                  >
                    {formatNumber(group.hours, dateLocale)}
                  </td>
                </>
              )}
              <td className={cellClass}>{row?.speciesName ?? "—"}</td>
              <td className={cellClass}>
                {row ? formatNumber(row.netKg, dateLocale) : "—"}
              </td>
              <td className={cellClass}>
                {row ? (
                  <KgPerHour
                    dateLocale={dateLocale}
                    enough={group.enoughTrips}
                    row={row}
                  />
                ) : (
                  "—"
                )}
              </td>
            </tr>
          )),
        )}
      </tbody>
    </TableBlock>
  );
}

const CHART = {
  width: 320,
  height: 140,
  left: 8,
  right: 8,
  top: 22,
  bottom: 24,
};

function TrendCharts({
  series,
  minTrips,
  dateLocale,
}: {
  series: TrendSeries[];
  minTrips: number;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  if (!series.length) return null;
  return (
    <section aria-labelledby="cpue-trend-heading" className="space-y-2">
      <h3 className="font-semibold text-ink" id="cpue-trend-heading">
        {t("CPUE trend by month")}
      </h3>
      <p className="text-xs text-ink-muted">
        {t("Hollow points are months with fewer than {count} trips.", {
          count: minTrips,
        })}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {series.map((item) => (
          <TrendChart
            dateLocale={dateLocale}
            key={item.speciesName}
            series={item}
          />
        ))}
      </div>
    </section>
  );
}

function TrendChart({
  series,
  dateLocale,
}: {
  series: TrendSeries;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  const { width, height, left, right, top, bottom } = CHART;
  const points = series.points;
  const enough = points.filter((point) => point.enoughTrips);
  const max = Math.max(0, ...enough.map((point) => point.kgPerHour));
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (index: number) =>
    left +
    (points.length > 1
      ? (index / (points.length - 1)) * plotWidth
      : plotWidth / 2);
  const y = (value: number) =>
    top + plotHeight - (max > 0 ? (value / max) * plotHeight : 0);
  const baseline = top + plotHeight;
  const path = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => point.enoughTrips)
    .map(
      ({ point, index }, order) =>
        `${order === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(point.kgPerHour).toFixed(1)}`,
    )
    .join(" ");
  const title = t("{species}: kg per hour by month", {
    species: series.speciesName,
  });
  return (
    <figure className="rounded-xl border border-border bg-surface p-3">
      <figcaption className="text-sm font-semibold text-ink">
        {series.speciesName}
      </figcaption>
      <svg
        aria-label={title}
        className="mt-1 h-auto w-full"
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        <line
          className="stroke-border"
          strokeWidth={1}
          x1={left}
          x2={width - right}
          y1={baseline}
          y2={baseline}
        />
        {enough.length > 0 && (
          <text className="fill-ink-muted text-[10px]" x={left} y={12}>
            {`${formatNumber(max, dateLocale, 2)} ${t("kg per hour")}`}
          </text>
        )}
        {enough.length === 0 && (
          <text
            className="fill-ink-muted text-[11px]"
            textAnchor="middle"
            x={width / 2}
            y={top + plotHeight / 2}
          >
            {t("Not enough trips")}
          </text>
        )}
        {path && (
          <path
            className="stroke-brand"
            d={path}
            fill="none"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        )}
        {points.map((point, index) => {
          const label = formatMonth(point.month, dateLocale);
          return (
            <g key={point.month}>
              <circle
                className={
                  point.enoughTrips
                    ? "fill-brand stroke-surface"
                    : "fill-surface stroke-ink-muted"
                }
                cx={x(index)}
                cy={point.enoughTrips ? y(point.kgPerHour) : baseline}
                r={4}
                strokeWidth={2}
              />
              <circle
                cx={x(index)}
                cy={point.enoughTrips ? y(point.kgPerHour) : baseline}
                fill="transparent"
                r={10}
              >
                <title>
                  {point.enoughTrips
                    ? t("{month}: {value} kg per hour from {trips} trips", {
                        month: label,
                        value: formatNumber(point.kgPerHour, dateLocale, 2),
                        trips: point.trips,
                      })
                    : t("{month}: not enough trips ({trips})", {
                        month: label,
                        trips: point.trips,
                      })}
                </title>
              </circle>
            </g>
          );
        })}
        {points.length > 0 && (
          <>
            <text
              className="fill-ink-muted text-[10px]"
              textAnchor="start"
              x={left}
              y={height - 6}
            >
              {formatMonth(points[0].month, dateLocale)}
            </text>
            {points.length > 1 && (
              <text
                className="fill-ink-muted text-[10px]"
                textAnchor="end"
                x={width - right}
                y={height - 6}
              >
                {formatMonth(points[points.length - 1].month, dateLocale)}
              </text>
            )}
          </>
        )}
      </svg>
    </figure>
  );
}

// ---------------------------------------------------------------- grounds

function GroundsSection({
  data,
  dateLocale,
}: {
  data: GroundsData;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  return (
    <section aria-labelledby="grounds-heading" className="space-y-3">
      <h3 className="text-lg font-semibold text-ink" id="grounds-heading">
        {t("Fishing grounds")}
      </h3>
      <p className="max-w-3xl text-sm text-ink-muted">
        {t(
          "Current fixes from returned trips, counted in cells of about 1 km (0.01°). Individual tracks are not shown here.",
        )}
      </p>
      {data.simulated && <SimulatedNotice />}
      {data.scope === "home" ? (
        <p className="rounded-lg border border-waiting/40 bg-waiting-soft p-3 text-sm text-ink">
          {t(
            "Own-vessel cells may identify a single boat's grounds. Do not share this view outside the BMU.",
          )}
        </p>
      ) : (
        <p className="text-sm text-ink" role="status">
          {t(
            "{count} cells with fewer than {min} vessels are hidden to protect fishers' grounds.",
            {
              count: data.suppressedCells.toLocaleString(dateLocale),
              min: data.minVessels,
            },
          )}
        </p>
      )}
      {data.cells.length === 0 ? (
        <p className="text-sm text-ink-muted">
          {t("No cells to show for this period.")}
        </p>
      ) : (
        <>
          <GroundsMapPanel cells={data.cells} />
          <TableBlock title={t("Fishing grounds")}>
            <thead>
              <tr>
                <th className={cellClass}>{t("Grid cell")}</th>
                <th className={cellClass}>{t("Vessels")}</th>
                <th className={cellClass}>{t("Positions")}</th>
                <th className={cellClass}>{t("Hours share")}</th>
              </tr>
            </thead>
            <tbody>
              {data.cells.map((cell) => (
                <tr key={cell.id}>
                  <td className={cellClass}>
                    {cell.south.toFixed(2)}…{cell.north.toFixed(2)},{" "}
                    {cell.west.toFixed(2)}…{cell.east.toFixed(2)}
                    {cell.simulated && (
                      <Badge className="ml-2" variant="warning">
                        {t("Simulated")}
                      </Badge>
                    )}
                  </td>
                  <td className={cellClass}>{cell.vessels}</td>
                  <td className={cellClass}>{cell.positions}</td>
                  <td className={cellClass}>
                    {formatNumber(cell.hoursShare, dateLocale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableBlock>
        </>
      )}
    </section>
  );
}

function GroundsMapPanel({ cells }: { cells: GroundsCell[] }) {
  const { t } = useReporterLocale();
  const [Renderer, setRenderer] =
    useState<ComponentType<GroundsMapProps> | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const version = useRef(0);

  async function openMap() {
    setFailed(false);
    if (!navigator.onLine) {
      setFailed(true);
      return;
    }
    const current = ++version.current;
    setLoading(true);
    try {
      const mapModule = await import("./grounds-map");
      if (current === version.current) setRenderer(() => mapModule.GroundsMap);
    } catch {
      if (current === version.current) setFailed(true);
    } finally {
      if (current === version.current) setLoading(false);
    }
  }

  return (
    <div className="space-y-2 rounded bg-surface-muted p-3">
      <p className="text-xs text-ink-muted" id="grounds-map-privacy">
        {t(
          "Opening the map shares your IP address and the viewed map area with Stadia Maps. Cells are drawn in your browser and are not sent to the map provider.",
        )}
      </p>
      <Button
        aria-describedby="grounds-map-privacy"
        aria-expanded={Renderer !== null}
        disabled={loading}
        onClick={() => {
          if (Renderer) {
            version.current += 1;
            setRenderer(null);
          } else void openMap();
        }}
        size="sm"
        variant="outline"
      >
        {loading
          ? t("Loading map…")
          : Renderer
            ? t("Close map")
            : t("Open map")}
      </Button>
      {failed && (
        <p className="text-sm text-ink" role="alert">
          {t("The map is unavailable. The cells are listed in the table.")}
        </p>
      )}
      {Renderer && (
        <Renderer
          cells={cells}
          label={t("Fishing grounds map")}
          onError={() => {
            version.current += 1;
            setRenderer(null);
            setFailed(true);
          }}
        />
      )}
    </div>
  );
}
