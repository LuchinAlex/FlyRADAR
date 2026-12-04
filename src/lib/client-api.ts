import type { Flight } from "./flights";

export interface FlightsResponse {
  source: "opensky" | "demo" | "demo-fallback";
  fetchedAt: number;
  flights: Flight[];
}

export async function fetchFlights(
  center: { lat: number; lon: number },
  radiusKm = 150,
): Promise<FlightsResponse> {
  const params = new URLSearchParams({
    lat: String(center.lat),
    lon: String(center.lon),
    radiusKm: String(radiusKm),
  });

  const response = await fetch(`/api/flights?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Flights API responded with ${response.status}`);
  }
  return (await response.json()) as FlightsResponse;
}
