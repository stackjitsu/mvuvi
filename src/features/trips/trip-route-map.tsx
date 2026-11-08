"use client";

import { useEffect, useRef } from "react";
import { LngLatBounds, Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export type TripRouteMapPoint = {
  latitude: number;
  longitude: number;
  fresh: boolean;
};

export type TripRouteMapProps = {
  points: TripRouteMapPoint[];
  label: string;
  onError: () => void;
};

/**
 * Read-only route of reported tracker positions, using the same MapLibre
 * style and request policy as the report location map. Loaded only from an
 * explicit "Open map" action. The line joins reported fixes; it is not a
 * measured track between them.
 */
export function TripRouteMap({ points, label, onError }: TripRouteMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const current = useRef({ points, onError });
  useEffect(() => {
    current.current = { points, onError };
  }, [points, onError]);

  useEffect(() => {
    if (!container.current) return;
    const styles = getComputedStyle(container.current);
    const brand = styles.getPropertyValue("--color-brand").trim() || "#0f766e";
    const muted =
      styles.getPropertyValue("--color-ink-muted").trim() || "#64748b";
    let map: Map | null = null;
    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const markers: Marker[] = [];
    const fail = () => {
      if (active) current.current.onError();
    };
    try {
      const initial = current.current.points;
      const last = initial.at(-1);
      map = new Map({
        container: container.current,
        style: "https://tiles.stadiamaps.com/styles/osm_bright.json",
        center: last ? [last.longitude, last.latitude] : [39.6682, -4.0435],
        zoom: last ? 12 : 9,
        attributionControl: { compact: false },
        transformRequest: (url) => ({
          url,
          credentials: "same-origin",
          referrerPolicy: "origin",
        }),
      });
      map.getCanvas().setAttribute("aria-label", label);
      map.on("error", fail);
      map.getCanvas().addEventListener("webglcontextlost", fail);
      timeout = setTimeout(fail, 20_000);
      const loaded = map;
      loaded.once("load", () => {
        clearTimeout(timeout);
        if (!active) return;
        const coordinates = initial.map(
          (point) => [point.longitude, point.latitude] as [number, number],
        );
        loaded.addSource("trip-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates },
          },
        });
        loaded.addLayer({
          id: "trip-route-line",
          type: "line",
          source: "trip-route",
          paint: {
            "line-color": brand,
            "line-width": 3,
            "line-dasharray": [2, 1],
          },
        });
        for (const [index, point] of initial.entries()) {
          const isLast = index === initial.length - 1;
          markers.push(
            new Marker({
              color: isLast && point.fresh ? brand : muted,
              scale: isLast ? 0.9 : 0.5,
            })
              .setLngLat([point.longitude, point.latitude])
              .addTo(loaded),
          );
        }
        if (coordinates.length > 1) {
          const bounds = coordinates.reduce(
            (box, coordinate) => box.extend(coordinate),
            new LngLatBounds(coordinates[0], coordinates[0]),
          );
          loaded.fitBounds(bounds, { padding: 40, maxZoom: 14, duration: 0 });
        }
      });
    } catch {
      fail();
    }
    return () => {
      active = false;
      clearTimeout(timeout);
      for (const marker of markers) marker.remove();
      map?.getCanvas().removeEventListener("webglcontextlost", fail);
      map?.off("error", fail);
      map?.remove();
    };
    // One map instance per opening; the parent remounts it for a new trip.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="relative h-80 w-full overflow-hidden rounded bg-surface"
      ref={container}
    />
  );
}
