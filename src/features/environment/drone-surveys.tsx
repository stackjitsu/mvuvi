"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
} from "react";
import { RecordPlate, StatusLine } from "@/components/record-ui";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import { readJpegMetadata } from "@/server/application/drone/exif";
import {
  formatPastedCoordinates,
  parsePastedCoordinates,
} from "@/server/application/drone/route-path";
import {
  dronePath,
  droneRequest,
  newKey,
  type DroneFlight,
  type DronePreset,
  type DroneRoute,
  type FlightDetail,
} from "./drone-api";
import { DroneCounting } from "./drone-counting";
import { DroneCompare, DroneHotspots } from "./drone-hotspots";
import type { DroneRouteMapProps } from "./drone-route-map";

type View = "flights" | "routes" | "count" | "check" | "map" | "compare";

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-input bg-surface px-3 text-base text-ink";
const primaryButton =
  "min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60";
const secondaryButton =
  "min-h-11 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60";

export const flightStatusText: Record<DroneFlight["status"], MessageKey> = {
  uploading: "Uploading images",
  ready_for_counting: "Ready for counting",
  counting: "Counting in progress",
  counted: "Counted and checked",
};

/**
 * Drone waste surveys in the environmental workspace. A trained person flies
 * a saved route, uploads the photos, and people count waste on fixed tiles.
 * Machine learning is off: every count here is a human count.
 */
export function DroneSurveys({
  siteId,
  canOperate,
  canReview,
}: {
  siteId: string;
  canOperate: boolean;
  canReview: boolean;
}) {
  const { t } = useReporterLocale();
  const [view, setView] = useState<View>("flights");
  const [presets, setPresets] = useState<DronePreset[]>([]);
  const [routes, setRoutes] = useState<DroneRoute[]>([]);
  const [flights, setFlights] = useState<DroneFlight[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [selectedFlightId, setSelectedFlightId] = useState("");

  const reload = useCallback(async () => {
    const [presetList, routeList, flightList] = await Promise.all([
      droneRequest<{ items: DronePreset[] }>(
        dronePath(siteId, "camera-presets"),
      ),
      droneRequest<{ items: DroneRoute[] }>(dronePath(siteId, "routes")),
      droneRequest<{ items: DroneFlight[] }>(dronePath(siteId, "flights")),
    ]);
    setPresets(presetList.items);
    setRoutes(routeList.items);
    setFlights(flightList.items);
    return flightList.items;
  }, [siteId]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      reload()
        .then((items) => {
          if (!active) return;
          setStatus("ready");
          setSelectedFlightId((current) => current || items[0]?.id || "");
        })
        .catch(() => {
          if (active) setStatus("error");
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [reload]);

  const tabs: Array<{ id: View; label: MessageKey }> = [
    { id: "flights", label: "Flights" },
    { id: "routes", label: "Saved routes" },
    { id: "count", label: "Count tiles" },
    { id: "check", label: "Check queue" },
    { id: "map", label: "Waste counted map" },
    { id: "compare", label: "Before and after" },
  ];

  return (
    <section aria-labelledby="drone-surveys-heading" className="space-y-4">
      <div>
        <h2
          className="text-xl font-semibold text-ocean-deep"
          id="drone-surveys-heading"
        >
          {t("Drone waste surveys")}
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">
          {t(
            "Fly the same saved route each time, upload the photos, and count waste on fixed tiles. Counts are made by people; machine-learning counting is off.",
          )}
        </p>
      </div>
      <nav
        aria-label={t("Drone survey views")}
        className="flex flex-wrap gap-2"
      >
        {tabs.map((tab) => (
          <button
            aria-pressed={view === tab.id}
            className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${view === tab.id ? "bg-ocean-deep text-white" : "border border-border bg-surface text-ink-muted hover:bg-surface-muted"}`}
            key={tab.id}
            onClick={() => setView(tab.id)}
            type="button"
          >
            {t(tab.label)}
          </button>
        ))}
      </nav>
      {status === "loading" ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("Loading drone surveys…")}
        </p>
      ) : status === "error" ? (
        <p
          className="rounded-xl border border-danger/40 bg-surface p-5 text-sm text-danger"
          role="alert"
        >
          {t("Drone surveys could not be loaded.")}
        </p>
      ) : (
        <>
          {view === "flights" && (
            <FlightsPanel
              canOperate={canOperate}
              canReview={canReview}
              flights={flights}
              onChanged={reload}
              onSelect={setSelectedFlightId}
              presets={presets}
              routes={routes}
              selectedFlightId={selectedFlightId}
              siteId={siteId}
            />
          )}
          {view === "routes" && (
            <RoutesPanel
              canOperate={canOperate}
              onChanged={reload}
              presets={presets}
              routes={routes}
              siteId={siteId}
            />
          )}
          {(view === "count" || view === "check") && (
            <DroneCounting
              flights={flights}
              key={view}
              mode={view === "count" ? "count" : "check"}
              onCounted={() => void reload().catch(() => undefined)}
              siteId={siteId}
            />
          )}
          {view === "map" && (
            <DroneHotspots
              canReview={canReview}
              flights={flights}
              siteId={siteId}
            />
          )}
          {view === "compare" && (
            <DroneCompare flights={flights} siteId={siteId} />
          )}
        </>
      )}
    </section>
  );
}

function PermitNote() {
  const { t } = useReporterLocale();
  return (
    <p
      className="rounded-xl border border-signal/40 bg-sand/50 p-3 text-sm leading-6 text-ink"
      id="drone-permit-note"
    >
      {t(
        "Flights in Kenya need KCAA authorisation under the 2020 drone regulations, and KWS permission over marine parks and reserves. Mvuvi stores the permit reference you type; it does not check or grant permits.",
      )}
    </p>
  );
}

function FlightsPanel({
  siteId,
  flights,
  routes,
  presets,
  canOperate,
  canReview,
  selectedFlightId,
  onSelect,
  onChanged,
}: {
  siteId: string;
  flights: DroneFlight[];
  routes: DroneRoute[];
  presets: DronePreset[];
  canOperate: boolean;
  canReview: boolean;
  selectedFlightId: string;
  onSelect: (id: string) => void;
  onChanged: () => Promise<DroneFlight[]>;
}) {
  const { locale, t } = useReporterLocale();
  const [routeId, setRouteId] = useState("");
  const [presetId, setPresetId] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const attempt = useRef<{ key: string; body: string } | null>(null);
  const selectedRoute = routes.find((route) => route.id === routeId);

  async function createFlight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const flownAt = String(form.get("flownAt") ?? "");
    const body = JSON.stringify({
      routeId: routeId || null,
      cameraPresetId: presetId || selectedRoute?.cameraPresetId || null,
      flownAt: flownAt ? new Date(flownAt).toISOString() : "",
      pilotName: String(form.get("pilotName") ?? ""),
      permitReference: String(form.get("permitReference") ?? ""),
      weatherNote: String(form.get("weatherNote") ?? ""),
    });
    if (attempt.current?.body !== body)
      attempt.current = { key: newKey(), body };
    setBusy(true);
    setNotice(undefined);
    try {
      const saved = await droneRequest<{ flight: DroneFlight }>(
        dronePath(siteId, "flights"),
        { method: "POST", body, idempotencyKey: attempt.current.key },
        t("The flight could not be saved."),
      );
      attempt.current = null;
      await onChanged();
      onSelect(saved.flight.id);
      setNotice({
        text: t("Flight {number} saved. Upload its images next.", {
          number: saved.flight.officialNumber,
        }),
        error: false,
      });
    } catch (cause) {
      setNotice({
        text:
          cause instanceof Error
            ? cause.message
            : t("The flight could not be saved."),
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {canOperate && (
        <form
          aria-labelledby="drone-flight-form-heading"
          className="space-y-3 rounded-xl border border-border bg-surface p-4"
          onSubmit={createFlight}
        >
          <h3
            className="text-lg font-semibold text-ocean-deep"
            id="drone-flight-form-heading"
          >
            {t("Record a flight")}
          </h3>
          <PermitNote />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              {t("Saved route")}
              <select
                className={inputClass}
                onChange={(event) => setRouteId(event.target.value)}
                value={routeId}
              >
                <option value="">
                  {t("Ad hoc (no saved route; not compared)")}
                </option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {t("{name} (revision {revision})", {
                      name: route.name,
                      revision: route.revision,
                    })}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              {t("Camera preset")}
              <select
                className={inputClass}
                onChange={(event) => setPresetId(event.target.value)}
                required={!routeId}
                value={presetId}
              >
                <option value="">
                  {selectedRoute ? t("Same as the route") : t("Choose…")}
                </option>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              {t("Flown at")}
              <input
                className={inputClass}
                name="flownAt"
                required
                type="datetime-local"
              />
            </label>
            <label className="text-sm font-medium">
              {t("Pilot name")}
              <input
                className={inputClass}
                maxLength={120}
                name="pilotName"
                required
              />
            </label>
            <label className="text-sm font-medium">
              {t("Permit reference (optional)")}
              <input
                aria-describedby="drone-permit-note"
                className={inputClass}
                maxLength={120}
                name="permitReference"
              />
            </label>
            <label className="text-sm font-medium">
              {t("Weather note (optional)")}
              <input
                className={inputClass}
                maxLength={500}
                name="weatherNote"
              />
            </label>
          </div>
          <button className={primaryButton} disabled={busy} type="submit">
            {busy ? t("Saving…") : t("Save flight")}
          </button>
        </form>
      )}
      {notice && (
        <p
          className={`rounded-lg p-3 text-sm ${notice.error ? "border border-danger/40 bg-surface text-danger" : "bg-brand-soft"}`}
          role={notice.error ? "alert" : "status"}
        >
          {notice.text}
        </p>
      )}
      {flights.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("No drone flights are recorded for this site yet.")}
        </p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(14rem,0.7fr)_minmax(0,2fr)]">
          <ol aria-label={t("Flights")} className="space-y-2">
            {flights.map((flight) => (
              <li key={flight.id}>
                <button
                  aria-pressed={flight.id === selectedFlightId}
                  className={`block w-full rounded-lg border p-3 text-left ${flight.id === selectedFlightId ? "border-ink bg-surface ring-2 ring-ink" : "border-border bg-surface hover:border-ink"}`}
                  onClick={() => onSelect(flight.id)}
                  type="button"
                >
                  <RecordPlate
                    label={t("Flight number")}
                    number={flight.officialNumber}
                    size="sm"
                  />
                  <span className="mt-2 block text-sm text-ink">
                    {flight.route
                      ? t("{name} (revision {revision})", {
                          name: flight.route.name,
                          revision: flight.route.revision,
                        })
                      : t("Ad hoc flight")}
                  </span>
                  <span className="block text-sm text-ink-muted">
                    {new Date(flight.flownAt).toLocaleString(
                      locale === "sw" ? "sw-KE" : "en-KE",
                    )}
                    {" · "}
                    {t(flightStatusText[flight.status])}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {selectedFlightId && (
            <FlightDetailPanel
              canOperate={canOperate}
              canReview={canReview}
              flightId={selectedFlightId}
              key={selectedFlightId}
              onChanged={onChanged}
              siteId={siteId}
            />
          )}
        </div>
      )}
    </div>
  );
}

type PendingFile = {
  id: string;
  file: File;
  hasMetadata: boolean;
  summary: string;
  state: "waiting" | "uploading" | "saved" | "duplicate" | "failed";
  message: string;
  manual: Record<string, string>;
};

function FlightDetailPanel({
  siteId,
  flightId,
  canOperate,
  canReview,
  onChanged,
}: {
  siteId: string;
  flightId: string;
  canOperate: boolean;
  canReview: boolean;
  onChanged: () => Promise<DroneFlight[]>;
}) {
  const { locale, t } = useReporterLocale();
  const [detail, setDetail] = useState<FlightDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const [confirmNoPeople, setConfirmNoPeople] = useState(false);
  const keys = useRef(new Map<string, string>());

  async function load() {
    try {
      setDetail(
        await droneRequest<FlightDetail>(
          dronePath(siteId, `flights/${encodeURIComponent(flightId)}`),
        ),
      );
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // The panel is keyed by flight; load once per flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, flightId]);

  async function chooseFiles(list: FileList | null) {
    if (!list) return;
    const next: PendingFile[] = [];
    for (const file of Array.from(list)) {
      // Preview only: the server reads the file again and decides.
      const metadata = readJpegMetadata(
        new Uint8Array(await file.arrayBuffer()),
      );
      const parts: string[] = [];
      if (metadata?.latitude !== null && metadata?.latitude !== undefined)
        parts.push(t("position"));
      if (
        metadata?.relativeAltitudeM !== null &&
        metadata?.relativeAltitudeM !== undefined
      )
        parts.push(t("altitude"));
      if (
        metadata?.gimbalPitchDeg !== null &&
        metadata?.gimbalPitchDeg !== undefined
      )
        parts.push(t("gimbal pitch"));
      if (metadata?.capturedAt) parts.push(t("capture time"));
      next.push({
        id: newKey(),
        file,
        hasMetadata: Boolean(metadata?.hasMetadata),
        summary: !metadata
          ? t("Not a readable JPEG")
          : metadata.hasMetadata
            ? t("Metadata in file: {fields}", { fields: parts.join(", ") })
            : t("No metadata in file"),
        state: "waiting",
        message: "",
        manual: {},
      });
    }
    setPending((current) => [...current, ...next]);
  }

  async function uploadAll() {
    setUploading(true);
    setNotice(undefined);
    for (const item of pending) {
      if (item.state === "saved" || item.state === "duplicate") continue;
      setPending((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, state: "uploading" } : row,
        ),
      );
      const form = new FormData();
      form.set("image", item.file);
      if (!item.hasMetadata)
        for (const [key, value] of Object.entries(item.manual))
          if (value.trim()) form.set(key, value.trim());
      const key = keys.current.get(item.id) ?? newKey();
      keys.current.set(item.id, key);
      let state: PendingFile["state"] = "saved";
      let message = "";
      try {
        await droneRequest(
          dronePath(siteId, `flights/${encodeURIComponent(flightId)}/images`),
          { method: "POST", body: form, idempotencyKey: key },
          t("The drone image could not be saved."),
        );
      } catch (cause) {
        const code = (cause as { code?: string | null }).code;
        state = code === "DUPLICATE_IMAGE" ? "duplicate" : "failed";
        message =
          cause instanceof Error
            ? cause.message
            : t("The drone image could not be saved.");
        if (code && code !== "IDEMPOTENCY_CONFLICT" && state === "failed")
          keys.current.delete(item.id);
      }
      setPending((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, state, message } : row,
        ),
      );
    }
    setUploading(false);
    await load();
    await onChanged().catch(() => undefined);
  }

  async function finishUpload() {
    try {
      await droneRequest(
        dronePath(
          siteId,
          `flights/${encodeURIComponent(flightId)}/upload-complete`,
        ),
        { method: "POST", idempotencyKey: newKey() },
        t("The flight could not be updated."),
      );
      setNotice({ text: t("Flight ready for counting."), error: false });
      await load();
      await onChanged().catch(() => undefined);
    } catch (cause) {
      setNotice({
        text:
          cause instanceof Error
            ? cause.message
            : t("The flight could not be updated."),
        error: true,
      });
    }
  }

  if (failed)
    return (
      <p
        className="rounded-xl border border-danger/40 bg-surface p-5 text-sm text-danger"
        role="alert"
      >
        {t("The flight could not be loaded.")}
      </p>
    );
  if (!detail)
    return (
      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
        {t("Loading flight…")}
      </p>
    );
  const { flight } = detail;
  const done = pending.filter(
    (item) => item.state !== "waiting" && item.state !== "uploading",
  ).length;
  const openForUpload =
    flight.status === "uploading" || flight.status === "ready_for_counting";
  const labelsHref = `${dronePath(siteId, `flights/${encodeURIComponent(flight.id)}/labels.zip`)}${confirmNoPeople ? "?includeImages=1&confirmNoIdentifiablePeople=1" : ""}`;

  return (
    <article
      aria-label={t("Flight {number}", { number: flight.officialNumber })}
      className="space-y-4 rounded-2xl border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <RecordPlate
          label={t("Flight number")}
          number={flight.officialNumber}
        />
        <StatusLine tone={flight.status === "counted" ? "done" : "waiting"}>
          {t(flightStatusText[flight.status])}
        </StatusLine>
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-canvas p-3 text-sm">
        <dt className="font-medium text-ink-muted">{t("Route")}</dt>
        <dd>
          {flight.route
            ? t("{name} (revision {revision})", {
                name: flight.route.name,
                revision: flight.route.revision,
              })
            : t("Ad hoc flight (not used for before and after)")}
        </dd>
        <dt className="font-medium text-ink-muted">{t("Flown at")}</dt>
        <dd>
          {new Date(flight.flownAt).toLocaleString(
            locale === "sw" ? "sw-KE" : "en-KE",
          )}
        </dd>
        <dt className="font-medium text-ink-muted">{t("Pilot name")}</dt>
        <dd>{flight.pilotName}</dd>
        <dt className="font-medium text-ink-muted">{t("Permit reference")}</dt>
        <dd className={flight.permitReference ? "" : "italic text-ink-muted"}>
          {flight.permitReference ?? t("Not recorded")}
        </dd>
        <dt className="font-medium text-ink-muted">{t("Camera preset")}</dt>
        <dd>{detail.cameraPreset.label}</dd>
        <dt className="font-medium text-ink-muted">{t("Tiles")}</dt>
        <dd>
          {t(
            "{agreed} checked, {needsCheck} waiting for a check, {uncounted} not counted, {disagree} counts disagree, {unusable} unusable",
            {
              agreed: detail.tileStates.agreed,
              needsCheck: detail.tileStates.needs_check,
              uncounted: detail.tileStates.uncounted,
              disagree: detail.tileStates.disagree,
              unusable: detail.tileStates.agreed_unusable,
            },
          )}
        </dd>
      </dl>

      {canOperate && openForUpload && (
        <div className="space-y-3 rounded-xl border border-border p-3">
          <h4 className="font-semibold">{t("Upload images")}</h4>
          <p className="text-sm text-ink-muted">
            {t(
              "JPEG files as saved by the drone, up to 25 MB each. Position, time, altitude and gimbal pitch are read from the file. Type them only for a file that has none.",
            )}
          </p>
          <label className="block text-sm font-medium" htmlFor="drone-images">
            {t("Drone images")}
          </label>
          <input
            accept="image/jpeg"
            className="block min-h-12 w-full cursor-pointer rounded-lg border border-border bg-surface p-2 text-sm"
            disabled={uploading}
            id="drone-images"
            multiple
            onChange={(event) => {
              void chooseFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
            type="file"
          />
          {pending.length > 0 && (
            <>
              <progress
                aria-label={t("Upload progress")}
                className="w-full"
                max={pending.length}
                value={done}
              />
              <p className="text-sm text-ink-muted" role="status">
                {t("{done} of {total} images processed", {
                  done,
                  total: pending.length,
                })}
              </p>
              <ul className="space-y-2">
                {pending.map((item) => (
                  <li
                    className="rounded-lg border border-border p-2 text-sm"
                    key={item.id}
                  >
                    <p className="break-all font-medium">{item.file.name}</p>
                    <p className="text-ink-muted">{item.summary}</p>
                    <p
                      className={
                        item.state === "failed" ? "text-danger" : "text-ink"
                      }
                    >
                      {t(uploadStateText[item.state])}
                      {item.message ? ` — ${item.message}` : ""}
                    </p>
                    {!item.hasMetadata && item.state !== "saved" && (
                      <ManualMetadataFields
                        disabled={uploading}
                        onChange={(manual) =>
                          setPending((current) =>
                            current.map((row) =>
                              row.id === item.id ? { ...row, manual } : row,
                            ),
                          )
                        }
                        value={item.manual}
                      />
                    )}
                  </li>
                ))}
              </ul>
              <button
                className={primaryButton}
                disabled={uploading}
                onClick={() => void uploadAll()}
                type="button"
              >
                {uploading ? t("Uploading…") : t("Upload images")}
              </button>
            </>
          )}
          {flight.status === "uploading" && (
            <button
              className={secondaryButton}
              disabled={uploading || detail.images.length === 0}
              onClick={() => void finishUpload()}
              type="button"
            >
              {t("Finish upload and start counting")}
            </button>
          )}
        </div>
      )}
      {notice && (
        <p
          className={`rounded-lg p-3 text-sm ${notice.error ? "border border-danger/40 text-danger" : "bg-brand-soft"}`}
          role={notice.error ? "alert" : "status"}
        >
          {notice.text}
        </p>
      )}

      <details className="rounded-xl border border-border px-3">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-semibold">
          {t("Images and metadata")}
          <span className="text-xs font-normal text-ink-muted">
            {detail.images.length}
          </span>
        </summary>
        <ul className="space-y-2 border-t border-border py-3 text-sm">
          {detail.images.map((image) => (
            <li className="rounded-lg bg-canvas p-2" key={image.id}>
              <p className="font-medium">
                {t(metadataSourceText[image.metadataSource])}
              </p>
              <p className="text-ink-muted">
                {image.latitude === null
                  ? t("Position unknown")
                  : `${image.latitude.toFixed(6)}, ${image.longitude?.toFixed(6)}`}
                {" · "}
                {image.footprintSqm === null
                  ? t(
                      "No approximate area (oblique photo, or altitude or camera unknown); items only",
                    )
                  : t("Approximate area {area} m²", {
                      area: Math.round(image.footprintSqm).toLocaleString(
                        locale,
                      ),
                    })}
              </p>
            </li>
          ))}
        </ul>
      </details>

      <div className="space-y-2 rounded-xl border border-border p-3">
        <h4 className="font-semibold">{t("Training labels export")}</h4>
        <p className="text-sm text-ink-muted">
          {t(
            "YOLO-format labels from checked human counts, for retraining a future detector. Images whose tiles are not all checked are left out.",
          )}
        </p>
        <label className="flex items-start gap-2 text-sm">
          <input
            checked={confirmNoPeople}
            className="mt-1 size-4"
            onChange={(event) => setConfirmNoPeople(event.target.checked)}
            type="checkbox"
          />
          <span>
            {t(
              "Include images: I have looked at them and they contain no identifiable people.",
            )}
          </span>
        </label>
        <a
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium text-brand-strong hover:bg-surface-muted"
          href={labelsHref}
        >
          {confirmNoPeople
            ? t("Download labels and images (zip)")
            : t("Download labels only (zip)")}
        </a>
      </div>
      {canReview && detail.referrals.length > 0 && (
        <p className="text-sm text-ink-muted">
          {t(
            "{count} referral packages prepared from this flight. See the waste counted map.",
            {
              count: detail.referrals.length,
            },
          )}
        </p>
      )}
    </article>
  );
}

const uploadStateText: Record<PendingFile["state"], MessageKey> = {
  waiting: "Waiting",
  uploading: "Uploading…",
  saved: "Saved",
  duplicate: "Already uploaded to this flight",
  failed: "Not saved",
};

const metadataSourceText: Record<string, MessageKey> = {
  exif_xmp: "Metadata read from the file",
  manual: "Metadata typed by a person (file had none)",
  none: "No metadata",
};

function ManualMetadataFields({
  value,
  onChange,
  disabled,
}: {
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
  disabled: boolean;
}) {
  const { t } = useReporterLocale();
  const field = (key: string, label: MessageKey, type = "number") => (
    <label className="text-xs font-medium">
      {t(label)}
      <input
        className="mt-1 min-h-10 w-full rounded border border-input bg-surface px-2 text-sm"
        disabled={disabled}
        onChange={(event) => onChange({ ...value, [key]: event.target.value })}
        step="any"
        type={type}
        value={value[key] ?? ""}
      />
    </label>
  );
  return (
    <fieldset className="mt-2 grid gap-2 rounded border border-border p-2 sm:grid-cols-2">
      <legend className="px-1 text-xs font-semibold">
        {t("Typed metadata (optional, marked manual)")}
      </legend>
      {field("manualLatitude", "Latitude")}
      {field("manualLongitude", "Longitude")}
      {field("manualRelativeAltitudeM", "Altitude above take-off (m)")}
      {field(
        "manualGimbalPitchDeg",
        "Gimbal pitch (degrees, -90 is straight down)",
      )}
      {field("manualCapturedAt", "Capture time", "datetime-local")}
    </fieldset>
  );
}

function RoutesPanel({
  siteId,
  routes,
  presets,
  canOperate,
  onChanged,
}: {
  siteId: string;
  routes: DroneRoute[];
  presets: DronePreset[];
  canOperate: boolean;
  onChanged: () => Promise<unknown>;
}) {
  const { t } = useReporterLocale();
  const [editing, setEditing] = useState<DroneRoute | "new" | null>(null);
  return (
    <div className="space-y-4">
      {canOperate && editing === null && (
        <button
          className={primaryButton}
          onClick={() => setEditing("new")}
          type="button"
        >
          {t("New route")}
        </button>
      )}
      {editing !== null && (
        <RouteEditor
          key={editing === "new" ? "new" : editing.id}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await onChanged();
          }}
          presets={presets}
          route={editing === "new" ? null : editing}
          siteId={siteId}
        />
      )}
      {routes.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t(
            "No saved routes yet. Save a route so every survey flies the same path.",
          )}
        </p>
      ) : (
        <ul className="space-y-2">
          {routes.map((route) => (
            <li
              className="rounded-xl border border-border bg-surface p-3"
              key={route.id}
            >
              <p className="font-semibold">
                {t("{name} (revision {revision})", {
                  name: route.name,
                  revision: route.revision,
                })}
              </p>
              <p className="text-sm text-ink-muted">
                {t(
                  "{points} points · {altitude} m above take-off · overlap {front}% / {side}%",
                  {
                    points: route.path.coordinates.length,
                    altitude: route.altitudeM,
                    front: route.frontOverlapPct,
                    side: route.sideOverlapPct,
                  },
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-medium text-brand-strong"
                  href={dronePath(
                    siteId,
                    `routes/${encodeURIComponent(route.id)}/export.kml`,
                  )}
                >
                  {t("Download KML")}
                </a>
                {canOperate && (
                  <button
                    className={secondaryButton}
                    onClick={() => setEditing(route)}
                    type="button"
                  >
                    {t("Edit as a new revision")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RouteEditor({
  siteId,
  route,
  presets,
  onSaved,
  onCancel,
}: {
  siteId: string;
  route: DroneRoute | null;
  presets: DronePreset[];
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useReporterLocale();
  const [coordinates, setCoordinates] = useState(
    route ? formatPastedCoordinates(route.path) : "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ key: string; body: string } | null>(null);
  const [MapRenderer, setMapRenderer] =
    useState<ComponentType<DroneRouteMapProps> | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const parsed = parsePastedCoordinates(coordinates);

  async function openMap() {
    setMapFailed(false);
    if (!navigator.onLine) {
      setMapFailed(true);
      return;
    }
    try {
      const mapModule = await import("./drone-route-map");
      setMapRenderer(() => mapModule.DroneRouteMap);
    } catch {
      setMapFailed(true);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!parsed) {
      setError(
        t(
          'Enter at least two points, one "latitude, longitude" pair per line.',
        ),
      );
      return;
    }
    const form = new FormData(event.currentTarget);
    const body = JSON.stringify({
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      path: parsed,
      altitudeM: Number(form.get("altitudeM")),
      frontOverlapPct: Number(form.get("frontOverlapPct")),
      sideOverlapPct: Number(form.get("sideOverlapPct")),
      cameraPresetId: String(form.get("cameraPresetId") ?? ""),
    });
    if (attempt.current?.body !== body)
      attempt.current = { key: newKey(), body };
    setBusy(true);
    setError("");
    try {
      await droneRequest(
        dronePath(
          siteId,
          route ? `routes/${encodeURIComponent(route.id)}/revisions` : "routes",
        ),
        { method: "POST", body, idempotencyKey: attempt.current.key },
        t("The route could not be saved."),
      );
      attempt.current = null;
      await onSaved();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The route could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-3 rounded-xl border border-border bg-surface p-4"
      onSubmit={save}
    >
      <h3 className="text-lg font-semibold text-ocean-deep">
        {route
          ? t("Edit {name}: saves revision {revision}", {
              name: route.name,
              revision: route.revision + 1,
            })
          : t("New route")}
      </h3>
      {route && (
        <p className="text-sm text-ink-muted">
          {t("Flights already flown keep the revision they used.")}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          {t("Route name")}
          <input
            className={inputClass}
            defaultValue={route?.name}
            maxLength={120}
            name="name"
            required
          />
        </label>
        <label className="text-sm font-medium">
          {t("Camera preset")}
          <select
            className={inputClass}
            defaultValue={route?.cameraPresetId ?? presets[0]?.id}
            name="cameraPresetId"
            required
          >
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("Altitude above take-off (m)")}
          <input
            className={inputClass}
            defaultValue={route?.altitudeM ?? 40}
            max={500}
            min={1}
            name="altitudeM"
            required
            step="any"
            type="number"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">
            {t("Front overlap (%)")}
            <input
              className={inputClass}
              defaultValue={route?.frontOverlapPct ?? 75}
              max={95}
              min={0}
              name="frontOverlapPct"
              required
              type="number"
            />
          </label>
          <label className="text-sm font-medium">
            {t("Side overlap (%)")}
            <input
              className={inputClass}
              defaultValue={route?.sideOverlapPct ?? 65}
              max={95}
              min={0}
              name="sideOverlapPct"
              required
              type="number"
            />
          </label>
        </div>
        <label className="text-sm font-medium sm:col-span-2">
          {t("Description (optional)")}
          <input
            className={inputClass}
            defaultValue={route?.description ?? ""}
            maxLength={1000}
            name="description"
          />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          {t('Route points: one "latitude, longitude" per line')}
          <textarea
            className="mt-1 min-h-32 w-full rounded-lg border border-input bg-surface p-2 font-mono text-sm"
            onChange={(event) => setCoordinates(event.target.value)}
            placeholder="-4.0435, 39.6682"
            value={coordinates}
          />
        </label>
      </div>
      <p className="text-sm text-ink-muted">
        {parsed
          ? t("{count} valid points", { count: parsed.coordinates.length })
          : t(
              'Enter at least two points, one "latitude, longitude" pair per line.',
            )}
      </p>
      <div className="space-y-2 rounded-lg bg-surface-muted p-3">
        <p className="text-xs text-ink-muted" id="drone-route-map-privacy">
          {t(
            "Opening the map shares your IP address and the viewed map area with Stadia Maps. Route points are drawn in your browser and are not sent to the map provider.",
          )}
        </p>
        <button
          aria-describedby="drone-route-map-privacy"
          className={secondaryButton}
          onClick={() => (MapRenderer ? setMapRenderer(null) : void openMap())}
          type="button"
        >
          {MapRenderer ? t("Close map") : t("Draw on map")}
        </button>
        {mapFailed && (
          <p className="text-sm" role="alert">
            {t("The map is unavailable. Paste the route points instead.")}
          </p>
        )}
        {MapRenderer && (
          <>
            <p className="text-sm text-ink-muted">
              {t("Tap the map to add the next route point.")}
            </p>
            <MapRenderer
              label={t("Route editor map")}
              onAddPoint={([lon, lat]) =>
                setCoordinates((current) =>
                  `${current.trim()}\n${lat}, ${lon}`.trim(),
                )
              }
              onError={() => {
                setMapRenderer(null);
                setMapFailed(true);
              }}
              points={parsed?.coordinates ?? []}
            />
          </>
        )}
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button className={primaryButton} disabled={busy} type="submit">
          {busy ? t("Saving…") : t("Save route")}
        </button>
        <button className={secondaryButton} onClick={onCancel} type="button">
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}
