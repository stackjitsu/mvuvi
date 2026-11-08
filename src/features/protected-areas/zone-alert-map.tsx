"use client";

import { useEffect, useRef } from "react";
import { LngLatBounds, Map } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Geometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] };

export type ZoneAlertMapProps = {
  geometry: Geometry;
  points: Array<{ latitude: number; longitude: number }>;
  label: string;
  onError: () => void;
};

/**
 * Read-only map of one protected-area boundary and the reported positions
 * inside it. Same MapLibre style and request policy as the trip route map;
 * loaded only from an explicit "Open map" action. Positions are drawn in the
 * browser and never sent to the map provider.
 */
export function ZoneAlertMap({
  geometry,
  points,
  label,
  onError,
}: ZoneAlertMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const current = useRef({ geometry, points, onError });
  useEffect(() => {
    current.current = { geometry, points, onError };
  }, [geometry, points, onError]);

  useEffect(() => {
    if (!container.current) return;
    const styles = getComputedStyle(container.current);
    const danger =
      styles.getPropertyValue("--color-danger").trim() || "#b42318";
    const signal =
      styles.getPropertyValue("--color-signal").trim() || "#b45309";
    let map: Map | null = null;
    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const fail = () => {
      if (active) current.current.onError();
    };
    try {
      const initial = current.current;
      const rings =
        initial.geometry.type === "Polygon"
          ? [initial.geometry.coordinates[0]]
          : initial.geometry.coordinates.map((polygon) => polygon[0]);
      const corners = rings.flat() as Array<[number, number]>;
      const bounds = corners.reduce(
        (box, corner) => box.extend(corner),
        new LngLatBounds(corners[0], corners[0]),
      );
      map = new Map({
        container: container.current,
        style: "https://tiles.stadiamaps.com/styles/osm_bright.json",
        bounds,
        fitBoundsOptions: { padding: 32 },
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
        loaded.addSource("zone", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: initial.geometry },
        });
        loaded.addLayer({
          id: "zone-fill",
          type: "fill",
          source: "zone",
          paint: { "fill-color": signal, "fill-opacity": 0.15 },
        });
        loaded.addLayer({
          id: "zone-line",
          type: "line",
          source: "zone",
          paint: { "line-color": signal, "line-width": 2 },
        });
        loaded.addSource("zone-points", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: initial.points.map((point) => ({
              type: "Feature",
              properties: {},
              geometry: {
                type: "Point",
                coordinates: [point.longitude, point.latitude],
              },
            })),
          },
        });
        loaded.addLayer({
          id: "zone-points-circle",
          type: "circle",
          source: "zone-points",
          paint: {
            "circle-color": danger,
            "circle-radius": 5,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5,
          },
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
    };
    // One map instance per opening; the parent remounts it for a new alert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="relative h-72 w-full overflow-hidden rounded bg-surface"
      ref={container}
    />
  );
}
