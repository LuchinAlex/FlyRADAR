"use client";

import {
  AttributionControl,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  type StyleSpecification,
} from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { Flight } from "@/lib/flights";

const mapStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

interface RadarMapProps {
  center: { lat: number; lon: number };
  flights: Flight[];
}

export default function RadarMap({ center, flights }: RadarMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const map = new MapLibreMap({
      container: containerRef.current,
      style: mapStyle,
      center: [center.lon, center.lat],
      zoom: 8,
      attributionControl: false,
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new AttributionControl({ compact: true }));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center.lat, center.lon]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const markers = flights.map((flight) => {
      const element = document.createElement("div");
      element.textContent = flight.callsign || "✈";
      element.title = `${flight.callsign || flight.icao24} · ${
        flight.altitudeM !== null ? `${Math.round(flight.altitudeM)} м` : "высота неизвестна"
      }`;
      element.style.cssText = [
        "padding:2px 6px",
        "border-radius:9999px",
        "background:#0ea5e9",
        "color:#020617",
        "font:600 11px/1.4 ui-monospace,monospace",
        "white-space:nowrap",
        "box-shadow:0 0 0 2px rgba(2,6,23,.7)",
      ].join(";");

      return new Marker({ element })
        .setLngLat([flight.lon, flight.lat])
        .addTo(map);
    });

    return () => {
      for (const marker of markers) {
        marker.remove();
      }
    };
  }, [flights, center.lat, center.lon]);

  return (
    <div
      ref={containerRef}
      aria-label="Карта рейсов"
      className="h-[420px] w-full overflow-hidden rounded-xl border border-slate-800"
    />
  );
}
