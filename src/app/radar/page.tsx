"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import Link from "next/link";
import { FlightList } from "@/components/flight-list";
import { fetchFlights } from "@/lib/client-api";
import { useGeolocation } from "@/lib/use-geolocation";

const RadarMap = dynamic(() => import("@/features/radar/radar-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-xl border border-slate-800 text-sm text-slate-500">
      Загрузка карты…
    </div>
  ),
});

const DEFAULT_CENTER = { lat: 52.52, lon: 13.405 };
const RADIUS_KM = 150;

export default function RadarPage() {
  const geo = useGeolocation();
  const center = geo.position ?? DEFAULT_CENTER;
  const query = useQuery({
    queryKey: ["flights", center.lat.toFixed(2), center.lon.toFixed(2)],
    queryFn: () => fetchFlights(center, RADIUS_KM),
  });

  const flights = query.data?.flights ?? [];
  const source = query.data?.source;
  const sourceLabel = source === "opensky" ? "OpenSky · live" : source ? "Демо-данные" : "…";

  return (
    <main className="flex flex-1 flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-slate-500 hover:text-sky-300">
            ← FlyRADAR
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-white">2D-радар</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-400">
            {geo.position
              ? `Точка: ${center.lat.toFixed(3)}, ${center.lon.toFixed(3)}`
              : "Демо-точка: Берлин. Разрешите геолокацию, чтобы видеть свой район."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="data-source"
            className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300"
          >
            {sourceLabel}
          </span>
          <button
            type="button"
            onClick={geo.request}
            disabled={geo.loading}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-medium text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
          >
            {geo.loading ? "Определяем…" : "Моё местоположение"}
          </button>
        </div>
      </header>

      {geo.error ? (
        <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {geo.error}
        </p>
      ) : null}

      {query.error ? (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          Не удалось загрузить рейсы: {query.error.message}
        </p>
      ) : null}

      <RadarMap center={center} flights={flights} />

      <section className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-medium tracking-wide text-slate-400 uppercase">
          Борты рядом · {flights.length}
        </h2>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300"
        >
          Обновить
        </button>
      </section>

      <FlightList flights={flights} origin={center} />

      <p className="text-xs text-slate-600">
        Радиус {RADIUS_KM} км. Данные обновляются каждые 15 секунд.
      </p>
    </main>
  );
}
