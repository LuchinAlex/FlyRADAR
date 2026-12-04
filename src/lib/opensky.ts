import { demoFlights, parseOpenSkyStates, type Flight } from "./flights";

const TOKEN_URL =
  "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";
const STATES_URL = "https://opensky-network.org/api/states/all";

const CACHE_TTL_MS = 12_000;
const TOKEN_SAFETY_MS = 60_000;

export type FlightSource = "opensky" | "demo" | "demo-fallback";

export interface FlightsResult {
  flights: Flight[];
  source: FlightSource;
  fetchedAt: number;
}

interface TokenCache {
  value: string;
  expiresAt: number;
}

let tokenCache: TokenCache | null = null;
const flightsCache = new Map<string, FlightsResult>();

function cacheKey(lat: number, lon: number, radiusKm: number): string {
  return `${lat.toFixed(2)}:${lon.toFixed(2)}:${radiusKm}`;
}

async function getAccessToken(clientId: string, clientSecret: string): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now()) {
    return tokenCache.value;
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`OpenSky token request failed: ${response.status}`);
  }

  const payload = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!payload.access_token) {
    throw new Error("OpenSky token response has no access_token");
  }

  const expiresInMs = (payload.expires_in ?? 1800) * 1000;
  tokenCache = {
    value: payload.access_token,
    expiresAt: Date.now() + Math.max(expiresInMs - TOKEN_SAFETY_MS, 30_000),
  };
  return tokenCache.value;
}

function boundingBox(lat: number, lon: number, radiusKm: number) {
  const deltaLat = radiusKm / 111;
  const cosLat = Math.max(Math.abs(Math.cos((lat * Math.PI) / 180)), 0.01);
  const deltaLon = radiusKm / (111 * cosLat);
  return {
    lamin: Math.max(-90, lat - deltaLat),
    lamax: Math.min(90, lat + deltaLat),
    lomin: Math.max(-180, lon - deltaLon),
    lomax: Math.min(180, lon + deltaLon),
  };
}

export async function getFlights(params: {
  lat: number;
  lon: number;
  radiusKm: number;
}): Promise<FlightsResult> {
  const { lat, lon, radiusKm } = params;
  const key = cacheKey(lat, lon, radiusKm);
  const cached = flightsCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const clientId = process.env.OPENSKY_CLIENT_ID;
  const clientSecret = process.env.OPENSKY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    const result: FlightsResult = {
      flights: demoFlights(lat, lon),
      source: "demo",
      fetchedAt: Date.now(),
    };
    flightsCache.set(key, result);
    return result;
  }

  try {
    const token = await getAccessToken(clientId, clientSecret);
    const box = boundingBox(lat, lon, radiusKm);
    const query = new URLSearchParams({
      lamin: String(box.lamin),
      lamax: String(box.lamax),
      lomin: String(box.lomin),
      lomax: String(box.lomax),
    });

    const response = await fetch(`${STATES_URL}?${query.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`OpenSky states request failed: ${response.status}`);
    }

    const result: FlightsResult = {
      flights: parseOpenSkyStates(await response.json()),
      source: "opensky",
      fetchedAt: Date.now(),
    };
    flightsCache.set(key, result);
    return result;
  } catch (error) {
    console.error("[flights] OpenSky request failed, serving demo data", error);
    const result: FlightsResult = {
      flights: demoFlights(lat, lon),
      source: "demo-fallback",
      fetchedAt: Date.now(),
    };
    flightsCache.set(key, result);
    return result;
  }
}
