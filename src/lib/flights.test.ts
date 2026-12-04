import { describe, expect, it } from "vitest";
import { demoFlights, parseOpenSkyStates } from "./flights";
import { haversineDistanceM } from "./geo";

describe("parseOpenSkyStates", () => {
  it("normalizes a valid state vector", () => {
    const flights = parseOpenSkyStates({
      time: 1_700_000_000,
      states: [
        [
          "abc123",
          " FLY101 ",
          "Germany",
          1_700_000_000,
          1_700_000_000,
          13.5,
          52.5,
          10_000,
          false,
          220,
          90,
          0,
          null,
          10_200,
          "1234",
          false,
          0,
        ],
      ],
    });

    expect(flights).toHaveLength(1);
    expect(flights[0]).toMatchObject({
      icao24: "abc123",
      callsign: "FLY101",
      lat: 52.5,
      lon: 13.5,
      altitudeM: 10_000,
      headingDeg: 90,
      onGround: false,
    });
  });

  it("skips entries without coordinates", () => {
    const flights = parseOpenSkyStates({
      states: [["abc123", "FLY101", "Germany", 0, 0, null, null, 1000, false, 100, 90]],
    });
    expect(flights).toEqual([]);
  });

  it("returns an empty list for malformed payloads", () => {
    expect(parseOpenSkyStates(null)).toEqual([]);
    expect(parseOpenSkyStates({ states: "nope" })).toEqual([]);
  });
});

describe("demoFlights", () => {
  it("generates the requested number of airborne flights around the point", () => {
    const flights = demoFlights(52.52, 13.405, 8);
    expect(flights).toHaveLength(8);
    for (const flight of flights) {
      expect(flight.onGround).toBe(false);
      expect(flight.altitudeM).toBeGreaterThan(0);
      expect(haversineDistanceM(52.52, 13.405, flight.lat, flight.lon)).toBeLessThan(100_000);
    }
  });

  it("is deterministic", () => {
    expect(demoFlights(52.52, 13.405)).toEqual(demoFlights(52.52, 13.405));
  });
});
