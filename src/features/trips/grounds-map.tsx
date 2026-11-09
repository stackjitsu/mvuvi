"use client";

import { useEffect, useRef } from "react";
import { LngLatBounds, Map } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export type GroundsMapCell = {
  id: string;
  south: number;
  west: number;
  north: number;
  east: number;
  positions: number;
};

export type GroundsMapProps = {
  cells: GroundsMapCell[];
  label: string;
  onError: () => void;
};

/**
 * Fishing-grounds cells drawn as rectangles, using the same MapLibre style and
 * request policy as the trip route map. Loaded only from an explicit "Open
 * map" action. Draws aggregate cells only, never positions or tracks.
 */
export function GroundsMap({ cells, label, onError }: GroundsMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const current = useRef({ cells, onError });
  useEffect(() => {
    current.current = { cells, onError };
  }, [cells, onError]);

  useEffect(() => {
    if (!container.current) return;
    const styles = getComputedStyle(container.current);
    const brand = styles.getPropertyValue("--color-brand").trim() || "#1d6f86";
    let map: Map | null = null;
    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const fail = () => {
      if (active) current.current.onError();
    };
    try {
      const initial = current.current.cells;
      const max = Math.max(1, ...initial.map((cell) => cell.positions));
      const first = initial[0];
      map = new Map({
        container: container.current,
        style: "https://tiles.stadiamaps.com/styles/osm_bright.json",
        center: first
          ? [(first.west + first.east) / 2, (first.south + first.north) / 2]
          : [39.6682, -4.0435],
        zoom: first ? 11 : 9,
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
        loaded.addSource("grounds-cells", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: initial.map((cell) => ({
              type: "Feature",
              properties: {
                id: cell.id,
                weight: 0.2 + 0.6 * (cell.positions / max),
              },
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [cell.west, cell.south],
                    [cell.east, cell.south],
                    [cell.east, cell.north],
                    [cell.west, cell.north],
                    [cell.west, cell.south],
                  ],
                ],
              },
            })),
          },
        });
        loaded.addLayer({
          id: "grounds-cells-fill",
          type: "fill",
          source: "grounds-cells",
          paint: { "fill-color": brand, "fill-opacity": ["get", "weight"] },
        });
        loaded.addLayer({
          id: "grounds-cells-outline",
          type: "line",
          source: "grounds-cells",
          paint: { "line-color": brand, "line-width": 1 },
        });
        if (initial.length > 1) {
          const bounds = initial.reduce(
            (box, cell) =>
              box
                .extend([cell.west, cell.south])
                .extend([cell.east, cell.north]),
            new LngLatBounds(
              [initial[0].west, initial[0].south],
              [initial[0].east, initial[0].north],
            ),
          );
          loaded.fitBounds(bounds, { padding: 40, maxZoom: 13, duration: 0 });
        }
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
    // One map instance per opening; the parent remounts it for new cells.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="relative h-80 w-full overflow-hidden rounded bg-surface"
      ref={container}
    />
  );
}
