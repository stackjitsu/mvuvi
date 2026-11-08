"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  formatCoordinate,
  formatDateTime,
  newIdempotencyKey,
} from "@/features/trips/trip-format";
import type { ZoneAlertMapProps } from "./zone-alert-map";

// Protected-area alerts in the BMU Trips area and on trip detail
// (docs/contracts/protected-area-alerts-v1.md). Evidence for the home BMU:
// "reported positions inside {area}". No enforcement, no external reporting.

export type ZoneAlertState = "open" | "acknowledged" | "dismissed_with_reason";

export type ZoneArea = {
  id: string;
  name: string;
  source: string;
  wdpaId: string | null;
  designation: string | null;
  iucnCategory: string | null;
  realm: string | null;
  synthetic: boolean;
  sourceVersion: string;
  licence: string;
  attribution: string;
};

export type ZoneAlert = {
  id: string;
  tripId: string;
  tripReference: string;
  vessel: { id: string; label: string; registrationRef: string };
  area: ZoneArea;
  firstCapturedAt: string;
  lastCapturedAt: string;
  pointCount: number;
  simulated: boolean;
  state: ZoneAlertState;
  reviewedAt: string | null;
  reviewedByName: string | null;
  reason: string | null;
  newPointsSinceReview: boolean;
};

type Geometry = ZoneAlertMapProps["geometry"];

export type TripZoneAlert = ZoneAlert & {
  geometry: Geometry | null;
  points: Array<{
    eventId: string;
    latitude: number;
    longitude: number;
    fixCapturedAt: string;
    simulated: boolean;
  }>;
};

const REFRESH_MS = 30_000;

function alertsUrl(siteId: string, path = "") {
  return `/api/v1/bmu/sites/${encodeURIComponent(siteId)}${path}`;
}

/** Loads this BMU's protected-area alerts; refreshes every 30 s. */
export function useSiteZoneAlerts(siteId: string) {
  const [state, setState] = useState<{
    siteId: string;
    items: ZoneAlert[] | null;
    failed: boolean;
  }>({ siteId: "", items: null, failed: false });

  const load = useCallback(async () => {
    if (!siteId) return;
    try {
      const response = await fetch(alertsUrl(siteId, "/zone-alerts"), {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("unavailable");
      const body = (await response.json()) as { items: ZoneAlert[] };
      setState({ siteId, items: body.items, failed: false });
    } catch {
      setState((previous) => ({
        siteId,
        items: previous.siteId === siteId ? previous.items : null,
        failed: true,
      }));
    }
  }, [siteId]);

  useEffect(() => {
    if (!siteId) return;
    const first = window.setTimeout(() => void load(), 0);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(refresh);
    };
  }, [siteId, load]);

  const current = state.siteId === siteId;
  return {
    items: current ? state.items : null,
    failed: current ? state.failed : false,
    reload: load,
  };
}

const STATE_LABEL: Record<ZoneAlertState, MessageKey> = {
  open: "Not yet reviewed",
  acknowledged: "Acknowledged at BMU",
  dismissed_with_reason: "Dismissed with reason",
};
const STATE_VARIANT: Record<ZoneAlertState, BadgeVariant> = {
  open: "warning",
  acknowledged: "secondary",
  dismissed_with_reason: "outline",
};

/** "Synthetic" for the demo zone; otherwise the WDPA attribution. */
export function ZoneAreaSource({ area }: { area: ZoneArea }) {
  const { t } = useReporterLocale();
  if (area.synthetic)
    return (
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Badge variant="warning">{t("Synthetic")}</Badge>
        {t(
          "Synthetic demo zone for testing. Not a real protected-area boundary.",
        )}
      </p>
    );
  return (
    <p className="text-xs text-ink-muted">
      {(area.designation || area.iucnCategory) && (
        <span className="block">
          {area.iucnCategory
            ? t("{designation} · IUCN {category}", {
                designation: area.designation ?? "",
                category: area.iucnCategory,
              })
            : area.designation}
        </span>
      )}
      <span className="block">
        {t("Boundary source: {attribution}", {
          attribution: area.attribution,
        })}
      </span>
    </p>
  );
}

function ZoneAlertSummary({ alert }: { alert: ZoneAlert }) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">
          {t("Reported positions inside {area}", { area: alert.area.name })}
        </span>
        <Badge variant={STATE_VARIANT[alert.state]}>
          {t(STATE_LABEL[alert.state])}
        </Badge>
        {alert.area.synthetic && (
          <Badge variant="warning">{t("Synthetic")}</Badge>
        )}
        {alert.simulated && <Badge variant="warning">{t("Simulated")}</Badge>}
      </div>
      <p className="mt-1 text-sm text-ink">
        {t("Positions inside: {count}", {
          count: alert.pointCount.toLocaleString(locale),
        })}
      </p>
      <p className="text-xs text-ink-muted">
        {t("First and last fix inside: {first} – {last}", {
          first: formatDateTime(alert.firstCapturedAt, dateLocale),
          last: formatDateTime(alert.lastCapturedAt, dateLocale),
        })}
      </p>
      {alert.reviewedAt && (
        <p className="mt-1 text-sm text-ink">
          {t("Reviewed by {name} at {time}.", {
            name: alert.reviewedByName ?? t("a BMU user"),
            time: formatDateTime(alert.reviewedAt, dateLocale),
          })}
          {alert.reason &&
            ` ${t("Reason: {reason}", { reason: alert.reason })}`}
        </p>
      )}
      {alert.newPointsSinceReview && (
        <p className="text-xs font-semibold text-signal">
          {t("More positions were reported inside this area after the review.")}
        </p>
      )}
    </>
  );
}

const QUICK_REASONS: MessageKey[] = ["Boat was transiting", "GPS error"];

function ZoneAlertReview({
  siteId,
  alert,
  onChanged,
}: {
  siteId: string;
  alert: ZoneAlert;
  onChanged: () => void;
}) {
  const { t } = useReporterLocale();
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  if (alert.state === "dismissed_with_reason") return null;

  async function review(body: Record<string, string>, success: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        alertsUrl(
          siteId,
          `/zone-alerts/${encodeURIComponent(alert.id)}/review`,
        ),
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": newIdempotencyKey(),
          },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          payload?.error?.message ?? t("The review could not be saved."),
        );
      }
      toast.success(success);
      setReason("");
      onChanged();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The review could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  const reasonId = `zone-alert-${alert.id}-reason`;
  return (
    <div className="mt-2 space-y-2">
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {alert.state === "open" && (
        <Button
          disabled={busy}
          onClick={() =>
            void review({ action: "acknowledge" }, t("Acknowledgement saved."))
          }
          size="compact"
          variant="secondary"
        >
          {busy ? t("Saving…") : t("Acknowledge: seen at this BMU")}
        </Button>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          {t("Dismiss with a reason")}
        </summary>
        <form
          className="mt-2 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void review(
              { action: "dismiss", reason: reason.trim() },
              t("Dismissal saved."),
            );
          }}
        >
          <div className="flex flex-wrap gap-2">
            {QUICK_REASONS.map((key) => (
              <Button
                key={key}
                onClick={() => setReason(t(key))}
                size="sm"
                type="button"
                variant="outline"
              >
                {t(key)}
              </Button>
            ))}
          </div>
          <label
            className="block text-sm font-medium text-ink"
            htmlFor={reasonId}
          >
            {t("Reason for dismissing (required)")}
          </label>
          <textarea
            className="min-h-16 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-ink"
            id={reasonId}
            maxLength={500}
            minLength={3}
            onChange={(event) => setReason(event.target.value)}
            required
            value={reason}
          />
          <Button
            disabled={busy || reason.trim().length < 3}
            size="compact"
            type="submit"
            variant="outline"
          >
            {t("Save dismissal")}
          </Button>
        </form>
      </details>
    </div>
  );
}

/** BMU Trips area: every alert on this BMU's vessels, open first. */
export function ZoneAlertsPanel({
  siteId,
  alerts,
  failed,
  onChanged,
  onShowTrip,
}: {
  siteId: string;
  alerts: ZoneAlert[] | null;
  failed: boolean;
  onChanged: () => void;
  onShowTrip: (tripId: string) => void;
}) {
  const { t } = useReporterLocale();
  if (!failed && (alerts === null || alerts.length === 0)) return null;
  return (
    <section
      aria-labelledby="zone-alerts-heading"
      className="space-y-3 rounded-xl border border-signal/40 bg-surface p-4"
      role="region"
    >
      <h3 className="text-lg font-semibold text-ink" id="zone-alerts-heading">
        {t("Protected-area alerts")}
      </h3>
      <p className="max-w-3xl text-sm text-ink-muted">
        {t(
          "Evidence for this BMU only: tracker positions reported inside a protected area. Mvuvi does not know the zoning rules, permits or what the crew was doing, and does not send this to anyone. Record what the BMU decided.",
        )}{" "}
        {t(
          "Only current positions are checked; delayed or stale fixes are not.",
        )}
      </p>
      {failed && (
        <p className="text-sm text-danger" role="alert">
          {t("Protected-area alerts could not be loaded.")}
        </p>
      )}
      <ul className="space-y-3">
        {(alerts ?? []).map((alert) => (
          <li className="rounded-lg border border-border p-3" key={alert.id}>
            <p className="mb-1 text-sm text-ink-muted">
              <span className="font-semibold text-ink">
                {alert.vessel.label}
              </span>{" "}
              · {alert.vessel.registrationRef} · {alert.tripReference}{" "}
              <Button
                onClick={() => onShowTrip(alert.tripId)}
                size="sm"
                variant="outline"
              >
                {t("Show trip")}
              </Button>
            </p>
            <ZoneAlertSummary alert={alert} />
            <ZoneAreaSource area={alert.area} />
            <ZoneAlertReview
              alert={alert}
              onChanged={onChanged}
              siteId={siteId}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Trip detail: each alert with its zone and points (map opt-in, table always). */
export function TripZoneAlerts({
  siteId,
  tripId,
  onChanged,
}: {
  siteId: string;
  tripId: string;
  onChanged: () => void;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const [data, setData] = useState<{
    items: TripZoneAlert[];
    pointsTruncated: boolean;
  } | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(
        alertsUrl(siteId, `/trips/${encodeURIComponent(tripId)}/zone-alerts`),
        { credentials: "same-origin", cache: "no-store" },
      );
      if (!response.ok) throw new Error("unavailable");
      setData(
        (await response.json()) as {
          items: TripZoneAlert[];
          pointsTruncated: boolean;
        },
      );
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [siteId, tripId]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(refresh);
    };
  }, [load]);

  if (failed && !data)
    return (
      <p className="text-sm text-danger" role="alert">
        {t("Protected-area alerts could not be loaded.")}
      </p>
    );
  if (!data || data.items.length === 0) return null;
  return (
    <section
      aria-labelledby={`trip-${tripId}-zones`}
      className="space-y-3 rounded-lg border border-signal/40 p-3"
    >
      <h4 className="font-semibold text-ink" id={`trip-${tripId}-zones`}>
        {t("Protected areas on this trip")}
      </h4>
      <p className="text-xs text-ink-muted">
        {t(
          "Evidence for this BMU only: tracker positions reported inside a protected area. Mvuvi does not know the zoning rules, permits or what the crew was doing, and does not send this to anyone. Record what the BMU decided.",
        )}
      </p>
      {data.items.map((alert) => (
        <div className="space-y-2 border-t border-border pt-2" key={alert.id}>
          <ZoneAlertSummary alert={alert} />
          <ZoneAreaSource area={alert.area} />
          {alert.geometry && (
            <ZoneMapToggle
              geometry={alert.geometry}
              key={`${alert.id}:${alert.points.length}`}
              points={alert.points}
            />
          )}
          {alert.points.length > 0 && (
            <table className="w-full text-left text-sm">
              <caption className="text-left text-xs text-ink-muted">
                {t("Positions reported inside the area")}
              </caption>
              <thead>
                <tr>
                  <th className="py-1 font-semibold">{t("Fix time")}</th>
                  <th className="py-1 font-semibold">
                    {t("Position (lat, lon)")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {alert.points.slice(0, 50).map((point) => (
                  <tr key={point.eventId}>
                    <td className="py-1">
                      {formatDateTime(point.fixCapturedAt, dateLocale)}
                    </td>
                    <td className="py-1 font-mono tabular-nums">
                      {formatCoordinate(point.latitude)},{" "}
                      {formatCoordinate(point.longitude)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <ZoneAlertReview
            alert={alert}
            onChanged={() => {
              void load();
              onChanged();
            }}
            siteId={siteId}
          />
        </div>
      ))}
      {data.pointsTruncated && (
        <p className="text-xs text-ink-muted">
          {t("Showing the first 2,000 positions.")}
        </p>
      )}
    </section>
  );
}

function ZoneMapToggle({
  geometry,
  points,
}: {
  geometry: Geometry;
  points: TripZoneAlert["points"];
}) {
  const { t } = useReporterLocale();
  const [Renderer, setRenderer] =
    useState<ComponentType<ZoneAlertMapProps> | null>(null);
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
      const mapModule = await import("./zone-alert-map");
      if (current === version.current)
        setRenderer(() => mapModule.ZoneAlertMap);
    } catch {
      if (current === version.current) setFailed(true);
    } finally {
      if (current === version.current) setLoading(false);
    }
  }

  return (
    <div className="space-y-2 rounded bg-surface-muted p-3">
      <p className="text-xs text-ink-muted">
        {t(
          "Opening the map shares your IP address and the viewed map area with Stadia Maps. Positions are drawn in your browser and are not sent to the map provider.",
        )}
      </p>
      <Button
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
          {t(
            "The map is unavailable. The positions inside the area are listed below.",
          )}
        </p>
      )}
      {Renderer && (
        <Renderer
          geometry={geometry}
          label={t("Protected area and reported positions map")}
          onError={() => {
            version.current += 1;
            setRenderer(null);
            setFailed(true);
          }}
          points={points}
        />
      )}
    </div>
  );
}
