"use client";

import { useEffect, useRef } from "react";
import { Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { normalizeMapClick, type MapCoordinates } from "./map-location-picker";

export type LocationMapProps = {
  selected: MapCoordinates | null;
  disabled: boolean;
  label: string;
  onSelect: (coordinates: MapCoordinates) => void;
  onError: () => void;
};

/** Loaded only from the explicit Open map action. No geolocation control or telemetry. */
export function ReportMap({
  selected,
  disabled,
  label,
  onSelect,
  onError,
}: LocationMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const markerColor = useRef<string | undefined>(undefined);
  const current = useRef({ selected, disabled, onSelect, onError });
  useEffect(() => {
    current.current = { selected, disabled, onSelect, onError };
  }, [selected, disabled, onSelect, onError]);

  useEffect(() => {
    if (!container.current) return;
    markerColor.current = getComputedStyle(container.current)
      .getPropertyValue("--color-brand")
      .trim();
    let map: Map | null = null;
    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const fail = () => {
      if (active) current.current.onError();
    };
    try {
      const initial = current.current.selected;
      map = new Map({
        container: container.current,
        style: "https://tiles.stadiamaps.com/styles/osm_bright.json",
        center: initial
          ? [initial.longitude, initial.latitude]
          : [39.6682, -4.0435],
        zoom: initial ? 14 : 10,
        attributionControl: { compact: false },
        // Domain authentication needs the origin, never the private draft/report URL.
        transformRequest: (url) => ({
          url,
          credentials: "same-origin",
          referrerPolicy: "origin",
        }),
      });
      mapRef.current = map;
      map.getCanvas().setAttribute("aria-label", label);
      map.on("click", (event) => {
        if (!active || current.current.disabled) return;
        const coordinates = normalizeMapClick(
          event.lngLat.lat,
          event.lngLat.lng,
        );
        if (coordinates) current.current.onSelect(coordinates);
      });
      map.on("error", fail);
      map.getCanvas().addEventListener("webglcontextlost", fail);
      timeout = setTimeout(fail, 20_000);
      map.once("load", () => clearTimeout(timeout));
      if (initial) {
        markerRef.current = new Marker({ color: markerColor.current })
          .setLngLat([initial.longitude, initial.latitude])
          .addTo(map);
      }
    } catch {
      fail();
    }
    return () => {
      active = false;
      clearTimeout(timeout);
      markerRef.current?.remove();
      markerRef.current = null;
      map?.getCanvas().removeEventListener("webglcontextlost", fail);
      map?.off("error", fail);
      map?.remove();
      mapRef.current = null;
    };
    // The instance lives for one opt-in opening, not for each coordinate edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const latitude = selected?.latitude;
  const longitude = selected?.longitude;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (latitude === undefined || longitude === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const point: [number, number] = [longitude, latitude];
    if (!markerRef.current)
      markerRef.current = new Marker({ color: markerColor.current })
        .setLngLat(point)
        .addTo(map);
    else markerRef.current.setLngLat(point);
    map.jumpTo({ center: point });
  }, [latitude, longitude]);

  useEffect(() => {
    mapRef.current?.getCanvas().setAttribute("aria-label", label);
  }, [label]);

  return (
    <div
      className="relative h-80 w-full overflow-hidden rounded bg-surface"
      ref={container}
    />
  );
}
