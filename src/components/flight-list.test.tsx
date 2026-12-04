import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Flight } from "@/lib/flights";
import { FlightList } from "./flight-list";

const flight: Flight = {
  icao24: "abc123",
  callsign: "FLY101",
  country: "Germany",
  lat: 52.52,
  lon: 13.405,
  altitudeM: 10_000,
  velocityMs: 220,
  headingDeg: 90,
  onGround: false,
};

describe("FlightList", () => {
  it("renders a flight with altitude and distance", () => {
    render(<FlightList flights={[flight]} origin={{ lat: 52.5, lon: 13.4 }} />);

    expect(screen.getByText("FLY101")).toBeInTheDocument();
    expect(screen.getByText("10000 м")).toBeInTheDocument();
    expect(screen.getByText(/км/)).toBeInTheDocument();
  });

  it("shows an empty state", () => {
    render(<FlightList flights={[]} />);
    expect(screen.getByText(/нет рейсов/i)).toBeInTheDocument();
  });
});
