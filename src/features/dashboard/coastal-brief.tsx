"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MvuviIcon } from "@/components/mvuvi-mark";
import { buttonClassName } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import type {
  CoastalAreaId,
  CoastalBriefResponse,
  CoastalForecastHour,
} from "@/contracts/coastal-brief";

const areaLabels: Record<CoastalAreaId, MessageKey> = {
  mombasa: "Mombasa coast",
  kilifi: "Kilifi coast",
  kwale: "Kwale coast",
  lamu: "Lamu coast",
};

export function CoastalBrief({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useReporterLocale();
  const [area, setArea] = useState<CoastalAreaId>("mombasa");
  const [requestState, setRequestState] = useState<{
    area: CoastalAreaId;
    refreshCount: number;
    loading: boolean;
    error: boolean;
    brief: CoastalBriefResponse | null;
  }>({
    area: "mombasa",
    refreshCount: 0,
    loading: true,
    error: false,
    brief: null,
  });
  const [refreshCount, setRefreshCount] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/v1/coastal-brief?area=${area}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Coastal forecast unavailable.");
        return (await response.json()) as CoastalBriefResponse;
      })
      .then((brief) => {
        if (!controller.signal.aborted)
          setRequestState({
            area,
            refreshCount,
            loading: false,
            error: false,
            brief,
          });
      })
      .catch((fetchError: unknown) => {
        if (
          controller.signal.aborted ||
          (fetchError instanceof Error && fetchError.name === "AbortError")
        )
          return;
        setRequestState({
          area,
          refreshCount,
          loading: false,
          error: true,
          brief: null,
        });
      });

    return () => controller.abort();
  }, [area, refreshCount]);

  const loading =
    requestState.area !== area ||
    requestState.refreshCount !== refreshCount ||
    requestState.loading;
  const error = !loading && requestState.error;
  const brief = loading || error ? null : requestState.brief;
  const current = brief?.hours[0] ?? null;
  const hasMarine = brief?.models.marine.status === "available";
  const hasWeather = brief?.models.weather.status === "available";
  const stale = Boolean(
    brief &&
    (now - new Date(brief.checkedAt).getTime() > 30 * 60_000 ||
      (current && now > new Date(current.validAt).getTime() + 60 * 60_000)),
  );
  const localeTag = locale === "sw" ? "sw-KE" : "en-KE";
  const formatValue = (value: number | null | undefined, digits = 1) =>
    value === null || value === undefined
      ? "—"
      : new Intl.NumberFormat(localeTag, {
          maximumFractionDigits: digits,
          minimumFractionDigits: digits,
        }).format(value);
  const formatTime = (value: string | undefined) =>
    value
      ? new Intl.DateTimeFormat(localeTag, {
          timeZone: "Africa/Nairobi",
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date(value))
      : "—";
  const formatCheckedAt = (value: string) =>
    new Intl.DateTimeFormat(localeTag, {
      timeZone: "Africa/Nairobi",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));

  if (compact) {
    return (
      <section
        aria-label={t("Coastal outlook")}
        className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-ocean-deep">
            {t("Weather and sea conditions")}
          </h2>
          <label className="text-sm font-medium text-ink-muted">
            {t("Choose a broad coast area")}{" "}
            <select
              className="min-h-11 rounded-lg border border-border bg-surface px-2 text-ink"
              onChange={(event) => setArea(event.target.value as CoastalAreaId)}
              value={area}
            >
              {(Object.keys(areaLabels) as CoastalAreaId[]).map((areaId) => (
                <option key={areaId} value={areaId}>
                  {t(areaLabels[areaId])}
                </option>
              ))}
            </select>
          </label>
        </div>
        {loading ? (
          <p className="mt-3 text-sm text-ink-muted" role="status">
            {t("Loading forecast…")}
          </p>
        ) : error || !brief ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-sm text-danger" role="status">
              {t("Forecast unavailable")}
            </p>
            <button
              className={buttonClassName("secondary", "compact")}
              onClick={() => setRefreshCount((count) => count + 1)}
              type="button"
            >
              {t("Try again")}
            </button>
          </div>
        ) : (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-ink-muted">
                  {t("Significant wave height")}
                </dt>
                <dd className="font-semibold text-ocean-deep">
                  {hasMarine ? formatValue(current?.marine?.waveHeightM) : "—"}{" "}
                  m
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-ink-muted">{t("Wind speed")}</dt>
                <dd className="font-semibold text-ocean-deep">
                  {hasWeather
                    ? formatValue(current?.weather?.windSpeedKph)
                    : "—"}{" "}
                  km/h
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-ink-muted">
                  {t("Air temperature")}
                </dt>
                <dd className="font-semibold text-ocean-deep">
                  {hasWeather
                    ? formatValue(current?.weather?.airTemperatureC)
                    : "—"}{" "}
                  °C
                </dd>
              </div>
            </dl>
            {stale && (
              <div
                className="mt-3 flex flex-wrap items-center gap-3"
                role="status"
              >
                <p className="text-sm font-semibold text-danger">
                  {t(
                    "This forecast may be stale. Refresh before relying on it.",
                  )}
                </p>
                <button
                  className={buttonClassName("secondary", "compact")}
                  onClick={() => setRefreshCount((count) => count + 1)}
                  type="button"
                >
                  {t("Refresh forecast")}
                </button>
              </div>
            )}
            {(!hasMarine || !hasWeather) && (
              <p className="mt-2 text-sm text-ink-muted" role="status">
                {t("Some forecast data is unavailable for this area.")}
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-ink-muted">
              {t("Forecast valid: {time}", {
                time: current?.validAt ? formatCheckedAt(current.validAt) : "—",
              })}{" "}
              EAT ·{" "}
              {t("Brief checked at {time}", {
                time: formatCheckedAt(brief.checkedAt),
              })}{" "}
              EAT
            </p>
            <p className="text-xs leading-5 text-ink-muted">
              {t("Wave model: ECMWF WAM · weather model: ECMWF IFS.")}{" "}
              <ExternalLink href="https://open-meteo.com/">
                {t("Data served by Open-Meteo")}
              </ExternalLink>{" "}
              ·{" "}
              <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
                {t("CC BY 4.0 license")}
              </ExternalLink>
            </p>
          </>
        )}
        <p className="mt-3 text-sm font-semibold text-ink-muted">
          {t("Tides unavailable: no verified tide source is connected.")}
        </p>
        <p className="mt-2 text-xs leading-5 text-ink-muted">
          {t("Forecast data may be cached for up to 30 minutes.")}{" "}
          {t("No GPS used; area is selected manually.")}{" "}
          {t("Forecasts do not guarantee safe conditions.")}{" "}
          <ExternalLink href="https://meteo.go.ke/our-products/daily-marine-forecast/">
            {t("KMD daily marine forecast")}
          </ExternalLink>
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="marine-brief-heading"
      className="overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-brand-soft via-surface to-canvas px-5 py-6 sm:px-7 sm:py-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-12 size-48 rounded-full border-[24px] border-surface/40"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-strong">
              <MvuviIcon aria-hidden="true" name="observation" size={18} />
              {t("Coastal outlook")}
            </p>
            <h2
              className="mt-2 text-2xl font-semibold tracking-tight text-ocean-deep sm:text-3xl"
              id="marine-brief-heading"
            >
              {t("Weather and sea conditions")}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
              {t("A short model forecast for a broad coast area you choose.")}
            </p>
          </div>
          <label className="grid min-w-48 gap-1.5 text-sm font-semibold text-ink">
            <span>{t("Choose a broad coast area")}</span>
            <select
              className="min-h-12 rounded-xl border border-border bg-surface px-3 text-base text-ink outline-none focus-visible:ring-2 focus-visible:ring-focus"
              onChange={(event) => setArea(event.target.value as CoastalAreaId)}
              value={area}
            >
              {(Object.keys(areaLabels) as CoastalAreaId[]).map((areaId) => (
                <option key={areaId} value={areaId}>
                  {t(areaLabels[areaId])}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="relative mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-ink-muted">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-surface/75 px-3 py-1.5 text-brand-strong">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${loading ? "animate-pulse bg-signal motion-reduce:animate-none" : error ? "bg-danger" : "bg-brand"}`}
            />
            {loading
              ? t("Loading forecast…")
              : error
                ? t("Forecast unavailable")
                : t("Model forecast · not a measurement")}
          </span>
          <span>{t("No GPS used; area is selected manually.")}</span>
          {brief && (
            <span>
              {t("Next forecast hour")}: {formatTime(current?.validAt)} EAT
            </span>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-7">
        {loading ? (
          <div
            aria-label={t("Loading forecast…")}
            className="grid min-h-48 animate-pulse gap-4 rounded-xl bg-canvas p-5 sm:grid-cols-2 motion-reduce:animate-none"
            role="status"
          >
            <div className="rounded-xl bg-brand-soft/70" />
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-brand-soft/60" />
              <div className="rounded-xl bg-brand-soft/60" />
              <div className="rounded-xl bg-brand-soft/60" />
              <div className="rounded-xl bg-brand-soft/60" />
            </div>
          </div>
        ) : error || !brief ? (
          <div className="rounded-xl border border-sand bg-sand p-5">
            <p className="font-semibold text-ink">
              {t("We could not load the coastal forecast.")}
            </p>
            <p className="mt-1 text-sm leading-6 text-signal">
              {t(
                "Check your connection, or use the official KMD forecast below.",
              )}
            </p>
            <button
              className={`${buttonClassName("secondary", "compact")} mt-4`}
              onClick={() => setRefreshCount((count) => count + 1)}
              type="button"
            >
              {t("Try again")}
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <div className="relative isolate overflow-hidden rounded-2xl bg-ocean-deep p-5 text-on-brand sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-36 -right-8 h-40 w-72 rounded-[50%] border-[18px] border-on-brand/5"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-on-brand/70">
                      {t("Significant wave height")}
                    </p>
                    <p className="mt-3 flex items-baseline gap-2">
                      <span className="text-5xl font-semibold tracking-tight sm:text-6xl">
                        {hasMarine
                          ? formatValue(current?.marine?.waveHeightM)
                          : "—"}
                      </span>
                      <span className="text-lg text-on-brand/75">m</span>
                    </p>
                  </div>
                  <span className="rounded-full border border-on-brand/20 bg-on-brand/10 px-3 py-1.5 text-xs font-semibold text-seafoam">
                    {t("ECMWF WAM waves")}
                  </span>
                </div>
                <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-on-brand/15 pt-4">
                  <CompactMetric
                    label={t("Wave period")}
                    value={
                      hasMarine
                        ? formatValue(current?.marine?.wavePeriodSec)
                        : "—"
                    }
                    unit={t("seconds")}
                  />
                  <CompactMetric
                    label={t("Wave direction (from)")}
                    value={
                      hasMarine
                        ? formatValue(current?.marine?.waveDirectionDeg, 0)
                        : "—"
                    }
                    unit="°"
                  />
                </div>
                {!hasMarine && (
                  <p className="relative mt-3 text-sm text-on-brand/75">
                    {t(
                      "Wave model data is unavailable for this area right now.",
                    )}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <MetricCard
                  label={t("Air temperature")}
                  value={
                    hasWeather
                      ? formatValue(current?.weather?.airTemperatureC)
                      : "—"
                  }
                  unit="°C"
                  footnote={t("ECMWF IFS · 2 m temperature")}
                />
                <MetricCard
                  label={t("Wind speed")}
                  value={
                    hasWeather
                      ? formatValue(current?.weather?.windSpeedKph)
                      : "—"
                  }
                  unit="km/h"
                  footnote={t("ECMWF IFS · 10 m wind")}
                />
                <MetricCard
                  label={t("Wind direction (from)")}
                  value={
                    hasWeather
                      ? formatValue(current?.weather?.windDirectionDeg, 0)
                      : "—"
                  }
                  unit="°"
                  footnote={t("ECMWF IFS · 10 m wind")}
                />
                <MetricCard
                  label={t("Wind gusts")}
                  value={
                    hasWeather
                      ? formatValue(current?.weather?.windGustsKph)
                      : "—"
                  }
                  unit="km/h"
                  footnote={t("ECMWF IFS · 10 m wind")}
                />
                <MetricCard
                  label={t("Rainfall")}
                  value={
                    hasWeather
                      ? formatValue(current?.weather?.precipitationMm)
                      : "—"
                  }
                  unit="mm"
                  footnote={t("Previous forecast hour total")}
                />
              </div>
            </div>
            {!hasWeather && (
              <p className="mt-3 text-sm text-ink-muted" role="status">
                {t(
                  "Weather model data is unavailable for this area right now.",
                )}
              </p>
            )}

            <div className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-ocean-deep">
                    {t("Coming hours")}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {t("Hourly model values · East Africa Time")}
                  </p>
                </div>
                <span className="text-xs text-ink-muted">
                  {t("Brief checked at {time}", {
                    time: formatCheckedAt(brief.checkedAt),
                  })}
                </span>
              </div>
              <ol className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-6">
                {brief.hours.map((hour) => (
                  <ForecastHourCard
                    formatValue={formatValue}
                    hour={hour}
                    key={hour.validAt}
                    time={formatTime(hour.validAt)}
                    t={t}
                  />
                ))}
              </ol>
            </div>
          </>
        )}

        <div className="mt-6 rounded-xl border border-sand bg-sand/80 px-4 py-3 text-sm leading-6 text-ink">
          <p className="font-semibold">{t("Use official safety guidance")}</p>
          <p className="mt-1">
            {t(
              "This is model guidance for a representative coastal grid area, not a measurement or a KMD forecast. It is not for navigation or safety decisions; check the official KMD marine bulletin.",
            )}
          </p>
          <p className="mt-1 text-xs text-signal">
            {t("Forecast data may be cached for up to 30 minutes.")}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 font-semibold">
            <ExternalLink href="https://meteo.go.ke/our-products/daily-marine-forecast/">
              {t("KMD daily marine forecast")}
            </ExternalLink>
            <ExternalLink href="https://meteo.go.ke/our-products/7-days-marine-forecast/">
              {t("KMD seven-day outlook")}
            </ExternalLink>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-ink-muted">
          <span>{t("Wave model: ECMWF WAM · weather model: ECMWF IFS.")}</span>
          <ExternalLink href="https://open-meteo.com/">
            {t("Data served by Open-Meteo")}
          </ExternalLink>
          <ExternalLink href="https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-wam">
            {t("ECMWF WAM source")}
          </ExternalLink>
          <ExternalLink href="https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-ifs">
            {t("ECMWF IFS source")}
          </ExternalLink>
          <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
            {t("CC BY 4.0 license")}
          </ExternalLink>
          <ExternalLink href="https://open-meteo.com/en/terms">
            {t("Data terms and attribution")}
          </ExternalLink>
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  unit,
  footnote,
}: {
  label: string;
  value: string;
  unit: string;
  footnote: string;
}) {
  return (
    <div className="flex min-h-28 flex-col justify-between rounded-xl border border-border bg-canvas p-3.5 sm:p-4">
      <span className="text-xs font-medium leading-5 text-ink-muted">
        {label}
      </span>
      <p className="mt-2 flex items-baseline gap-1.5 text-ocean-deep">
        <span className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {value}
        </span>
        <span className="text-xs font-medium text-ink-muted">{unit}</span>
      </p>
      <span className="mt-1 text-[0.7rem] text-ink-muted">{footnote}</span>
    </div>
  );
}

function CompactMetric({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <div>
      <p className="text-xs text-on-brand/70">{label}</p>
      <p className="mt-1 font-semibold text-on-brand">
        {value}{" "}
        <span className="text-xs font-medium text-on-brand/70">{unit}</span>
      </p>
    </div>
  );
}

function ForecastHourCard({
  hour,
  time,
  formatValue,
  t,
}: {
  hour: CoastalForecastHour;
  time: string;
  formatValue: (value: number | null | undefined, digits?: number) => string;
  t: ReturnType<typeof useReporterLocale>["t"];
}) {
  return (
    <li className="rounded-xl border border-border bg-surface px-3 py-3">
      <p className="text-xs font-semibold text-ink">{time}</p>
      <p className="mt-2 text-sm font-semibold text-ocean-deep">
        {formatValue(hour.marine?.waveHeightM)} m
      </p>
      <p className="mt-0.5 text-[0.7rem] text-ink-muted">{t("Waves")}</p>
      <div className="mt-2 border-t border-border pt-2">
        <p className="text-sm font-semibold text-ink">
          {formatValue(hour.weather?.windSpeedKph, 0)} km/h
        </p>
        <p className="mt-0.5 text-[0.7rem] text-ink-muted">{t("Wind")}</p>
      </div>
    </li>
  );
}

function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      className="source-link gap-1 text-brand-strong underline decoration-brand/40 underline-offset-2 hover:decoration-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {children}
      <MvuviIcon aria-hidden="true" name="arrow" size={13} />
    </a>
  );
}
