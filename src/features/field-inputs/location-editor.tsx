"use client";

import { useRef, useState } from "react";
import {
  MapLocationPicker,
  parseMapCoordinates,
} from "@/features/reports/map-location-picker";
import {
  LocationCaptureError,
  locationCaptureErrorMessage,
  requestBrowserLocation,
} from "@/features/reports/report-location";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { translateKnownOrFallback } from "@/features/locale/messages";

export type LocationValue = {
  latitude: string;
  longitude: string;
  source: "manual_entry" | "browser_geolocation";
  accuracyMeters: number | null;
  confirmed: boolean;
};

export const EMPTY_LOCATION: LocationValue = {
  latitude: "",
  longitude: "",
  source: "manual_entry",
  accuracyMeters: null,
  confirmed: false,
};

export function LocationEditor({
  value,
  onChange,
  disabled = false,
  errors = {},
  idPrefix,
  title,
}: {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  disabled?: boolean;
  errors?: Record<string, string[]>;
  idPrefix: string;
  title?: string;
}) {
  const { t, locale } = useReporterLocale();
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const requestVersion = useRef(0);

  const inputClassName =
    "min-h-12 w-full rounded border border-border bg-surface px-4 py-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

  function setCoordinates(
    latitude: string,
    longitude: string,
    source: LocationValue["source"],
    accuracyMeters: number | null,
  ) {
    onChange({
      latitude,
      longitude,
      source,
      accuracyMeters,
      confirmed: false,
    });
  }

  async function requestCurrentLocation() {
    const version = requestVersion.current + 1;
    requestVersion.current = version;
    setLocationBusy(true);
    setLocationError(null);
    try {
      const captured = await requestBrowserLocation(
        typeof navigator === "undefined" ? null : navigator.geolocation,
      );
      if (requestVersion.current !== version) return;
      onChange({
        latitude: String(captured.latitude),
        longitude: String(captured.longitude),
        source: "browser_geolocation",
        accuracyMeters: captured.accuracyMeters,
        confirmed: false,
      });
    } catch (error) {
      if (requestVersion.current !== version) return;
      setLocationError(
        error instanceof LocationCaptureError
          ? locationCaptureErrorMessage(error.code)
          : locationCaptureErrorMessage("position_unavailable"),
      );
    } finally {
      if (requestVersion.current === version) setLocationBusy(false);
    }
  }

  return (
    <MapLocationPicker
      latitude={value.latitude}
      longitude={value.longitude}
      onSelect={(coordinates) => {
        requestVersion.current += 1;
        setLocationBusy(false);
        setLocationError(null);
        setCoordinates(
          String(coordinates.latitude),
          String(coordinates.longitude),
          "manual_entry",
          null,
        );
      }}
      disabled={disabled}
      description={t(
        "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private record.",
      )}
      title={title ?? t("Observation location")}
    >
      <button
        className="min-h-12 rounded border border-border px-4 py-3 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
        disabled={locationBusy || disabled}
        onClick={() => void requestCurrentLocation()}
        type="button"
      >
        {locationBusy ? t("Getting location…") : t("Use my current location")}
      </button>
      {locationError ? (
        <p className="text-sm font-medium text-amber-900" role="alert">
          {translateKnownOrFallback(
            locale,
            locationError,
            "The location is temporarily unavailable. Enter coordinates manually.",
          )}
        </p>
      ) : null}
      {value.source === "browser_geolocation" &&
      value.accuracyMeters !== null ? (
        <p className="text-sm leading-5 text-slate-600" role="status">
          {t("Approximate GPS accuracy")}: ±
          {new Intl.NumberFormat(locale, {
            maximumFractionDigits: 1,
          }).format(value.accuracyMeters)}{" "}
          m.{" "}
          {t(
            "Check the coordinates against the place you observed before confirming.",
          )}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            className="block space-y-2 text-sm font-medium text-slate-800"
            htmlFor={`${idPrefix}-latitude`}
          >
            {t("Latitude")}
            <input
              aria-invalid={Boolean(errors.latitude)}
              className={inputClassName}
              disabled={disabled}
              id={`${idPrefix}-latitude`}
              max="90"
              min="-90"
              onChange={(event) => {
                requestVersion.current += 1;
                setLocationBusy(false);
                setCoordinates(
                  event.currentTarget.value,
                  value.longitude,
                  "manual_entry",
                  null,
                );
              }}
              placeholder="-3.3869"
              required
              step="any"
              type="number"
              value={value.latitude}
            />
          </label>
          <p className="mt-1 text-xs text-slate-500">
            {t("WGS84, from −90 to 90")}
          </p>
          {errors.latitude?.[0] ? (
            <p className="mt-1 text-sm font-medium text-red-800" role="alert">
              {errors.latitude[0]}
            </p>
          ) : null}
        </div>
        <div>
          <label
            className="block space-y-2 text-sm font-medium text-slate-800"
            htmlFor={`${idPrefix}-longitude`}
          >
            {t("Longitude")}
            <input
              aria-invalid={Boolean(errors.longitude)}
              className={inputClassName}
              disabled={disabled}
              id={`${idPrefix}-longitude`}
              max="180"
              min="-180"
              onChange={(event) => {
                requestVersion.current += 1;
                setLocationBusy(false);
                setCoordinates(
                  value.latitude,
                  event.currentTarget.value,
                  "manual_entry",
                  null,
                );
              }}
              placeholder="35.7516"
              required
              step="any"
              type="number"
              value={value.longitude}
            />
          </label>
          <p className="mt-1 text-xs text-slate-500">
            {t("WGS84, from −180 to 180")}
          </p>
          {errors.longitude?.[0] ? (
            <p className="mt-1 text-sm font-medium text-red-800" role="alert">
              {errors.longitude[0]}
            </p>
          ) : null}
        </div>
      </div>
      <div>
        <label className="flex items-start gap-3 rounded-md bg-[var(--color-surface-muted)] p-4 text-sm leading-6 text-[var(--color-ink)]">
          <input
            aria-invalid={Boolean(errors.locationConfirmation)}
            checked={value.confirmed}
            className="mt-1 size-5 accent-teal-800"
            onChange={(event) =>
              onChange({ ...value, confirmed: event.currentTarget.checked })
            }
            disabled={disabled}
            required
            type="checkbox"
          />
          <span>
            {t(
              "I confirm that the displayed WGS84 coordinates are correct for this observation.",
            )}
          </span>
        </label>
        {errors.locationConfirmation?.[0] ? (
          <p className="mt-1 text-sm font-medium text-red-800" role="alert">
            {errors.locationConfirmation[0]}
          </p>
        ) : null}
      </div>
    </MapLocationPicker>
  );
}

export function normalizedLocation(value: LocationValue) {
  const coordinates = parseMapCoordinates(value.latitude, value.longitude);
  return coordinates && value.confirmed
    ? {
        ...coordinates,
        confirmed: true as const,
        source: value.source,
        accuracyMeters: value.accuracyMeters,
      }
    : null;
}
