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
const AREA_SOURCE_ID = "reviewer-coastal-areas";
const AREA_CIRCLE_LAYER_ID = "reviewer-coastal-area-circles";
const AREA_LABEL_LAYER_ID = "reviewer-coastal-area-labels";

export type CoastalMapMarker = {
  area: string;
  label: string;
  details: string;
  status: "available" | "unavailable";
  coordinates: [longitude: number, latitude: number];
};

export function IssueGridRenderer({
  cells,
  coastalAreas,
  selectedCellId,
  onSelect,
  onError,
  label,
}: {
  cells: IssueGridCell[];
  coastalAreas: CoastalMapMarker[];
  selectedCellId: string | null;
  onSelect: (cellId: string) => void;
  onError: () => void;
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const current = useRef({
    cells,
    coastalAreas,
    selectedCellId,
    onSelect,
    onError,
    label,
  });
  useEffect(() => {
    current.current = {
      cells,
      coastalAreas,
      selectedCellId,
      onSelect,
      onError,
      label,
    };
  }, [cells, coastalAreas, selectedCellId, onSelect, onError, label]);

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
        map.addSource(AREA_SOURCE_ID, {
          type: "geojson",
          data: toCoastalGeoJson(current.current.coastalAreas),
        });
        map.addLayer({
          id: AREA_CIRCLE_LAYER_ID,
          type: "circle",
          source: AREA_SOURCE_ID,
          paint: {
            "circle-radius": 8,
            "circle-color": [
              "case",
              ["==", ["get", "status"], "available"],
              "#087e8b",
              "#64748b",
            ],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
          },
        });
        map.addLayer({
          id: AREA_LABEL_LAYER_ID,
          type: "symbol",
          source: AREA_SOURCE_ID,
          layout: {
            "text-field": ["get", "label"],
            "text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
            "text-size": 12,
            "text-offset": [0, 1.5],
            "text-allow-overlap": true,
            "text-ignore-placement": true,
          },
          paint: {
            "text-color": "#083b4c",
            "text-halo-color": "#ffffff",
            "text-halo-width": 1.5,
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
        fitMap(map, current.current.cells, current.current.coastalAreas);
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
    fitMap(map, cells, current.current.coastalAreas);
  }, [cells]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const source = map.getSource(AREA_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(toCoastalGeoJson(coastalAreas));
    fitMap(map, current.current.cells, coastalAreas);
  }, [coastalAreas]);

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

function toCoastalGeoJson(markers: CoastalMapMarker[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: markers.map((marker) => ({
      type: "Feature" as const,
      id: marker.area,
      properties: {
        area: marker.area,
        label: marker.label,
        details: marker.details,
        status: marker.status,
      },
      geometry: {
        type: "Point" as const,
        coordinates: marker.coordinates,
      },
    })),
  };
}

function fitMap(
  map: MapLibreMap,
  cells: IssueGridCell[],
  markers: CoastalMapMarker[],
) {
  const coordinates: Array<[number, number]> = [
    ...cells.flatMap((cell) => [
      [cell.bounds.west, cell.bounds.south] as [number, number],
      [cell.bounds.east, cell.bounds.north] as [number, number],
    ]),
    ...markers.map((marker) => marker.coordinates),
  ];
  if (coordinates.length === 0) return;
  const west = Math.min(...coordinates.map(([longitude]) => longitude));
  const south = Math.min(...coordinates.map(([, latitude]) => latitude));
  const east = Math.max(...coordinates.map(([longitude]) => longitude));
  const north = Math.max(...coordinates.map(([, latitude]) => latitude));
  map.fitBounds(
    [
      [west, south],
      [east, north],
    ],
    {
      padding: 36,
      maxZoom: 9,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 250,
    },
  );
}
