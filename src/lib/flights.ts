import { z } from "zod";

export const flightSchema = z.object({
  icao24: z.string(),
  callsign: z.string(),
  country: z.string(),
  lat: z.number(),
  lon: z.number(),
  altitudeM: z.number().nullable(),
  velocityMs: z.number().nullable(),
  headingDeg: z.number().nullable(),
  onGround: z.boolean(),
});

export type Flight = z.infer<typeof flightSchema>;

const openSkyResponseSchema = z.object({
  time: z.number().optional(),
  states: z.array(z.array(z.unknown())).nullable().optional(),
});

/**
 * Convert an OpenSky state-vector response into normalized flights.
 * Invalid entries are skipped instead of failing the whole response.
 */
export function parseOpenSkyStates(payload: unknown): Flight[] {
  const parsed = openSkyResponseSchema.safeParse(payload);
  if (!parsed.success) {
    return [];
  }

  const flights: Flight[] = [];
  for (const state of parsed.data.states ?? []) {
    const [icao24, callsign, country, , , lon, lat, baroAltitude, onGround, velocity, trueTrack] =
      state;
    if (typeof lat !== "number" || typeof lon !== "number") {
      continue;
    }
    flights.push({
      icao24: typeof icao24 === "string" ? icao24 : "unknown",
      callsign: typeof callsign === "string" ? callsign.trim() : "",
      country: typeof country === "string" ? country : "",
      lat,
      lon,
      altitudeM: typeof baroAltitude === "number" ? baroAltitude : null,
      velocityMs: typeof velocity === "number" ? velocity : null,
      headingDeg: typeof trueTrack === "number" ? trueTrack : null,
      onGround: onGround === true,
    });
  }
  return flights;
}

const DEMO_CALLSIGNS = [
  "FLY101",
  "FLY202",
  "RADAR7",
  "SKY42",
  "NOVA18",
  "ARIA330",
  "VECTOR5",
  "ZENITH9",
];

/**
 * Deterministic demo flights around a location.
 * Used when no OpenSky credentials are configured and in tests.
 */
export function demoFlights(lat: number, lon: number, count = DEMO_CALLSIGNS.length): Flight[] {
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const lonScale = 111 * Math.max(Math.abs(cosLat), 0.01);
  const flights: Flight[] = [];

  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const distanceKm = 6 + index * 7;
    const dLat = (distanceKm / 111) * Math.cos(angle);
    const dLon = (distanceKm / lonScale) * Math.sin(angle);
    const altitudeM = 1800 + index * 950;

    flights.push({
      icao24: `demo${index.toString().padStart(2, "0")}`,
      callsign: DEMO_CALLSIGNS[index % DEMO_CALLSIGNS.length] ?? `DEMO${index}`,
      country: "Demo",
      lat: lat + dLat,
      lon: lon + dLon,
      altitudeM,
      velocityMs: 180 + index * 9,
      headingDeg: (90 + (angle * 180) / Math.PI) % 360,
      onGround: false,
    });
  }

  return flights;
}
