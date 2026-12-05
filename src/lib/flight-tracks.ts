import type { Flight } from "./flights";

export interface TrackPoint {
  lat: number;
  lon: number;
  altitudeM: number | null;
  /** Timestamp when the position was observed, in milliseconds. */
  at: number;
}

export type FlightTracks = Record<string, TrackPoint[]>;

export interface TrackOptions {
  maxPoints?: number;
  minIntervalMs?: number;
}

const DEFAULT_MAX_POINTS = 24;
const DEFAULT_MIN_INTERVAL_MS = 5_000;

/**
 * Append the latest observed position for every current flight.
 * Trajectories come from session observations; stale flights are dropped.
 */
export function updateFlightTracks(
  current: FlightTracks,
  flights: Pick<Flight, "icao24" | "lat" | "lon" | "altitudeM">[],
  now: number,
  options: TrackOptions = {},
): FlightTracks {
  const maxPoints = options.maxPoints ?? DEFAULT_MAX_POINTS;
  const minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
  const next: FlightTracks = {};

  for (const flight of flights) {
    const previous = current[flight.icao24] ?? [];
    const last = previous[previous.length - 1];
    const shouldAppend = !last || now - last.at >= minIntervalMs;
    const points = shouldAppend
      ? [
          ...previous,
          { lat: flight.lat, lon: flight.lon, altitudeM: flight.altitudeM, at: now },
        ].slice(-maxPoints)
      : previous;
    next[flight.icao24] = points;
  }

  return next;
}
