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
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RecordPlate } from "@/components/record-ui";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  formatCoordinate,
  formatDateTime,
  formatHours,
  fromLocalInput,
  newIdempotencyKey,
  positionAgeMs,
  relativeAge,
  toLocalInput,
  tripMatchesFilter,
  type TripListFilter,
  type TripStatus,
} from "./trip-format";
import type { TripRouteMapProps } from "./trip-route-map";
import {
  TripZoneAlerts,
  useSiteZoneAlerts,
  ZoneAlertsPanel,
} from "@/features/protected-areas/zone-alerts";

// BMU trips: vessel register and tracker pairing, dispatch, trips list, trip
// detail with reported route, SOS incidents (shown first) and landing link.
// Everything here shows what trackers reported and what BMU users recorded.
// It does not track vessels live, contact rescue services or enforce rules.

type Position = {
  eventId: string;
  kind: string;
  latitude: number;
  longitude: number;
  fixCapturedAt: string | null;
  capturedAt: string | null;
  receivedAt: string;
  positionAgeAtReceiptMs: number | null;
  fresh: boolean;
  simulated: boolean;
};
export type Trip = {
  id: string;
  reference: string;
  vesselId: string;
  vessel: { id: string; label: string; registrationRef: string } | null;
  status: TripStatus;
  dispatchedAt: string;
  expectedReturnAt: string;
  returnedAt: string | null;
  closedAt: string | null;
  closeReason: string | null;
  landingId: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  hoursAtSea: number | null;
  simulated: boolean;
  lastPosition: Position | null;
  openSosCount: number;
};
export type SosIncident = {
  id: string;
  tripId: string | null;
  vesselId: string;
  vessel: { label: string; registrationRef: string } | null;
  deviceId: string;
  incidentId: string;
  state: "open" | "acknowledged" | "cancelled";
  simulated: boolean;
  openedAt: string;
  lastEventAt: string;
  lastPosition: {
    latitude: number;
    longitude: number;
    fixCapturedAt: string | null;
    positionAgeAtReceiptMs: number | null;
  } | null;
  acknowledgedAt: string | null;
  acknowledgedByName: string | null;
  cancelledAt: string | null;
};
export type TripsData = {
  items: Trip[];
  incidents: SosIncident[];
  unassigned: {
    count: number;
    items: Array<{
      eventId: string;
      deviceId: string;
      kind: string;
      simulated: boolean;
      capturedAt: string | null;
      receivedAt: string;
    }>;
  };
};
export type Vessel = {
  id: string;
  label: string;
  registrationRef: string;
  vesselType: string | null;
  active: boolean;
  owner: { id: string; displayName: string } | null;
  tracker: {
    deviceId: string;
    source: string;
    simulated: boolean;
    pairedAt: string;
  } | null;
  openTripId: string | null;
};
export type LandingOption = {
  id: string;
  reference: string;
  occurredAt: string;
  participant: { displayName: string };
};
type ParticipantOption = { id: string; displayName: string };
type TripDetailData = {
  trip: Trip;
  route: Position[];
  routeTruncated: boolean;
  eventCount: number;
  incidents: SosIncident[];
  landing: {
    id: string;
    reference: string;
    occurredAt: string;
    status: string;
    participantName: string;
    batches: Array<{ speciesName: string; netKg: number }> | null;
  } | null;
  cpue: Array<{ speciesName: string; netKg: number; kgPerHour: number }> | null;
};

const REFRESH_MS = 30_000;

function siteUrl(siteId: string, path: string) {
  return `/api/v1/bmu/sites/${encodeURIComponent(siteId)}${path}`;
}

async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}

async function postJson(url: string, body: unknown) {
  return fetch(url, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": newIdempotencyKey(),
    },
    body: JSON.stringify(body),
  });
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Loads trips, SOS incidents and vessels for a site; refreshes every 30 s. */
export function useSiteTrips(siteId: string) {
  const { t } = useReporterLocale();
  const [state, setState] = useState<{
    siteId: string;
    data: TripsData | null;
    vessels: Vessel[];
    error: string;
  }>({ siteId: "", data: null, vessels: [], error: "" });

  const load = useCallback(async () => {
    if (!siteId) return;
    try {
      const [tripResponse, vesselResponse] = await Promise.all([
        fetch(siteUrl(siteId, "/trips"), {
          credentials: "same-origin",
          cache: "no-store",
        }),
        fetch(siteUrl(siteId, "/vessels"), {
          credentials: "same-origin",
          cache: "no-store",
        }),
      ]);
      if (!tripResponse.ok || !vesselResponse.ok)
        throw new Error(t("Trips could not be loaded."));
      const [data, vessels] = await Promise.all([
        tripResponse.json() as Promise<TripsData>,
        vesselResponse.json() as Promise<{ items: Vessel[] }>,
      ]);
      setState({ siteId, data, vessels: vessels.items, error: "" });
    } catch (cause) {
      setState((previous) => ({
        siteId,
        data: previous.siteId === siteId ? previous.data : null,
        vessels: previous.siteId === siteId ? previous.vessels : [],
        error:
          cause instanceof Error
            ? cause.message
            : t("Trips could not be loaded."),
      }));
    }
  }, [siteId, t]);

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
    data: current ? state.data : null,
    vessels: current ? state.vessels : [],
    error: current ? state.error : "",
    reload: load,
  };
}

function SimulatedBadge() {
  const { t } = useReporterLocale();
  return (
    <Badge
      title={t(
        "From a simulated tracker (Wokwi) or marked simulated by the device. Not a real vessel position.",
      )}
      variant="warning"
    >
      {t("Simulated")}
    </Badge>
  );
}

const STATUS_LABEL: Record<TripStatus, MessageKey> = {
  dispatched: "At sea",
  overdue: "Overdue",
  returned: "Returned",
  closed_without_landing: "Closed without landing",
};
const STATUS_VARIANT: Record<TripStatus, BadgeVariant> = {
  dispatched: "secondary",
  overdue: "danger",
  returned: "success",
  closed_without_landing: "outline",
};

function TripStatusBadge({ status }: { status: TripStatus }) {
  const { t } = useReporterLocale();
  return (
    <Badge variant={STATUS_VARIANT[status]}>{t(STATUS_LABEL[status])}</Badge>
  );
}

function PositionText({
  latitude,
  longitude,
  fixCapturedAt,
  fresh,
  now,
}: {
  latitude: number;
  longitude: number;
  fixCapturedAt: string | null;
  fresh: boolean | null;
  now: number;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const age = positionAgeMs(fixCapturedAt, now);
  return (
    <span className="block text-sm text-ink">
      <span className="font-mono tabular-nums">
        {formatCoordinate(latitude)}, {formatCoordinate(longitude)}
      </span>
      <span className="block text-xs text-ink-muted">
        {age === null
          ? t("Fix time not reported")
          : t("Fix reported {age}", { age: relativeAge(age, dateLocale) })}
        {fresh === false &&
          ` · ${t("Delayed or stale fix — not a current position")}`}
      </span>
    </span>
  );
}

// ---------------------------------------------------------------- SOS

/** Home-BMU SOS incidents that are not cancelled, shown before anything else. */
export function SosAlerts({
  siteId,
  incidents,
  onChanged,
}: {
  siteId: string;
  incidents: SosIncident[];
  onChanged: () => void;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const now = useNow(15_000);
  const [busyId, setBusyId] = useState("");
  const active = incidents.filter((incident) => incident.state !== "cancelled");
  if (active.length === 0) return null;

  async function acknowledge(incident: SosIncident) {
    setBusyId(incident.id);
    try {
      const response = await postJson(
        siteUrl(siteId, `/sos/${encodeURIComponent(incident.id)}/acknowledge`),
        {},
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(
            response,
            t("The acknowledgement could not be saved."),
          ),
        );
      toast.success(
        t(
          "Acknowledgement recorded. The SOS stays open until the tracker cancels it.",
        ),
      );
      onChanged();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : t("The acknowledgement could not be saved."),
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <section
      aria-labelledby="sos-alerts-heading"
      className="space-y-3 rounded-xl border-2 border-danger bg-danger/5 p-4"
      role="region"
    >
      <h2 className="text-lg font-semibold text-danger" id="sos-alerts-heading">
        {t("SOS alerts from this BMU's vessels")}
      </h2>
      <p className="text-sm text-ink">
        {t(
          "Mvuvi does not contact rescue services or send alerts outside this screen. Acknowledging records only that someone at this BMU has seen the alert. Follow your BMU's own emergency procedure.",
        )}
      </p>
      <ul className="space-y-3">
        {active.map((incident) => (
          <li
            className="rounded-lg border border-danger/40 bg-surface p-3"
            key={incident.id}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold text-ink">
                {incident.vessel?.label ?? incident.deviceId}
              </span>
              {incident.vessel && (
                <span className="text-sm text-ink-muted">
                  {incident.vessel.registrationRef}
                </span>
              )}
              <Badge variant="danger">
                {incident.state === "open"
                  ? t("SOS — not yet acknowledged")
                  : t("SOS — acknowledged at BMU")}
              </Badge>
              {incident.simulated && <SimulatedBadge />}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {t("SOS reported by tracker at {time}; last update {age}.", {
                time: formatDateTime(incident.openedAt, dateLocale),
                age: relativeAge(
                  positionAgeMs(incident.lastEventAt, now) ?? 0,
                  dateLocale,
                ),
              })}
            </p>
            <div className="mt-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {t("Last reported position")}
              </p>
              {incident.lastPosition ? (
                <PositionText
                  fixCapturedAt={incident.lastPosition.fixCapturedAt}
                  fresh={null}
                  latitude={incident.lastPosition.latitude}
                  longitude={incident.lastPosition.longitude}
                  now={now}
                />
              ) : (
                <p className="text-sm text-ink">
                  {t("No position reported by the tracker.")}
                </p>
              )}
            </div>
            {incident.acknowledgedAt ? (
              <p className="mt-2 text-sm text-ink">
                {t("Seen at this BMU by {name} at {time}.", {
                  name: incident.acknowledgedByName ?? t("a BMU user"),
                  time: formatDateTime(incident.acknowledgedAt, dateLocale),
                })}
              </p>
            ) : (
              <Button
                className="mt-2"
                disabled={busyId === incident.id}
                onClick={() => void acknowledge(incident)}
                size="compact"
                variant="danger"
              >
                {busyId === incident.id
                  ? t("Saving…")
                  : t("Acknowledge: I have seen this alert")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- Trips

export function TripsSection({
  siteId,
  canRecord,
  data,
  vessels,
  error,
  participants,
  landings,
  reload,
}: {
  siteId: string;
  canRecord: boolean;
  data: TripsData | null;
  vessels: Vessel[];
  error: string;
  participants: ParticipantOption[];
  landings: LandingOption[];
  reload: () => Promise<void>;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const now = useNow(30_000);
  const [filter, setFilter] = useState<TripListFilter>("at_sea");
  const [selectedId, setSelectedId] = useState("");
  const zoneAlerts = useSiteZoneAlerts(siteId);
  const [zoneRevision, setZoneRevision] = useState(0);
  const trips = data?.items ?? [];
  const shown = trips.filter((trip) => tripMatchesFilter(trip.status, filter));
  const selected = trips.find((trip) => trip.id === selectedId) ?? null;
  const linkedLandingIds = new Set(
    trips.map((trip) => trip.landingId).filter(Boolean),
  );
  const counts: Record<TripListFilter, number> = {
    at_sea: trips.filter((trip) => tripMatchesFilter(trip.status, "at_sea"))
      .length,
    overdue: trips.filter((trip) => tripMatchesFilter(trip.status, "overdue"))
      .length,
    returned: trips.filter((trip) => tripMatchesFilter(trip.status, "returned"))
      .length,
    all: trips.length,
  };
  const filters: Array<[TripListFilter, MessageKey]> = [
    ["at_sea", "At sea"],
    ["overdue", "Overdue"],
    ["returned", "Returned or closed"],
    ["all", "All trips"],
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-ink" id="trips-heading">
          {t("Trips")}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-muted">
          {t(
            "Record departures, see positions reported by paired trackers, and link each trip to the landing that closes it. Positions are as reported; this is not live tracking.",
          )}
        </p>
      </div>
      {error && (
        <p
          className="rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      <ZoneAlertsPanel
        alerts={zoneAlerts.items}
        failed={zoneAlerts.failed}
        onChanged={() => {
          setZoneRevision((value) => value + 1);
          void zoneAlerts.reload();
        }}
        onShowTrip={(tripId) => {
          setFilter("all");
          setSelectedId(tripId);
        }}
        siteId={siteId}
      />
      {canRecord && (
        <DispatchForm siteId={siteId} vessels={vessels} onSaved={reload} />
      )}
      <VesselRegister
        canRecord={canRecord}
        participants={participants}
        siteId={siteId}
        vessels={vessels}
        onChanged={reload}
      />
      <section aria-labelledby="trip-list-heading" className="space-y-3">
        <h3 className="text-lg font-semibold text-ink" id="trip-list-heading">
          {t("Trip list")}
        </h3>
        <div
          aria-label={t("Filter trips")}
          className="flex flex-wrap gap-2"
          role="group"
        >
          {filters.map(([value, label]) => (
            <Button
              aria-pressed={filter === value}
              key={value}
              onClick={() => setFilter(value)}
              size="sm"
              variant={filter === value ? "primary" : "outline"}
            >
              {t(label)} ({counts[value].toLocaleString(locale)})
            </Button>
          ))}
        </div>
        {data === null && !error ? (
          <p className="text-sm text-ink-muted">{t("Loading trips…")}</p>
        ) : shown.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
            {t("No trips match this filter.")}
          </p>
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-[minmax(14rem,0.9fr)_minmax(0,1.5fr)]">
            <ol aria-label={t("Trip list")} className="space-y-2">
              {shown.map((trip) => (
                <li key={trip.id}>
                  <button
                    aria-pressed={selected?.id === trip.id}
                    className={`block w-full rounded-lg border p-3 text-left ${selected?.id === trip.id ? "border-ink ring-2 ring-ink" : "border-border hover:border-ink"} bg-surface`}
                    onClick={() => setSelectedId(trip.id)}
                    type="button"
                  >
                    <RecordPlate
                      label={t("Trip number")}
                      number={trip.reference}
                      size="sm"
                    />
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">
                        {trip.vessel?.label ?? ""}
                      </span>
                      <TripStatusBadge status={trip.status} />
                      {trip.simulated && <SimulatedBadge />}
                      {trip.openSosCount > 0 && (
                        <Badge variant="danger">{t("SOS")}</Badge>
                      )}
                    </span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {t("Departed {time}", {
                        time: formatDateTime(trip.dispatchedAt, dateLocale),
                      })}
                      {" · "}
                      {t("Expected back {time}", {
                        time: formatDateTime(trip.expectedReturnAt, dateLocale),
                      })}
                    </span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {trip.lastPosition
                        ? t("Last fix {age}", {
                            age: relativeAge(
                              positionAgeMs(
                                trip.lastPosition.fixCapturedAt,
                                now,
                              ) ?? 0,
                              dateLocale,
                            ),
                          })
                        : t("No position reported for this trip.")}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            {selected ? (
              <TripDetail
                canRecord={canRecord}
                candidates={landings.filter(
                  (landing) =>
                    !linkedLandingIds.has(landing.id) &&
                    Date.parse(landing.occurredAt) >=
                      Date.parse(selected.dispatchedAt),
                )}
                key={selected.id}
                onChanged={reload}
                onZoneChanged={() => void zoneAlerts.reload()}
                siteId={siteId}
                tripId={selected.id}
                zoneRevision={zoneRevision}
              />
            ) : (
              <p className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
                {t("Choose a trip to see its reported route and details.")}
              </p>
            )}
          </div>
        )}
      </section>
      {data && data.unassigned.count > 0 && (
        <section
          aria-labelledby="unassigned-heading"
          className="rounded-xl border border-border bg-surface p-4"
        >
          <h3 className="font-semibold text-ink" id="unassigned-heading">
            {t("Unassigned tracker events")}
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            {t(
              "{count} events from this BMU's trackers were captured outside any open trip and are kept unassigned. They are not added to a trip automatically.",
              { count: data.unassigned.count.toLocaleString(locale) },
            )}
          </p>
          <ul className="mt-2 space-y-1 text-xs text-ink-muted">
            {data.unassigned.items.slice(0, 5).map((event) => (
              <li
                className="flex flex-wrap items-center gap-2"
                key={`${event.deviceId}:${event.eventId}`}
              >
                <span className="font-mono">{event.deviceId}</span>
                <span>{event.kind}</span>
                <span>{formatDateTime(event.capturedAt, dateLocale)}</span>
                {event.simulated && <SimulatedBadge />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      {children}
    </label>
  );
}

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-base text-ink";

function DispatchForm({
  siteId,
  vessels,
  onSaved,
}: {
  siteId: string;
  vessels: Vessel[];
  onSaved: () => Promise<void>;
}) {
  const { t } = useReporterLocale();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    error: boolean;
    text: string;
  } | null>(null);
  const available = vessels.filter(
    (vessel) => vessel.active && !vessel.openTripId,
  );
  const [defaults] = useState(() => {
    const now = new Date();
    return {
      departed: toLocalInput(now),
      expected: toLocalInput(new Date(now.getTime() + 8 * 3_600_000)),
    };
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const dispatchedAt = fromLocalInput(
      String(values.get("dispatchedAt") ?? ""),
    );
    const expectedReturnAt = fromLocalInput(
      String(values.get("expectedReturnAt") ?? ""),
    );
    if (!dispatchedAt || !expectedReturnAt) {
      setMessage({
        error: true,
        text: t("Enter the departure and expected return times."),
      });
      return;
    }
    const number = (name: string) => {
      const raw = String(values.get(name) ?? "").trim();
      return raw === "" ? null : Number(raw);
    };
    setBusy(true);
    setMessage(null);
    try {
      const response = await postJson(siteUrl(siteId, "/trips"), {
        vesselId: String(values.get("vesselId") ?? ""),
        dispatchedAt,
        expectedReturnAt,
        crewSize: number("crewSize"),
        gearType: String(values.get("gearType") ?? "").trim() || null,
        gearCount: number("gearCount"),
      });
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("The trip could not be saved.")),
        );
      const result = (await response.json()) as { trip: { reference: string } };
      const text = t("{reference} recorded as at sea.", {
        reference: result.trip.reference,
      });
      setMessage({ error: false, text });
      toast.success(text);
      form.reset();
      await onSaved();
    } catch (cause) {
      setMessage({
        error: true,
        text:
          cause instanceof Error
            ? cause.message
            : t("The trip could not be saved."),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <details
      className="rounded-xl border border-border bg-surface px-4 sm:px-5"
      open
    >
      <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-ocean-deep">
        {t("Record a departure (dispatch)")}
      </summary>
      {available.length === 0 ? (
        <p className="pb-4 text-sm text-ink-muted">
          {t("Register a vessel without an open trip to record a departure.")}
        </p>
      ) : (
        <form
          className="grid gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={submit}
        >
          <Labelled label={t("Vessel")}>
            <select className={inputClass} name="vesselId" required>
              {available.map((vessel) => (
                <option key={vessel.id} value={vessel.id}>
                  {vessel.label} · {vessel.registrationRef}
                  {vessel.tracker?.simulated ? ` (${t("Simulated")})` : ""}
                </option>
              ))}
            </select>
          </Labelled>
          <Labelled label={t("Departure time")}>
            <input
              className={inputClass}
              defaultValue={defaults.departed}
              name="dispatchedAt"
              required
              type="datetime-local"
            />
          </Labelled>
          <Labelled label={t("Expected return")}>
            <input
              className={inputClass}
              defaultValue={defaults.expected}
              name="expectedReturnAt"
              required
              type="datetime-local"
            />
          </Labelled>
          <Labelled label={t("Crew size")}>
            <input
              className={inputClass}
              min="0"
              name="crewSize"
              step="1"
              type="number"
            />
          </Labelled>
          <Labelled label={t("Gear type")}>
            <input className={inputClass} maxLength={120} name="gearType" />
          </Labelled>
          <Labelled label={t("Gear count")}>
            <input
              className={inputClass}
              min="0"
              name="gearCount"
              step="1"
              type="number"
            />
          </Labelled>
          <div className="sm:col-span-2 lg:col-span-3">
            <Button disabled={busy} size="compact" type="submit">
              {busy ? t("Saving…") : t("Record departure")}
            </Button>
            {message && (
              <p
                aria-live="polite"
                className={`mt-2 text-sm ${message.error ? "text-danger" : "text-ink"}`}
              >
                {message.text}
              </p>
            )}
          </div>
        </form>
      )}
    </details>
  );
}

function VesselRegister({
  siteId,
  canRecord,
  vessels,
  participants,
  onChanged,
}: {
  siteId: string;
  canRecord: boolean;
  vessels: Vessel[];
  participants: ParticipantOption[];
  onChanged: () => Promise<void>;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    error: boolean;
    text: string;
  } | null>(null);
  const [issued, setIssued] = useState<{
    vesselLabel: string;
    deviceId: string;
    credential: string;
  } | null>(null);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage(null);
    try {
      const response = await postJson(siteUrl(siteId, "/vessels"), {
        label: String(values.get("label") ?? ""),
        registrationRef: String(values.get("registrationRef") ?? ""),
        vesselType: String(values.get("vesselType") ?? "") || null,
        ownerParticipantId:
          String(values.get("ownerParticipantId") ?? "") || null,
      });
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("The vessel could not be saved.")),
        );
      const text = t("Vessel registered at this BMU.");
      setMessage({ error: false, text });
      toast.success(text);
      form.reset();
      await onChanged();
    } catch (cause) {
      setMessage({
        error: true,
        text:
          cause instanceof Error
            ? cause.message
            : t("The vessel could not be saved."),
      });
    } finally {
      setBusy(false);
    }
  }

  async function pairing(vessel: Vessel, body: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await postJson(
        siteUrl(siteId, `/vessels/${encodeURIComponent(vessel.id)}/tracker`),
        body,
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(
            response,
            t("The tracker pairing could not be saved."),
          ),
        );
      const result = (await response.json()) as {
        tracker: { deviceId: string } | null;
        credential?: string | null;
      };
      if (result.tracker && result.credential) {
        setIssued({
          vesselLabel: vessel.label,
          deviceId: result.tracker.deviceId,
          credential: result.credential,
        });
      } else setIssued(null);
      const text = result.tracker
        ? t("Tracker paired to {vessel}.", { vessel: vessel.label })
        : t("Tracker unpaired from {vessel}.", { vessel: vessel.label });
      setMessage({ error: false, text });
      toast.success(text);
      await onChanged();
    } catch (cause) {
      setMessage({
        error: true,
        text:
          cause instanceof Error
            ? cause.message
            : t("The tracker pairing could not be saved."),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="rounded-xl border border-border bg-surface px-4 sm:px-5">
      <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-ocean-deep">
        {t("Vessels and trackers ({count})", {
          count: vessels.length.toLocaleString(locale),
        })}
      </summary>
      <div className="space-y-4 pb-4">
        {message && (
          <p
            aria-live="polite"
            className={`text-sm ${message.error ? "text-danger" : "text-ink"}`}
          >
            {message.text}
          </p>
        )}
        {issued && (
          <div
            className="rounded-lg border-2 border-signal bg-sand/40 p-3 text-sm text-ink"
            role="status"
          >
            <p className="font-semibold">
              {t("Device credential for {device} on {vessel}", {
                device: issued.deviceId,
                vessel: issued.vesselLabel,
              })}
            </p>
            <p className="mt-1">
              {t(
                "Copy it into the tracker configuration now. It is shown only once and is not stored in readable form; to get a new one, unpair and pair again.",
              )}
            </p>
            <code className="mt-2 block break-all rounded bg-surface p-2 font-mono text-xs">
              {issued.credential}
            </code>
            <Button
              className="mt-2"
              onClick={() => setIssued(null)}
              size="sm"
              variant="outline"
            >
              {t("I have copied it")}
            </Button>
          </div>
        )}
        {vessels.length === 0 ? (
          <p className="text-sm text-ink-muted">
            {t("No vessels are registered with this BMU yet.")}
          </p>
        ) : (
          <ul className="space-y-2">
            {vessels.map((vessel) => (
              <li
                className="rounded-lg border border-border p-3"
                key={vessel.id}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{vessel.label}</span>
                  <span className="text-sm text-ink-muted">
                    {vessel.registrationRef}
                  </span>
                  {vessel.vesselType && (
                    <span className="text-sm text-ink-muted">
                      {vessel.vesselType}
                    </span>
                  )}
                  {vessel.openTripId && (
                    <Badge variant="secondary">{t("At sea")}</Badge>
                  )}
                </div>
                {vessel.owner && (
                  <p className="text-xs text-ink-muted">
                    {t("Owner: {name}", { name: vessel.owner.displayName })}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  {vessel.tracker ? (
                    <>
                      <span>
                        {t("Tracker {device}, paired {time}", {
                          device: vessel.tracker.deviceId,
                          time: formatDateTime(
                            vessel.tracker.pairedAt,
                            dateLocale,
                          ),
                        })}
                      </span>
                      {vessel.tracker.simulated && <SimulatedBadge />}
                      {canRecord && (
                        <Button
                          disabled={busy}
                          onClick={() =>
                            void pairing(vessel, { action: "unpair" })
                          }
                          size="sm"
                          variant="outline"
                        >
                          {t("Unpair tracker")}
                        </Button>
                      )}
                    </>
                  ) : (
                    <span className="text-ink-muted">
                      {t("No tracker paired.")}
                    </span>
                  )}
                </div>
                {canRecord && (
                  <form
                    className="mt-2 flex flex-wrap items-end gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const values = new FormData(event.currentTarget);
                      void pairing(vessel, {
                        action: "pair",
                        deviceId: String(values.get("deviceId") ?? "").trim(),
                        source: String(
                          values.get("source") ?? "wokwi_simulated",
                        ),
                      });
                    }}
                  >
                    <Labelled label={t("Tracker device ID")}>
                      <input
                        className={inputClass}
                        maxLength={128}
                        name="deviceId"
                        pattern="[A-Za-z0-9][A-Za-z0-9._:\-]*"
                        placeholder="wokwi-gps-001"
                        required
                      />
                    </Labelled>
                    <Labelled label={t("Tracker source")}>
                      <select
                        className={inputClass}
                        defaultValue="wokwi_simulated"
                        name="source"
                      >
                        <option value="wokwi_simulated">
                          {t("Simulated (Wokwi)")}
                        </option>
                        <option value="device">{t("Hardware device")}</option>
                      </select>
                    </Labelled>
                    <Button
                      disabled={busy}
                      size="compact"
                      type="submit"
                      variant="secondary"
                    >
                      {vessel.tracker
                        ? t("Pair a different tracker")
                        : t("Pair tracker")}
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {canRecord && (
          <form
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={register}
          >
            <p className="font-semibold text-ink sm:col-span-2 lg:col-span-4">
              {t("Register a vessel")}
            </p>
            <Labelled label={t("Vessel name or label")}>
              <input
                className={inputClass}
                maxLength={60}
                name="label"
                required
              />
            </Labelled>
            <Labelled label={t("Registration reference")}>
              <input
                className={inputClass}
                maxLength={60}
                name="registrationRef"
                required
              />
            </Labelled>
            <Labelled label={t("Vessel type")}>
              <input className={inputClass} maxLength={60} name="vesselType" />
            </Labelled>
            <Labelled label={t("Owner (optional)")}>
              <select
                className={inputClass}
                defaultValue=""
                name="ownerParticipantId"
              >
                <option value="">{t("Not recorded")}</option>
                {participants.map((participant) => (
                  <option key={participant.id} value={participant.id}>
                    {participant.displayName}
                  </option>
                ))}
              </select>
            </Labelled>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button disabled={busy} size="compact" type="submit">
                {busy ? t("Saving…") : t("Register vessel")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </details>
  );
}

function TripDetail({
  siteId,
  tripId,
  canRecord,
  candidates,
  onChanged,
  onZoneChanged,
  zoneRevision,
}: {
  siteId: string;
  tripId: string;
  canRecord: boolean;
  candidates: LandingOption[];
  onChanged: () => Promise<void>;
  onZoneChanged: () => void;
  zoneRevision: number;
}) {
  const { locale, t } = useReporterLocale();
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const now = useNow(15_000);
  const [detail, setDetail] = useState<TripDetailData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(
        siteUrl(siteId, `/trips/${encodeURIComponent(tripId)}`),
        { credentials: "same-origin", cache: "no-store" },
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("The trip could not be loaded.")),
        );
      setDetail((await response.json()) as TripDetailData);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The trip could not be loaded."),
      );
    }
  }, [siteId, tripId, t]);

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

  async function act(path: string, body: unknown, success: string) {
    setBusy(true);
    setError("");
    try {
      const response = await postJson(
        siteUrl(siteId, `/trips/${encodeURIComponent(tripId)}${path}`),
        body,
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("The trip could not be updated.")),
        );
      toast.success(success);
      await Promise.all([load(), onChanged()]);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("The trip could not be updated."),
      );
    } finally {
      setBusy(false);
    }
  }

  if (!detail)
    return (
      <div className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
        {error || t("Loading trip…")}
      </div>
    );
  const { trip } = detail;
  const open = trip.status === "dispatched" || trip.status === "overdue";

  return (
    <article
      aria-labelledby={`trip-${trip.id}-heading`}
      className="space-y-4 rounded-xl border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <RecordPlate label={t("Trip number")} number={trip.reference} />
        <TripStatusBadge status={trip.status} />
        {trip.simulated && <SimulatedBadge />}
      </div>
      <h3
        className="text-lg font-semibold text-ink"
        id={`trip-${trip.id}-heading`}
      >
        {trip.vessel?.label} · {trip.vessel?.registrationRef}
      </h3>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {detail.incidents.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-semibold text-danger">
            {t("SOS incidents on this trip")}
          </h4>
          <ul className="space-y-1 text-sm">
            {detail.incidents.map((incident) => (
              <li
                className="flex flex-wrap items-center gap-2"
                key={incident.id}
              >
                <Badge
                  variant={
                    incident.state === "cancelled" ? "outline" : "danger"
                  }
                >
                  {incident.state === "open"
                    ? t("SOS — not yet acknowledged")
                    : incident.state === "acknowledged"
                      ? t("SOS — acknowledged at BMU")
                      : t("SOS cancelled by tracker")}
                </Badge>
                <span>{formatDateTime(incident.openedAt, dateLocale)}</span>
                {incident.simulated && <SimulatedBadge />}
              </li>
            ))}
          </ul>
        </div>
      )}
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
        <Info label={t("Departed")}>
          {formatDateTime(trip.dispatchedAt, dateLocale)}
        </Info>
        <Info label={t("Expected return")}>
          {formatDateTime(trip.expectedReturnAt, dateLocale)}
        </Info>
        {trip.returnedAt && (
          <Info label={t("Returned (landing time)")}>
            {formatDateTime(trip.returnedAt, dateLocale)}
          </Info>
        )}
        {trip.hoursAtSea !== null && (
          <Info label={t("Hours at sea")}>
            {formatHours(trip.hoursAtSea, locale)}
          </Info>
        )}
        {trip.crewSize !== null && (
          <Info label={t("Crew size")}>{trip.crewSize}</Info>
        )}
        {trip.gearType && (
          <Info label={t("Gear type")}>
            {trip.gearType}
            {trip.gearCount !== null ? ` × ${trip.gearCount}` : ""}
          </Info>
        )}
        {trip.closeReason && (
          <Info label={t("Closed without landing because")}>
            {trip.closeReason}
          </Info>
        )}
        <Info label={t("Tracker events on this trip")}>
          {detail.eventCount.toLocaleString(locale)}
        </Info>
      </dl>
      {trip.status === "overdue" && (
        <p className="rounded-lg bg-danger/10 p-3 text-sm text-ink">
          {t(
            "Past the expected return time and not yet linked to a landing. This is a record status only; check with the crew or owner.",
          )}
        </p>
      )}
      <section className="space-y-2">
        <h4 className="font-semibold text-ink">{t("Reported route")}</h4>
        {detail.route.length === 0 ? (
          <p className="text-sm text-ink-muted">
            {t("No position reported for this trip.")}
          </p>
        ) : (
          <>
            <p className="text-xs text-ink-muted">
              {t(
                "The line joins reported fixes in time order; it is not a measured track between them. Grey markers are earlier or delayed fixes.",
              )}
            </p>
            <RouteMap points={detail.route} />
            <ol className="max-h-56 space-y-1 overflow-y-auto text-sm">
              {[...detail.route]
                .reverse()
                .slice(0, 20)
                .map((point) => (
                  <li
                    className="flex flex-wrap items-start gap-2"
                    key={point.eventId}
                  >
                    <PositionText
                      fixCapturedAt={point.fixCapturedAt}
                      fresh={point.fresh}
                      latitude={point.latitude}
                      longitude={point.longitude}
                      now={now}
                    />
                    {point.kind !== "position" && (
                      <Badge variant="danger">
                        {point.kind === "sos"
                          ? t("SOS")
                          : t("SOS cancelled by tracker")}
                      </Badge>
                    )}
                    {point.simulated && <SimulatedBadge />}
                  </li>
                ))}
            </ol>
            {detail.routeTruncated && (
              <p className="text-xs text-ink-muted">
                {t("Showing the first 2,000 positions.")}
              </p>
            )}
          </>
        )}
      </section>
      <TripZoneAlerts
        key={zoneRevision}
        onChanged={onZoneChanged}
        siteId={siteId}
        tripId={trip.id}
      />
      {detail.landing && (
        <section className="space-y-2">
          <h4 className="font-semibold text-ink">{t("Linked landing")}</h4>
          <RecordPlate
            label={t("Landing number")}
            number={detail.landing.reference}
            size="sm"
          />
          <p className="text-sm text-ink">
            {detail.landing.participantName} ·{" "}
            {formatDateTime(detail.landing.occurredAt, dateLocale)}
          </p>
          {detail.cpue && detail.cpue.length > 0 && (
            <table className="w-full text-left text-sm">
              <caption className="text-left text-xs text-ink-muted">
                {t("Catch per hour at sea (landed net kg ÷ hours at sea)")}
              </caption>
              <thead>
                <tr>
                  <th className="py-1 font-semibold">{t("Species")}</th>
                  <th className="py-1 font-semibold">{t("Net kg")}</th>
                  <th className="py-1 font-semibold">{t("kg per hour")}</th>
                </tr>
              </thead>
              <tbody>
                {detail.cpue.map((row) => (
                  <tr key={row.speciesName}>
                    <td className="py-1">{row.speciesName}</td>
                    <td className="py-1 tabular-nums">
                      {row.netKg.toLocaleString(locale)}
                    </td>
                    <td className="py-1 tabular-nums">
                      {row.kgPerHour.toLocaleString(locale, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {open && canRecord && (
        <section className="space-y-3 border-t border-border pt-3">
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const landingId = String(
                new FormData(event.currentTarget).get("landingId") ?? "",
              );
              if (!landingId) return;
              void act(
                "/landing",
                { landingId },
                t(
                  "Trip {reference} linked to the landing and marked returned.",
                  {
                    reference: trip.reference,
                  },
                ),
              );
            }}
          >
            <Labelled label={t("Link to a recorded landing")}>
              <select
                className={inputClass}
                defaultValue=""
                name="landingId"
                required
              >
                <option disabled value="">
                  {candidates.length === 0
                    ? t("No unlinked landing since departure")
                    : t("Choose the landing for this trip")}
                </option>
                {candidates.map((landing) => (
                  <option key={landing.id} value={landing.id}>
                    {landing.reference} · {landing.participant.displayName} ·{" "}
                    {formatDateTime(landing.occurredAt, dateLocale)}
                  </option>
                ))}
              </select>
            </Labelled>
            <Button
              disabled={busy || candidates.length === 0}
              size="compact"
              type="submit"
            >
              {t("Link landing and close trip")}
            </Button>
          </form>
          <p className="text-xs text-ink-muted">
            {t(
              "Linking is never automatic. Record the landing first, then choose it here.",
            )}
          </p>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              {t("Close without a landing")}
            </summary>
            <form
              className="mt-2 space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                const reason = String(
                  new FormData(event.currentTarget).get("reason") ?? "",
                );
                void act(
                  "/close",
                  { reason },
                  t("Trip {reference} closed without a landing.", {
                    reference: trip.reference,
                  }),
                );
              }}
            >
              <Labelled label={t("Reason (required)")}>
                <textarea
                  className={`${inputClass} min-h-20 py-2`}
                  maxLength={500}
                  minLength={3}
                  name="reason"
                  required
                />
              </Labelled>
              <Button
                disabled={busy}
                size="compact"
                type="submit"
                variant="outline"
              >
                {t("Close trip without landing")}
              </Button>
            </form>
          </details>
        </section>
      )}
    </article>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function RouteMap({ points }: { points: Position[] }) {
  const { t } = useReporterLocale();
  const [Renderer, setRenderer] =
    useState<ComponentType<TripRouteMapProps> | null>(null);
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
      const mapModule = await import("./trip-route-map");
      if (current === version.current)
        setRenderer(() => mapModule.TripRouteMap);
    } catch {
      if (current === version.current) setFailed(true);
    } finally {
      if (current === version.current) setLoading(false);
    }
  }

  return (
    <div className="space-y-2 rounded bg-surface-muted p-3">
      <p className="text-xs text-ink-muted" id="trip-map-privacy">
        {t(
          "Opening the map shares your IP address and the viewed map area with Stadia Maps. Positions are drawn in your browser and are not sent to the map provider.",
        )}
      </p>
      <Button
        aria-describedby="trip-map-privacy"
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
            "The map is unavailable. The reported positions are listed below.",
          )}
        </p>
      )}
      {Renderer && (
        <Renderer
          label={t("Reported trip route map")}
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
