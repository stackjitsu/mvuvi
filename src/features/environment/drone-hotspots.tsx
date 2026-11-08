"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { GroundsMapProps } from "@/features/trips/grounds-map";
import {
  WASTE_CATEGORIES,
  type WasteCategory,
} from "@/server/application/drone/counts";
import type { ReferralAction } from "@/server/application/ops/referral-status";
import {
  dronePath,
  droneRequest,
  newKey,
  type CompareCell,
  type Density,
  type DroneFlight,
  type FlightDetail,
  type HotspotCell,
} from "./drone-api";
import { categoryText } from "./drone-counting";
import { ReferralPanel } from "./referral-panel";

const primaryButton =
  "min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60";
const secondaryButton =
  "min-h-11 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60";
const selectClass =
  "mt-1 min-h-11 w-full rounded-lg border border-input bg-surface px-3 text-base";

function useFormatDensity() {
  const { locale } = useReporterLocale();
  return (value: number | null | undefined) =>
    value === null || value === undefined
      ? "—"
      : value.toLocaleString(locale, { maximumFractionDigits: 3 });
}

/**
 * Waste counted per cell for one flight: an opt-in map with a table
 * fallback, and referral preparation for a cell. Wording stays factual:
 * "waste counted in this area", never a source or a cause.
 */
export function DroneHotspots({
  siteId,
  flights,
  canReview,
}: {
  siteId: string;
  flights: DroneFlight[];
  canReview: boolean;
}) {
  const { t } = useReporterLocale();
  const format = useFormatDensity();
  const [flightId, setFlightId] = useState(flights[0]?.id ?? "");
  const [cells, setCells] = useState<HotspotCell[]>([]);
  const [unplaced, setUnplaced] = useState(0);
  const [detail, setDetail] = useState<FlightDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [category, setCategory] = useState<WasteCategory | "total">("total");
  const [selectedCell, setSelectedCell] = useState("");
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!flightId) return;
    try {
      const [hotspots, flightDetail] = await Promise.all([
        droneRequest<{ cells: HotspotCell[]; unplacedImages: number }>(
          `${dronePath(siteId, "hotspots")}?${new URLSearchParams({ flightId })}`,
        ),
        droneRequest<FlightDetail>(
          dronePath(siteId, `flights/${encodeURIComponent(flightId)}`),
        ),
      ]);
      setCells(hotspots.cells);
      setUnplaced(hotspots.unplacedImages);
      setDetail(flightDetail);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // Reload when the flight changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, flightId]);

  async function prepare(
    cellKey: string,
    recipientCategory: string,
    summary: string,
  ) {
    setBusy(true);
    setNotice(undefined);
    try {
      await droneRequest(
        dronePath(siteId, `flights/${encodeURIComponent(flightId)}/referral`),
        {
          method: "POST",
          body: JSON.stringify({ cellKey, recipientCategory, summary }),
          idempotencyKey: newKey(),
        },
        t("Referral package could not be prepared."),
      );
      setNotice({
        text: t("Referral package prepared. No message was sent."),
        error: false,
      });
      await load();
    } catch (cause) {
      setNotice({
        text:
          cause instanceof Error
            ? cause.message
            : t("Referral package could not be prepared."),
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function step(cellKey: string, action: ReferralAction, note: string) {
    setBusy(true);
    setNotice(undefined);
    try {
      await droneRequest(
        dronePath(
          siteId,
          `flights/${encodeURIComponent(flightId)}/referral/events`,
        ),
        {
          method: "POST",
          body: JSON.stringify({ cellKey, action, note }),
          idempotencyKey: newKey(),
        },
        t("The referral step could not be saved."),
      );
      setNotice({ text: t("Referral step saved."), error: false });
      await load();
    } catch (cause) {
      setNotice({
        text:
          cause instanceof Error
            ? cause.message
            : t("The referral step could not be saved."),
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  if (flights.length === 0)
    return (
      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
        {t("No drone flights are recorded for this site yet.")}
      </p>
    );

  const value = (cell: HotspotCell) =>
    cell.density ? cell.density[category] : null;
  const chosen = cells.find((cell) => cell.cellKey === selectedCell);
  const referral = detail?.referrals.find(
    (item) => item.cellKey === selectedCell,
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          {t("Flight")}
          <select
            className={selectClass}
            onChange={(event) => {
              setFlightId(event.target.value);
              setSelectedCell("");
            }}
            value={flightId}
          >
            {flights.map((flight) => (
              <option key={flight.id} value={flight.id}>
                {flight.officialNumber}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("Category")}
          <select
            className={selectClass}
            onChange={(event) =>
              setCategory(event.target.value as WasteCategory | "total")
            }
            value={category}
          >
            <option value="total">{t("All categories")}</option>
            {WASTE_CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {t(categoryText[key])}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="rounded-xl border border-signal/40 bg-sand/50 p-3 text-sm leading-6">
        {t(
          "Waste counted in this area, in items per approximate square metre, from tiles counted twice by different people. Overlapping photos are not added together: each cell shows the highest single-photo value. Tiles whose counts disagree are left out until resolved.",
        )}
      </p>
      {status === "loading" ? (
        <p className="text-sm text-ink-muted">{t("Loading waste counts…")}</p>
      ) : status === "error" ? (
        <p className="text-sm text-danger" role="alert">
          {t("The waste counts could not be loaded.")}
        </p>
      ) : cells.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("No counted images with a position on this flight yet.")}
        </p>
      ) : (
        <>
          <CellMapPanel
            cells={cells
              .filter((cell) => cell.density)
              .map((cell) => ({
                id: cell.cellKey,
                ...cell.bounds,
                positions: Math.max(1, Math.round((value(cell) ?? 0) * 1000)),
              }))}
          />
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">
                {t("Waste counted per area cell")}
              </caption>
              <thead className="bg-canvas text-xs uppercase text-ink-muted">
                <tr>
                  <th className="p-2" scope="col">
                    {t("Area cell")}
                  </th>
                  <th className="p-2" scope="col">
                    {t("Items per m² (approximate)")}
                  </th>
                  <th className="p-2" scope="col">
                    {t("Most items in one photo")}
                  </th>
                  <th className="p-2" scope="col">
                    {t("Photos")}
                  </th>
                  <th className="p-2" scope="col">
                    {t("Checked tiles")}
                  </th>
                  <th className="p-2" scope="col">
                    {t("Unusable tiles")}
                  </th>
                  <th className="p-2" scope="col">
                    {t("Not yet usable")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {cells.map((cell) => (
                  <tr className="border-t border-border" key={cell.cellKey}>
                    <th className="p-2 font-medium" scope="row">
                      <button
                        aria-pressed={selectedCell === cell.cellKey}
                        className="min-h-10 rounded px-1 text-left underline decoration-dotted"
                        onClick={() => setSelectedCell(cell.cellKey)}
                        type="button"
                      >
                        {`${cell.bounds.south.toFixed(4)}, ${cell.bounds.west.toFixed(4)}`}
                      </button>
                    </th>
                    <td className="p-2">
                      {cell.itemsOnly
                        ? t("Items only (no area)")
                        : format(value(cell))}
                    </td>
                    <td className="p-2">
                      {category === "total"
                        ? cell.maxItemsInOneImage.total
                        : cell.maxItemsInOneImage[category]}
                    </td>
                    <td className="p-2">{cell.imageCount}</td>
                    <td className="p-2">{cell.countedTiles}</td>
                    <td className="p-2">{cell.unusableTiles}</td>
                    <td className="p-2">
                      {cell.disagreeTiles > 0
                        ? t("{count} counts disagree", {
                            count: cell.disagreeTiles,
                          })
                        : ""}
                      {cell.disagreeTiles > 0 && cell.uncheckedTiles > 0
                        ? " · "
                        : ""}
                      {cell.uncheckedTiles > 0
                        ? t("{count} not checked", {
                            count: cell.uncheckedTiles,
                          })
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {unplaced > 0 && (
            <p className="text-sm text-ink-muted">
              {t("{count} photos have no position and are not on the grid.", {
                count: unplaced,
              })}
            </p>
          )}
        </>
      )}
      {notice && (
        <p
          className={`rounded-lg p-3 text-sm ${notice.error ? "border border-danger/40 text-danger" : "bg-brand-soft"}`}
          role={notice.error ? "alert" : "status"}
        >
          {notice.text}
        </p>
      )}
      {chosen && (
        <section
          aria-label={t("Selected area cell")}
          className="space-y-3 rounded-xl border border-border bg-surface p-4"
        >
          <h3 className="font-semibold text-ocean-deep">
            {t("Waste counted in this area")}
          </h3>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            {WASTE_CATEGORIES.map((key) => (
              <div className="contents" key={key}>
                <dt className="text-ink-muted">{t(categoryText[key])}</dt>
                <dd>
                  {chosen.density
                    ? t("{value} per m² (approximate)", {
                        value: format(chosen.density[key]),
                      })
                    : t("{count} items (no area)", {
                        count: chosen.maxItemsInOneImage[key],
                      })}
                </dd>
              </div>
            ))}
          </dl>
          {referral ? (
            <ReferralPanel
              busy={busy}
              canRecord={canReview}
              onStep={(action, note) => void step(chosen.cellKey, action, note)}
              packageHref={`${dronePath(siteId, `flights/${encodeURIComponent(flightId)}/referral`)}?${new URLSearchParams({ cell: chosen.cellKey })}`}
              referral={referral}
            />
          ) : canReview && chosen.countedTiles > 0 ? (
            <PrepareCellReferral
              busy={busy}
              onPrepare={(recipient, summary) =>
                void prepare(chosen.cellKey, recipient, summary)
              }
            />
          ) : null}
        </section>
      )}
    </div>
  );
}

function PrepareCellReferral({
  busy,
  onPrepare,
}: {
  busy: boolean;
  onPrepare: (recipientCategory: string, summary: string) => void;
}) {
  const { t } = useReporterLocale();
  const [recipient, setRecipient] = useState("site_partner");
  const [summary, setSummary] = useState("");
  return (
    <div className="space-y-2 rounded-xl border border-border bg-canvas p-3">
      <h4 className="font-semibold">{t("Prepare referral package")}</h4>
      <p className="text-sm text-ink-muted">
        {t("This is a restricted evidence export only; nothing will be sent.")}
      </p>
      <label className="block text-sm font-medium">
        {t("Recipient category")}
        <select
          className={selectClass}
          onChange={(event) => setRecipient(event.target.value)}
          value={recipient}
        >
          <option value="site_partner">{t("Site partner")}</option>
          <option value="local_authority">{t("Local authority")}</option>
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
          onChange={(event) => setSummary(event.target.value)}
          value={summary}
        />
      </label>
      <button
        className={primaryButton}
        disabled={busy || !summary.trim()}
        onClick={() => onPrepare(recipient, summary)}
        type="button"
      >
        {busy ? t("Preparing…") : t("Prepare referral package")}
      </button>
    </div>
  );
}

function CellMapPanel({ cells }: { cells: GroundsMapProps["cells"] }) {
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
      const mapModule = await import("@/features/trips/grounds-map");
      if (current === version.current) setRenderer(() => mapModule.GroundsMap);
    } catch {
      if (current === version.current) setFailed(true);
    } finally {
      if (current === version.current) setLoading(false);
    }
  }

  return (
    <div className="space-y-2 rounded-lg bg-surface-muted p-3">
      <p className="text-xs text-ink-muted" id="drone-map-privacy">
        {t(
          "Opening the map shares your IP address and the viewed map area with Stadia Maps. Cells are drawn in your browser and are not sent to the map provider.",
        )}
      </p>
      <button
        aria-describedby="drone-map-privacy"
        aria-expanded={Renderer !== null}
        className={secondaryButton}
        disabled={loading || cells.length === 0}
        onClick={() => {
          if (Renderer) {
            version.current += 1;
            setRenderer(null);
          } else void openMap();
        }}
        type="button"
      >
        {loading
          ? t("Loading map…")
          : Renderer
            ? t("Close map")
            : t("Open map")}
      </button>
      {failed && (
        <p className="text-sm" role="alert">
          {t("The map is unavailable. The cells are listed in the table.")}
        </p>
      )}
      {Renderer && (
        <Renderer
          cells={cells}
          label={t("Waste counted map")}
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

/** Before and after on the same saved route, cell by cell. */
export function DroneCompare({
  siteId,
  flights,
}: {
  siteId: string;
  flights: DroneFlight[];
}) {
  const { locale, t } = useReporterLocale();
  const format = useFormatDensity();
  const counted = flights.filter(
    (flight) => flight.status === "counted" && !flight.adHoc,
  );
  const [beforeId, setBeforeId] = useState(counted[1]?.id ?? "");
  const [afterId, setAfterId] = useState(counted[0]?.id ?? "");
  const [rows, setRows] = useState<CompareCell[] | null>(null);
  const [error, setError] = useState("");

  async function compare() {
    setError("");
    setRows(null);
    try {
      const result = await droneRequest<{ cells: CompareCell[] }>(
        `${dronePath(siteId, "compare")}?${new URLSearchParams({ before: beforeId, after: afterId })}`,
        {},
        t("The comparison could not be loaded."),
      );
      setRows(result.cells);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The comparison could not be loaded."),
      );
    }
  }

  if (counted.length < 2)
    return (
      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
        {t(
          "Before and after needs two counted flights on the same saved route. Ad hoc flights are not compared.",
        )}
      </p>
    );

  const label = (flight: DroneFlight) =>
    `${flight.officialNumber} · ${new Date(flight.flownAt).toLocaleDateString(locale === "sw" ? "sw-KE" : "en-KE")}${flight.route ? ` · ${flight.route.name}` : ""}`;
  const changeText = (value: Density | null) =>
    value === null
      ? "—"
      : `${value.total > 0 ? "+" : ""}${format(value.total)}`;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-medium">
          {t("Before")}
          <select
            className={selectClass}
            onChange={(event) => setBeforeId(event.target.value)}
            value={beforeId}
          >
            {counted.map((flight) => (
              <option key={flight.id} value={flight.id}>
                {label(flight)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("After")}
          <select
            className={selectClass}
            onChange={(event) => setAfterId(event.target.value)}
            value={afterId}
          >
            {counted.map((flight) => (
              <option key={flight.id} value={flight.id}>
                {label(flight)}
              </option>
            ))}
          </select>
        </label>
        <button
          className={primaryButton}
          disabled={!beforeId || !afterId || beforeId === afterId}
          onClick={() => void compare()}
          type="button"
        >
          {t("Compare")}
        </button>
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {rows && (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="p-2 text-left text-xs text-ink-muted">
              {t(
                "Items per m² (approximate), all categories. A change is a difference in waste counted, not a cause.",
              )}
            </caption>
            <thead className="bg-canvas text-xs uppercase text-ink-muted">
              <tr>
                <th className="p-2" scope="col">
                  {t("Area cell")}
                </th>
                <th className="p-2" scope="col">
                  {t("Before")}
                </th>
                <th className="p-2" scope="col">
                  {t("After")}
                </th>
                <th className="p-2" scope="col">
                  {t("Change")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr className="border-t border-border" key={row.cellKey}>
                  <th className="p-2 font-medium" scope="row">
                    {`${row.bounds.south.toFixed(4)}, ${row.bounds.west.toFixed(4)}`}
                  </th>
                  <td className="p-2">{format(row.before?.total)}</td>
                  <td className="p-2">{format(row.after?.total)}</td>
                  <td className="p-2">
                    {row.status === "not_covered"
                      ? t("Not covered")
                      : changeText(row.change)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
