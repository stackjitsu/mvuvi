"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  WASTE_CATEGORIES,
  emptyCounts,
  type CountPoint,
  type WasteCategory,
} from "@/server/application/drone/counts";
import {
  dronePath,
  droneRequest,
  newKey,
  type DroneFlight,
  type QueueTile,
} from "./drone-api";

export const categoryText: Record<WasteCategory, MessageKey> = {
  plastic_bottle: "Plastic bottle",
  plastic_bag: "Plastic bag",
  fishing_gear: "Fishing gear",
  foam: "Foam",
  other: "Other waste",
};

const categoryMark: Record<WasteCategory, string> = {
  plastic_bottle: "B",
  plastic_bag: "P",
  fishing_gear: "G",
  foam: "F",
  other: "O",
};

const primaryButton =
  "min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60";
const secondaryButton =
  "min-h-11 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60";

const COUNTABLE = ["ready_for_counting", "counting", "counted"];

/**
 * Counting screen ("count") and the second-person check queue ("check").
 * Tiles are pixel rectangles of the original photo, cropped in the browser.
 * The check is blind: the first count is not shown.
 */
export function DroneCounting({
  siteId,
  flights,
  mode,
  onCounted,
}: {
  siteId: string;
  flights: DroneFlight[];
  mode: "count" | "check";
  onCounted: () => void;
}) {
  const { t } = useReporterLocale();
  const countable = flights.filter((flight) =>
    COUNTABLE.includes(flight.status),
  );
  const [flightId, setFlightId] = useState(countable[0]?.id ?? "");
  const [queueState, setQueueState] = useState<
    "uncounted" | "needs_check" | "disagree"
  >(mode === "count" ? "uncounted" : "needs_check");
  const [tiles, setTiles] = useState<QueueTile[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle",
  );
  const [notice, setNotice] = useState("");

  async function load() {
    if (!flightId) return;
    setStatus("loading");
    try {
      const result = await droneRequest<{ items: QueueTile[]; total: number }>(
        `${dronePath(siteId, `flights/${encodeURIComponent(flightId)}/tiles`)}?state=${queueState}`,
      );
      setTiles(result.items);
      setTotal(result.total);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // Reload when the flight or queue changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, flightId, queueState]);

  if (countable.length === 0)
    return (
      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
        {t("No flight is ready for counting. Finish an upload first.")}
      </p>
    );

  const tile = tiles[0];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">
          {t("Flight")}
          <select
            className="mt-1 min-h-11 w-full rounded-lg border border-input bg-surface px-3 text-base"
            onChange={(event) => setFlightId(event.target.value)}
            value={flightId}
          >
            {countable.map((flight) => (
              <option key={flight.id} value={flight.id}>
                {flight.officialNumber}
              </option>
            ))}
          </select>
        </label>
        {mode === "check" && (
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={t("Check queue")}
          >
            <button
              aria-pressed={queueState === "needs_check"}
              className={
                queueState === "needs_check" ? primaryButton : secondaryButton
              }
              onClick={() => setQueueState("needs_check")}
              type="button"
            >
              {t("Waiting for a check")}
            </button>
            <button
              aria-pressed={queueState === "disagree"}
              className={
                queueState === "disagree" ? primaryButton : secondaryButton
              }
              onClick={() => setQueueState("disagree")}
              type="button"
            >
              {t("Counts disagree")}
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-ink-muted">
        {mode === "count"
          ? t(
              "Tap the photo to place each item, choosing its category first. Mark the tile 'no waste' or 'unusable' when that applies.",
            )
          : queueState === "disagree"
            ? t(
                "Both counts are shown. Either counter can record a corrected count; the tile is left out of the map until the counts agree.",
              )
            : t(
                "Check a tile counted by someone else. The first count is hidden so the check is independent.",
              )}
      </p>
      {notice && (
        <p className="rounded-lg bg-brand-soft p-3 text-sm" role="status">
          {notice}
        </p>
      )}
      {status === "loading" ? (
        <p className="text-sm text-ink-muted">{t("Loading tiles…")}</p>
      ) : status === "error" ? (
        <p className="text-sm text-danger" role="alert">
          {t("Tiles could not be loaded.")}
        </p>
      ) : !tile ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {mode === "count"
            ? t("No tiles are waiting for a first count on this flight.")
            : queueState === "disagree"
              ? t("No tiles have disagreeing counts.")
              : t("No tiles are waiting for your check.")}
        </p>
      ) : (
        <>
          <p className="text-sm font-medium" role="status">
            {t("{count} tiles in this queue", { count: total })}
          </p>
          <TileCounter
            flightId={flightId}
            key={tile.id}
            onSaved={(message) => {
              setNotice(message);
              setTiles((current) => current.slice(1));
              setTotal((current) => Math.max(0, current - 1));
              onCounted();
            }}
            siteId={siteId}
            tile={tile}
          />
        </>
      )}
    </div>
  );
}

function TileCounter({
  siteId,
  flightId,
  tile,
  onSaved,
}: {
  siteId: string;
  flightId: string;
  tile: QueueTile;
  onSaved: (message: string) => void;
}) {
  const { locale, t } = useReporterLocale();
  const [category, setCategory] = useState<WasteCategory>("plastic_bottle");
  const [points, setPoints] = useState<CountPoint[]>([]);
  const [zoom, setZoom] = useState(1);
  const [unusableReason, setUnusableReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const attempt = useRef<{ key: string; body: string } | null>(null);

  function place(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    // Keyboard activation has no pointer position: use the tile centre.
    const fx =
      event.detail === 0 ? 0.5 : (event.clientX - rect.left) / rect.width;
    const fy =
      event.detail === 0 ? 0.5 : (event.clientY - rect.top) / rect.height;
    const x = tile.x + Math.min(0.999, Math.max(0, fx)) * tile.widthPx;
    const y = tile.y + Math.min(0.999, Math.max(0, fy)) * tile.heightPx;
    setPoints((current) => [
      ...current,
      { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, category },
    ]);
  }

  async function submit(kind: "count" | "no_waste" | "unusable") {
    const categories = emptyCounts();
    if (kind === "count")
      for (const point of points) categories[point.category] += 1;
    const body = JSON.stringify(
      kind === "count"
        ? { categories, points }
        : kind === "no_waste"
          ? { categories, points: [], noWaste: true }
          : { categories, points: [], unusable: true, unusableReason },
    );
    if (attempt.current?.body !== body)
      attempt.current = { key: newKey(), body };
    setBusy(true);
    setError("");
    try {
      const saved = await droneRequest<{
        count: { round: number };
        tileState: string;
      }>(
        dronePath(siteId, `tiles/${encodeURIComponent(tile.id)}/counts`),
        { method: "POST", body, idempotencyKey: attempt.current.key },
        t("The count could not be saved."),
      );
      attempt.current = null;
      onSaved(
        saved.count.round === 1
          ? t("First count saved. A different person must check this tile.")
          : saved.tileState === "agreed" ||
              saved.tileState === "agreed_unusable"
            ? t("Check saved. The two counts agree.")
            : t(
                "Check saved. The counts disagree, so this tile is left out until it is resolved.",
              ),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The count could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  const imageSrc = dronePath(
    siteId,
    `flights/${encodeURIComponent(flightId)}/images/${encodeURIComponent(tile.imageId)}/file`,
  );
  const counts = emptyCounts();
  for (const point of points) counts[point.category] += 1;
  const tileLabel = t("Tile row {row}, column {col}", {
    row: tile.row + 1,
    col: tile.col + 1,
  });

  return (
    <article
      aria-label={tileLabel}
      className="space-y-3 rounded-2xl border border-border bg-surface p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-ocean-deep">{tileLabel}</h3>
        <p className="text-sm text-ink-muted">
          {tile.areaSqm === null
            ? t("No approximate area for this photo; items only")
            : t("Approximate area {area} m²", {
                area: tile.areaSqm.toLocaleString(locale, {
                  maximumFractionDigits: 1,
                }),
              })}
        </p>
      </div>
      {tile.rounds && (
        <div className="grid gap-2 sm:grid-cols-2">
          {(["first", "check"] as const).map((round) => {
            const value = tile.rounds?.[round];
            return (
              <div className="rounded-lg bg-canvas p-2 text-sm" key={round}>
                <p className="font-semibold">
                  {round === "first" ? t("First count") : t("Check")}
                  {value?.mine ? ` (${t("yours")})` : ""}
                </p>
                <p>
                  {!value
                    ? "—"
                    : value.unusable
                      ? t("Unusable: {reason}", {
                          reason: value.unusableReason ?? "",
                        })
                      : WASTE_CATEGORIES.map(
                          (key) =>
                            `${t(categoryText[key])} ${value.categories[key]}`,
                        ).join(" · ")}
                </p>
              </div>
            );
          })}
        </div>
      )}
      <div
        className="flex flex-wrap items-center gap-2"
        role="radiogroup"
        aria-label={t("Category for the next point")}
      >
        {WASTE_CATEGORIES.map((key) => (
          <button
            aria-checked={category === key}
            className={`min-h-11 rounded-full border px-3 text-sm font-semibold ${category === key ? "border-ink bg-ink text-white" : "border-border bg-surface text-ink"}`}
            key={key}
            onClick={() => setCategory(key)}
            role="radio"
            type="button"
          >
            {categoryMark[key]} · {t(categoryText[key])} ({counts[key]})
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        {t("Zoom")}
        <select
          className="min-h-10 rounded-lg border border-input bg-surface px-2"
          onChange={(event) => setZoom(Number(event.target.value))}
          value={zoom}
        >
          {[1, 2, 3].map((value) => (
            <option key={value} value={value}>
              {value}×
            </option>
          ))}
        </select>
      </label>
      <div className="max-h-[70vh] overflow-auto rounded-xl border border-border bg-canvas">
        {imageFailed ? (
          <p className="p-4 text-sm text-ink-muted" role="alert">
            {t("The original image is unavailable.")}
          </p>
        ) : (
          <button
            aria-label={t("Place a {category} here", {
              category: t(categoryText[category]),
            })}
            className="relative block cursor-crosshair overflow-hidden"
            onClick={place}
            style={{
              width: `${zoom * 100}%`,
              aspectRatio: `${tile.widthPx} / ${tile.heightPx}`,
            }}
            type="button"
          >
            {/* Crop of the original via CSS; no new image is produced. */}
            <Image
              alt={t("Tile of the original drone photo")}
              draggable={false}
              height={tile.image.heightPx}
              onError={() => setImageFailed(true)}
              src={imageSrc}
              style={{
                position: "absolute",
                maxWidth: "none",
                width: `${(tile.image.widthPx / tile.widthPx) * 100}%`,
                height: "auto",
                left: `${-(tile.x / tile.widthPx) * 100}%`,
                top: `${-(tile.y / tile.heightPx) * 100}%`,
              }}
              unoptimized
              width={tile.image.widthPx}
            />
            {points.map((point, index) => (
              <span
                aria-hidden="true"
                className="absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-ink text-xs font-bold text-white shadow"
                key={`${point.x}-${point.y}-${index}`}
                style={{
                  left: `${((point.x - tile.x) / tile.widthPx) * 100}%`,
                  top: `${((point.y - tile.y) / tile.heightPx) * 100}%`,
                }}
              >
                {categoryMark[point.category]}
              </span>
            ))}
          </button>
        )}
      </div>
      {points.length > 0 && (
        <ol
          aria-label={t("Placed points")}
          className="flex flex-wrap gap-2 text-sm"
        >
          {points.map((point, index) => (
            <li key={`${point.x}-${point.y}-${index}`}>
              <button
                className="min-h-10 rounded-lg border border-border px-2"
                onClick={() =>
                  setPoints((current) => current.filter((_, i) => i !== index))
                }
                type="button"
              >
                {t("Remove point {number} ({category})", {
                  number: index + 1,
                  category: t(categoryText[point.category]),
                })}
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          className={primaryButton}
          disabled={busy || points.length === 0}
          onClick={() => void submit("count")}
          type="button"
        >
          {t("Save count ({count} items)", { count: points.length })}
        </button>
        <button
          className={secondaryButton}
          disabled={busy || points.length > 0}
          onClick={() => void submit("no_waste")}
          type="button"
        >
          {t("No waste on this tile")}
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 text-sm font-medium">
          {t("Why is the tile unusable? (blur, glare, water, people)")}
          <input
            className="mt-1 min-h-11 w-full rounded-lg border border-input bg-surface px-3"
            maxLength={300}
            onChange={(event) => setUnusableReason(event.target.value)}
            value={unusableReason}
          />
        </label>
        <button
          className={secondaryButton}
          disabled={busy || points.length > 0 || !unusableReason.trim()}
          onClick={() => void submit("unusable")}
          type="button"
        >
          {t("Mark unusable")}
        </button>
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
