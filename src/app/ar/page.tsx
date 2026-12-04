"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fetchFlights } from "@/lib/client-api";
import {
  elevationAngleDeg,
  haversineDistanceM,
  initialBearingDeg,
  projectToScreen,
} from "@/lib/geo";
import { useDeviceOrientation } from "@/lib/use-device-orientation";
import { useGeolocation } from "@/lib/use-geolocation";

const DEFAULT_CENTER = { lat: 52.52, lon: 13.405 };
const RADIUS_KM = 120;
const FOV_HORIZONTAL_DEG = 65;
const FOV_VERTICAL_DEG = 50;
const MAX_DISTANCE_M = 120_000;

export default function ArPage() {
  const geo = useGeolocation();
  const orientation = useDeviceOrientation();
  const center = geo.position ?? DEFAULT_CENTER;
  const query = useQuery({
    queryKey: ["ar-flights", center.lat.toFixed(2), center.lon.toFixed(2)],
    queryFn: () => fetchFlights(center, RADIUS_KM),
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      for (const track of streamRef.current?.getTracks() ?? []) {
        track.stop();
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraOn(true);
    } catch {
      setCameraError("Камера недоступна. Разрешите доступ или откройте 2D-радар.");
      setCameraOn(false);
    }
  };

  const heading = orientation.heading ?? 0;
  const targets = (query.data?.flights ?? [])
    .map((flight) => {
      const distanceM = haversineDistanceM(center.lat, center.lon, flight.lat, flight.lon);
      const bearingDeg = initialBearingDeg(center.lat, center.lon, flight.lat, flight.lon);
      const elevationDeg = elevationAngleDeg(distanceM, flight.altitudeM ?? 0);
      const point = projectToScreen({
        bearingDeg,
        elevationDeg,
        headingDeg: heading,
        fovHorizontalDeg: FOV_HORIZONTAL_DEG,
        fovVerticalDeg: FOV_VERTICAL_DEG,
        width: size.width,
        height: size.height,
      });
      return { flight, distanceM, point };
    })
    .filter((target) => target.distanceM <= MAX_DISTANCE_M && target.point.visible);

  return (
    <main className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-slate-500 hover:text-sky-300">
            ← FlyRADAR
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-white">AR-режим</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-400">
            Наведите телефон на небо. Подписи бортов появятся там, где они находятся относительно
            вашего направления.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void orientation.request()}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300"
          >
            Разрешить ориентацию
          </button>
          <button
            type="button"
            onClick={geo.request}
            disabled={geo.loading}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300 disabled:opacity-60"
          >
            {geo.loading ? "Определяем…" : "Моё местоположение"}
          </button>
        </div>
      </header>

      <div
        ref={containerRef}
        className="relative min-h-[70vh] flex-1 overflow-hidden rounded-2xl border border-slate-800 bg-black"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="Видео с камеры"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {!cameraOn ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-6 text-center">
            <p className="max-w-sm text-sm text-slate-400">
              Для AR-слоя нужен доступ к камере. Без него доступен 2D-радар.
            </p>
            <button
              type="button"
              onClick={() => void startCamera()}
              className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400"
            >
              Включить камеру
            </button>
            {cameraError ? (
              <p role="alert" className="text-xs text-red-300">
                {cameraError}
              </p>
            ) : null}
          </div>
        ) : null}

        {targets.map(({ flight, distanceM, point }) => (
          <div
            key={flight.icao24}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: point.x, top: point.y }}
          >
            <span className="rounded bg-sky-500/90 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-950">
              {flight.callsign || flight.icao24}
            </span>
            <span className="ml-1 text-[10px] text-sky-200">{Math.round(distanceM / 1000)} км</span>
          </div>
        ))}

        <div className="pointer-events-none absolute top-1/2 left-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-400/50" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-slate-950/90 to-transparent px-4 pt-10 pb-4 text-xs text-slate-300">
          <span>
            {orientation.heading !== null
              ? `Курс: ${Math.round(orientation.heading)}°`
              : "Курс неизвестен — разрешите ориентацию"}
          </span>
          <span>Целей в кадре: {targets.length}</span>
        </div>
      </div>

      {orientation.error ? (
        <p role="status" className="text-xs text-amber-300">
          {orientation.error}
        </p>
      ) : null}
      {geo.error ? (
        <p role="status" className="text-xs text-amber-300">
          {geo.error}
        </p>
      ) : null}
      {query.error ? (
        <p role="alert" className="text-xs text-red-300">
          Не удалось загрузить рейсы: {query.error.message}
        </p>
      ) : null}
    </main>
  );
}
