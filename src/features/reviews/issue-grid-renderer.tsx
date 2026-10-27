"use client";

import { useEffect, useRef } from "react";
import type { FeatureCollection } from "geojson";
import {
  Map as MapLibreMap,
  type GeoJSONSource,
  type MapMouseEvent,
  type PropertyValueSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { IssueGridCell } from "./issue-grid-api";

const SOURCE_ID = "reviewer-issue-grid";
const FILL_LAYER_ID = "reviewer-issue-grid-fill";
const LINE_LAYER_ID = "reviewer-issue-grid-outline";

export function IssueGridRenderer({
  cells,
  selectedCellId,
  onSelect,
  onError,
  label,
}: {
  cells: IssueGridCell[];
  selectedCellId: string | null;
  onSelect: (cellId: string) => void;
  onError: () => void;
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const current = useRef({ cells, selectedCellId, onSelect, onError, label });
  useEffect(() => {
    current.current = { cells, selectedCellId, onSelect, onError, label };
  }, [cells, selectedCellId, onSelect, onError, label]);

  useEffect(() => {
    if (!container.current) return;
    let active = true;
    const fail = () => {
      if (active) current.current.onError();
    };
    let map: MapLibreMap | null = null;
    try {
      map = new MapLibreMap({
        container: container.current,
        style: "https://tiles.stadiamaps.com/styles/osm_bright.json",
        center: [39.6682, -4.0435],
        zoom: 6,
        attributionControl: { compact: false },
        transformRequest: (url) => ({
          url,
          credentials: "same-origin",
          referrerPolicy: "origin",
        }),
      });
      mapRef.current = map;
      map.getCanvas().setAttribute("aria-label", current.current.label);
      map.on("error", fail);
      map.getCanvas().addEventListener("webglcontextlost", fail);
      map.once("load", () => {
        if (!active || !map) return;
        map.addSource(SOURCE_ID, {
          type: "geojson",
          data: toGeoJson(current.current.cells),
          promoteId: "cellId",
        });
        map.addLayer({
          id: FILL_LAYER_ID,
          type: "fill",
          source: SOURCE_ID,
          paint: {
            "fill-color": layerColorExpression(),
            "fill-opacity": [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              0.72,
              0.4,
            ],
          },
        });
        map.addLayer({
          id: LINE_LAYER_ID,
          type: "line",
          source: SOURCE_ID,
          paint: {
            "line-color": [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              "#111827",
              "#ffffff",
            ],
            "line-width": [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              2.5,
              1,
            ],
          },
        });
        const click = (event: MapMouseEvent) => {
          const feature = map?.queryRenderedFeatures(event.point, {
            layers: [FILL_LAYER_ID],
          })[0];
          const cellId = feature?.properties?.cellId;
          if (typeof cellId === "string") current.current.onSelect(cellId);
        };
        map.on("click", FILL_LAYER_ID, click);
        map.on("mouseenter", FILL_LAYER_ID, () => {
          if (map) map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", FILL_LAYER_ID, () => {
          if (map) map.getCanvas().style.cursor = "";
        });
        fitCells(map, current.current.cells);
      });
    } catch {
      fail();
    }
    return () => {
      active = false;
      map?.getCanvas().removeEventListener("webglcontextlost", fail);
      map?.off("error", fail);
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(toGeoJson(cells));
    fitCells(map, cells);
  }, [cells]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource(SOURCE_ID)) return;
    for (const cell of current.current.cells) {
      map.setFeatureState(
        { source: SOURCE_ID, id: cell.cellId },
        { selected: cell.cellId === selectedCellId },
      );
    }
  }, [cells, selectedCellId]);

  useEffect(() => {
    mapRef.current?.getCanvas().setAttribute("aria-label", label);
  }, [label]);

  return (
    <div
      className="relative h-[28rem] w-full overflow-hidden rounded bg-surface"
      ref={container}
    />
  );
}

function toGeoJson(cells: IssueGridCell[]): FeatureCollection {
  const cellsById = new Map<string, IssueGridCell[]>();
  for (const cell of cells) {
    const group = cellsById.get(cell.cellId) ?? [];
    group.push(cell);
    cellsById.set(cell.cellId, group);
  }

  return {
    type: "FeatureCollection",
    features: [...cellsById.entries()].map(([cellId, group]) => {
      const cell = group[0]!;
      return {
        type: "Feature" as const,
        id: cellId,
        properties: {
          cellId,
          layer: group.length > 1 ? "all" : cell.layer,
          month: cell.month,
          layerCount: group.length,
        },
        geometry: {
          type: "Polygon" as const,
          coordinates: [
            [
              [cell.bounds.west, cell.bounds.south],
              [cell.bounds.east, cell.bounds.south],
              [cell.bounds.east, cell.bounds.north],
              [cell.bounds.west, cell.bounds.north],
              [cell.bounds.west, cell.bounds.south],
            ],
          ],
        },
      };
    }),
  };
}

function layerColorExpression(): PropertyValueSpecification<string> {
  return [
    "match",
    ["get", "layer"],
    "waste_verified",
    "#b91c1c",
    "waste_pending",
    "#d97706",
    "waste_rejected",
    "#64748b",
    "observation_pollution",
    "#7c3aed",
    "observation_hazard",
    "#ea580c",
    "observation_species_sighting",
    "#0284c7",
    "observation_other",
    "#475569",
    "all",
    "#2563eb",
    "#475569",
  ] as unknown as PropertyValueSpecification<string>;
}

function fitCells(map: MapLibreMap, cells: IssueGridCell[]) {
  if (cells.length === 0) return;
  const west = Math.min(...cells.map((cell) => cell.bounds.west));
  const south = Math.min(...cells.map((cell) => cell.bounds.south));
  const east = Math.max(...cells.map((cell) => cell.bounds.east));
  const north = Math.max(...cells.map((cell) => cell.bounds.north));
  map.fitBounds(
    [
      [west, south],
      [east, north],
    ],
    { padding: 36, maxZoom: 11, duration: 250 },
  );
}
