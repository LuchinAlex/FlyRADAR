import type { Flight } from "@/lib/flights";
import { haversineDistanceM } from "@/lib/geo";

interface FlightListProps {
  flights: Flight[];
  origin?: { lat: number; lon: number };
}

export function FlightList({ flights, origin }: FlightListProps) {
  if (flights.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-700 px-4 py-6 text-center text-sm text-slate-400">
        В радиусе пока нет рейсов.
      </p>
    );
  }

  return (
    <ul
      aria-label="Список рейсов"
      className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/40"
    >
      {flights.map((flight) => {
        const distanceKm = origin
          ? Math.round(
              haversineDistanceM(origin.lat, origin.lon, flight.lat, flight.lon) / 1000,
            )
          : null;

        return (
          <li
            key={flight.icao24}
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <span className="font-mono font-medium text-sky-300">
              {flight.callsign || flight.icao24}
            </span>
            <span className="hidden text-slate-400 sm:block">{flight.country || "—"}</span>
            <span className="text-slate-300">
              {flight.altitudeM !== null ? `${Math.round(flight.altitudeM)} м` : "—"}
            </span>
            {distanceKm !== null ? <span className="text-slate-400">{distanceKm} км</span> : null}
          </li>
        );
      })}
    </ul>
  );
}
