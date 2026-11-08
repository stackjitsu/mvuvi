"use client";

import { useEffect, useRef } from "react";
import { LngLatBounds, Map, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export type DroneRouteMapProps = {
  /** [longitude, latitude] positions of the route being edited. */
  points: Array<[number, number]>;
  onAddPoint: (point: [number, number]) => void;
  label: string;
  onError: () => void;
};

const EMPTY = { type: "FeatureCollection" as const, features: [] };

function routeData(points: Array<[number, number]>) {
  return {
    type: "FeatureCollection" as const,
    features: [
      ...(points.length > 1
        ? [
            {
              type: "Feature" as const,
              properties: {},
              geometry: { type: "LineString" as const, coordinates: points },
            },
          ]
        : []),
      ...points.map((point, index) => ({
        type: "Feature" as const,
        properties: { index: index + 1 },
        geometry: { type: "Point" as const, coordinates: point },
      })),
    ],
  };
}

/**
 * Route editor map: tap to add the next route point. Same MapLibre style and
 * request policy as the other opt-in maps; loaded only from "Open map".
 * Points are drawn in the browser and are not sent to the map provider.
 */
export function DroneRouteMap({
  points,
  onAddPoint,
  label,
  onError,
}: DroneRouteMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const current = useRef({ points, onAddPoint, onError });
  useEffect(() => {
    current.current = { points, onAddPoint, onError };
    const source = mapRef.current?.getSource("drone-route") as
      GeoJSONSource | undefined;
    source?.setData(routeData(points));
  }, [points, onAddPoint, onError]);

  useEffect(() => {
    if (!container.current) return;
    const styles = getComputedStyle(container.current);
    const brand = styles.getPropertyValue("--color-brand").trim() || "#1b6b4a";
    let map: Map | null = null;
    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const fail = () => {
      if (active) current.current.onError();
    };
    try {
      const initial = current.current.points;
      map = new Map({
        container: container.current,
        style: "https://tiles.stadiamaps.com/styles/osm_bright.json",
        center: initial[0] ?? [39.6682, -4.0435],
        zoom: initial.length ? 15 : 12,
        attributionControl: { compact: false },
        transformRequest: (url) => ({
          url,
          credentials: "same-origin",
          referrerPolicy: "origin",
        }),
      });
      mapRef.current = map;
      map.getCanvas().setAttribute("aria-label", label);
      map.on("error", fail);
      map.getCanvas().addEventListener("webglcontextlost", fail);
      timeout = setTimeout(fail, 20_000);
      const loaded = map;
      loaded.once("load", () => {
        clearTimeout(timeout);
        if (!active) return;
        loaded.addSource("drone-route", {
          type: "geojson",
          data: initial.length ? routeData(initial) : EMPTY,
        });
        loaded.addLayer({
          id: "drone-route-line",
          type: "line",
          source: "drone-route",
          filter: ["==", ["geometry-type"], "LineString"],
          paint: { "line-color": brand, "line-width": 3 },
        });
        loaded.addLayer({
          id: "drone-route-points",
          type: "circle",
          source: "drone-route",
          filter: ["==", ["geometry-type"], "Point"],
          paint: {
            "circle-color": "#ffffff",
            "circle-stroke-color": brand,
            "circle-stroke-width": 2,
            "circle-radius": 5,
          },
        });
        if (initial.length > 1) {
          const bounds = initial.reduce(
            (box, point) => box.extend(point),
            new LngLatBounds(initial[0], initial[0]),
          );
          loaded.fitBounds(bounds, { padding: 40, maxZoom: 17, duration: 0 });
        }
        loaded.on("click", (event) => {
          current.current.onAddPoint([
            Math.round(event.lngLat.lng * 1e7) / 1e7,
            Math.round(event.lngLat.lat * 1e7) / 1e7,
          ]);
        });
      });
    } catch {
      fail();
    }
    return () => {
      active = false;
      clearTimeout(timeout);
      map?.getCanvas().removeEventListener("webglcontextlost", fail);
      map?.off("error", fail);
      map?.remove();
      mapRef.current = null;
    };
    // One map per opening; point changes update the source above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="relative h-80 w-full overflow-hidden rounded-lg bg-surface"
      ref={container}
    />
  );
}
