"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { LocationMapProps } from "./location-map";

export type MapCoordinates = { latitude: number; longitude: number };

/** Blank inputs are not zero. Both members must be valid WGS84 coordinates. */
export function parseMapCoordinates(
  latitude: string,
  longitude: string,
): MapCoordinates | null {
  if (!latitude.trim() || !longitude.trim()) return null;
  const lat = Number(latitude);
  const lon = Number(longitude);
  return Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
    ? { latitude: lat, longitude: lon }
    : null;
}

export function normalizeMapClick(
  latitude: number,
  longitude: number,
): MapCoordinates | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    latitude: Math.max(-90, Math.min(90, latitude)),
    longitude: ((((longitude + 180) % 360) + 360) % 360) - 180,
  };
}

const controlClass =
  "min-h-12 rounded border border-border px-4 py-3 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60";

export function MapLocationPicker({
  children,
  title,
  description,
  latitude,
  longitude,
  onSelect,
  disabled = false,
}: {
  children: ReactNode;
  title: string;
  description: string;
  latitude: string;
  longitude: string;
  onSelect: (coordinates: MapCoordinates) => void;
  disabled?: boolean;
}) {
  const { t } = useReporterLocale();
  const [Renderer, setRenderer] =
    useState<ComponentType<LocationMapProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const loadVersion = useRef(0);
  const mapActive = useRef(false);

  useEffect(() => {
    function offline() {
      // Connectivity changes are not map failures until the reporter opts in.
      if (!mapActive.current) return;
      mapActive.current = false;
      loadVersion.current += 1;
      setOpen(false);
      setLoading(false);
      setFailed(true);
    }
    function online() {
      setFailed(false);
    }
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      mapActive.current = false;
      loadVersion.current += 1;
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);

  async function openMap() {
    if (disabled) return;
    setFailed(false);
    if (!navigator.onLine) {
      setFailed(true);
      return;
    }
    const version = ++loadVersion.current;
    mapActive.current = true;
    setLoading(true);
    try {
      // Deliberately event-driven: neither the renderer nor its CSS is imported before consent.
      const rendererModule = await import("./location-map");
      if (version !== loadVersion.current) return;
      setRenderer(() => rendererModule.ReportMap);
      setOpen(true);
    } catch {
      if (version === loadVersion.current) {
        mapActive.current = false;
        setFailed(true);
      }
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }

  return (
    <fieldset className="space-y-4 border-0 p-0">
      <legend className="font-semibold text-[var(--color-ink)]">{title}</legend>
      <p className="max-w-xl text-sm leading-6 text-ink-muted">{description}</p>
      <div className="space-y-3 rounded bg-surface-muted p-4">
        <p className="text-sm leading-6 text-ink" id="map-privacy">
          {t(
            "Opening the map shares your IP address and viewed map area with Stadia Maps. No photos, account details, report IDs, or descriptions are sent. Manual coordinates and GPS remain available without opening the map.",
          )}
        </p>
        <button
          aria-describedby="map-privacy"
          aria-expanded={open}
          className={controlClass}
          disabled={disabled || loading}
          type="button"
          onClick={() => {
            if (open) {
              mapActive.current = false;
              loadVersion.current += 1;
              setOpen(false);
            } else void openMap();
          }}
        >
          {loading ? t("Loading map…") : open ? t("Close map") : t("Open map")}
        </button>
        {failed ? (
          <p className="text-sm text-ink" role="alert">
            {t(
              "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.",
            )}
          </p>
        ) : null}
        {open && Renderer ? (
          <>
            <p className="text-sm leading-6 text-ink-muted">
              {t(
                "Click the map to choose a location, or use the latitude and longitude fields below with your keyboard. Confirm the coordinates before submitting.",
              )}
            </p>
            <Renderer
              selected={parseMapCoordinates(latitude, longitude)}
              disabled={disabled}
              onSelect={onSelect}
              label={t("Observation location map")}
              onError={() => {
                mapActive.current = false;
                setOpen(false);
                setFailed(true);
              }}
            />
          </>
        ) : null}
      </div>
      {children}
    </fieldset>
  );
}
