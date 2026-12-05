import { describe, expect, it } from "vitest";
import { updateFlightTracks } from "./flight-tracks";

const flight = { icao24: "abc123", lat: 52.5, lon: 13.4, altitudeM: 10_000 };

describe("updateFlightTracks", () => {
  it("records the first observation", () => {
    const tracks = updateFlightTracks({}, [flight], 1_000);
    expect(tracks.abc123).toEqual([{ lat: 52.5, lon: 13.4, altitudeM: 10_000, at: 1_000 }]);
  });

  it("skips points that arrive too soon", () => {
    const first = updateFlightTracks({}, [flight], 1_000);
    const second = updateFlightTracks(first, [{ ...flight, lat: 52.6 }], 2_000, {
      minIntervalMs: 5_000,
    });
    expect(second.abc123).toHaveLength(1);
  });

  it("appends a new point after the interval", () => {
    const first = updateFlightTracks({}, [flight], 1_000);
    const second = updateFlightTracks(first, [{ ...flight, lat: 52.6 }], 7_000, {
      minIntervalMs: 5_000,
    });
    expect(second.abc123).toHaveLength(2);
    expect(second.abc123?.[1]).toMatchObject({ lat: 52.6, at: 7_000 });
  });

  it("caps the history and drops flights that are gone", () => {
    const tracks = updateFlightTracks(
      {
        abc123: [{ lat: 1, lon: 1, altitudeM: null, at: 0 }],
        gone: [{ lat: 2, lon: 2, altitudeM: null, at: 0 }],
      },
      [flight],
      10_000,
      { maxPoints: 2, minIntervalMs: 0 },
    );
    const points = tracks.abc123 ?? [];
    expect(points).toHaveLength(2);
    expect(points[0]?.lat).toBe(1);
    expect(points[1]?.lat).toBe(52.5);
    expect(tracks.gone).toBeUndefined();
  });
});
