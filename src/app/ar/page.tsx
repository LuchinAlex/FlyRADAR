"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchFlights } from "@/lib/client-api";
import { updateFlightTracks, type FlightTracks } from "@/lib/flight-tracks";
import {
  elevationAngleDeg,
  haversineDistanceM,
  initialBearingDeg,
  projectToEdge,
  projectToScreen,
  signedBearingDeltaDeg,
} from "@/lib/geo";
import { useDeviceOrientation } from "@/lib/use-device-orientation";
import { useGeolocation } from "@/lib/use-geolocation";

const DEFAULT_CENTER = { lat: 52.52, lon: 13.405 };
const DEFAULT_RADIUS_KM = 50;
const MIN_RADIUS_KM = 10;
const MAX_RADIUS_KM = 250;
const RADIUS_STEP_KM = 10;
const FOV_HORIZONTAL_DEG = 65;
const FOV_VERTICAL_DEG = 50;
const REFRESH_INTERVAL_MS = 15_000;

function formatAltitude(altitudeM: number | null): string {
  return altitudeM === null ? "высота н/д" : `${Math.round(altitudeM)} м`;
}

function formatSpeed(velocityMs: number | null): string {
  return velocityMs === null ? "скорость н/д" : `${Math.round(velocityMs * 3.6)} км/ч`;
}

function turnLabel(turnDeg: number): string {
  const absolute = Math.round(Math.abs(turnDeg));
  if (absolute < 5) {
    return "прямо";
  }
  return turnDeg > 0 ? `вправо ${absolute}°` : `влево ${absolute}°`;
}

export default function ArPage() {
  const geo = useGeolocation();
  const orientation = useDeviceOrientation();
  const center = geo.position ?? DEFAULT_CENTER;
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [tracks, setTracks] = useState<FlightTracks>({});

  const query = useQuery({
    queryKey: ["ar-flights", center.lat.toFixed(2), center.lon.toFixed(2), radiusKm],
    queryFn: () => fetchFlights(center, radiusKm),
    refetchInterval: REFRESH_INTERVAL_MS,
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

  useEffect(() => {
    const data = query.data;
    if (!data) {
      return;
    }
    const inZone = data.flights.filter(
      (flight) =>
        !flight.onGround &&
        haversineDistanceM(center.lat, center.lon, flight.lat, flight.lon) <= radiusKm * 1000,
    );
    setTracks((current) => updateFlightTracks(current, inZone, data.fetchedAt));
  }, [query.data, center.lat, center.lon, radiusKm]);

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
  const flights = useMemo(() => query.data?.flights ?? [], [query.data]);

  const targets = useMemo(() => {
    const list = flights
      .filter((flight) => !flight.onGround)
      .map((flight) => {
        const distanceM = haversineDistanceM(center.lat, center.lon, flight.lat, flight.lon);
        const bearingDeg = initialBearingDeg(center.lat, center.lon, flight.lat, flight.lon);
        const elevationDeg = elevationAngleDeg(distanceM, flight.altitudeM ?? 0);
        const projection = {
          bearingDeg,
          elevationDeg,
          headingDeg: heading,
          fovHorizontalDeg: FOV_HORIZONTAL_DEG,
          fovVerticalDeg: FOV_VERTICAL_DEG,
          width: size.width,
          height: size.height,
        };
        return {
          flight,
          distanceM,
          bearingDeg,
          point: projectToScreen(projection),
          edge: projectToEdge({ ...projection, padding: 44 }),
        };
      })
      .filter((target) => target.distanceM <= radiusKm * 1000);

    list.sort((left, right) => left.distanceM - right.distanceM);
    return list;
  }, [flights, center.lat, center.lon, heading, radiusKm, size.width, size.height]);

  const visibleTargets = targets.filter((target) => target.point.visible);
  const offscreenTargets = targets.filter((target) => !target.point.visible);

  const trails = useMemo(() => {
    if (size.width === 0 || size.height === 0) {
      return [];
    }

    return Object.entries(tracks)
      .map(([icao24, points]) => {
        const visible = points
          .map((point) => {
            const distanceM = haversineDistanceM(center.lat, center.lon, point.lat, point.lon);
            const bearingDeg = initialBearingDeg(center.lat, center.lon, point.lat, point.lon);
            const elevationDeg = elevationAngleDeg(distanceM, point.altitudeM ?? 0);
            const screen = projectToScreen({
              bearingDeg,
              elevationDeg,
              headingDeg: heading,
              fovHorizontalDeg: FOV_HORIZONTAL_DEG,
              fovVerticalDeg: FOV_VERTICAL_DEG,
              width: size.width,
              height: size.height,
            });
            return screen.visible ? `${Math.round(screen.x)},${Math.round(screen.y)}` : null;
          })
          .filter((point): point is string => point !== null);
        return { icao24, points: visible };
      })
      .filter((trail) => trail.points.length >= 2);
  }, [tracks, center.lat, center.lon, heading, size.width, size.height]);

  return (
    <main className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-slate-500 hover:text-sky-300">
            ← FlyRADAR
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-white">AR-режим</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-400">
            Наведите телефон на небо. Борта в кадре получают подписи, а стрелки по краям подскажут,
            куда повернуть камеру.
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

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2">
        <label htmlFor="ar-radius" className="text-xs text-slate-400">
          Радиус: <span className="font-semibold text-sky-300">{radiusKm} км</span>
        </label>
        <input
          id="ar-radius"
          type="range"
          min={MIN_RADIUS_KM}
          max={MAX_RADIUS_KM}
          step={RADIUS_STEP_KM}
          value={radiusKm}
          onChange={(event) => setRadiusKm(Number(event.target.value))}
          className="h-1.5 min-w-[160px] flex-1 accent-sky-500"
        />
        <span className="text-[10px] text-slate-500">
          {MIN_RADIUS_KM}–{MAX_RADIUS_KM} км
        </span>
      </div>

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

        {cameraOn ? (
          <>
            {trails.length > 0 ? (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
              >
                {trails.map((trail) => (
                  <polyline
                    key={trail.icao24}
                    points={trail.points.join(" ")}
                    fill="none"
                    stroke="rgba(56, 189, 248, 0.45)"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                  />
                ))}
              </svg>
            ) : null}

            {visibleTargets.map(({ flight, distanceM, point }) => (
              <div
                key={flight.icao24}
                data-testid="ar-target"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: point.x, top: point.y }}
              >
                <div className="rounded-lg border border-sky-400/40 bg-slate-950/85 px-2.5 py-1.5 shadow-lg backdrop-blur">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-sky-200">
                      {flight.callsign || flight.icao24}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {Math.round(distanceM / 1000)} км
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-300">
                    {formatAltitude(flight.altitudeM)} · {formatSpeed(flight.velocityMs)}
                  </div>
                </div>
              </div>
            ))}

            {offscreenTargets.map(({ flight, distanceM, bearingDeg, edge }) => {
              const turn = signedBearingDeltaDeg(bearingDeg, heading);
              return (
                <div
                  key={flight.icao24}
                  data-testid="ar-edge-hint"
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: edge.x, top: edge.y }}
                  title={`Поверните ${turnLabel(turn)} к ${flight.callsign || flight.icao24}`}
                >
                  <div className="flex flex-col items-center gap-1 rounded-full border border-sky-400/50 bg-slate-950/80 px-2 py-1 shadow-lg backdrop-blur">
                    <span
                      aria-hidden="true"
                      className="text-[13px] leading-none text-sky-300"
                      style={{ transform: `rotate(${edge.rotationDeg}deg)` }}
                    >
                      ▲
                    </span>
                    <span className="max-w-[92px] truncate font-mono text-[9px] font-semibold text-sky-100">
                      {flight.callsign || flight.icao24}
                    </span>
                  </div>
                  <div className="mt-0.5 text-center text-[9px] text-sky-200/80">
                    {Math.round(distanceM / 1000)} км · {turnLabel(turn)}
                  </div>
                </div>
              );
            })}

            <div className="pointer-events-none absolute top-1/2 left-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-400/50" />
          </>
        ) : null}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-gradient-to-t from-slate-950/90 to-transparent px-4 pt-10 pb-4 text-xs text-slate-300">
          <span>
            {orientation.heading !== null
              ? `Курс: ${Math.round(orientation.heading)}°`
              : "Курс неизвестен — разрешите ориентацию"}
          </span>
          <span>
            В кадре: {visibleTargets.length} · за кадром: {offscreenTargets.length} · радиус{" "}
            {radiusKm} км
          </span>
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
