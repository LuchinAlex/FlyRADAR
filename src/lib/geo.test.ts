import { describe, expect, it } from "vitest";
import {
  elevationAngleDeg,
  haversineDistanceM,
  initialBearingDeg,
  normalizeAngle,
  projectToEdge,
  projectToScreen,
  signedBearingDeltaDeg,
} from "./geo";

describe("normalizeAngle", () => {
  it("keeps angles in [0, 360)", () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(-10)).toBe(350);
    expect(normalizeAngle(725)).toBe(5);
  });
});

describe("haversineDistanceM", () => {
  it("returns zero for the same point", () => {
    expect(haversineDistanceM(52.52, 13.405, 52.52, 13.405)).toBe(0);
  });

  it("measures Berlin to Hamburg at roughly 255 km", () => {
    const distance = haversineDistanceM(52.52, 13.405, 53.5511, 9.9937);
    expect(distance).toBeGreaterThan(250_000);
    expect(distance).toBeLessThan(260_000);
  });
});

describe("initialBearingDeg", () => {
  it("points north and east correctly", () => {
    expect(initialBearingDeg(0, 0, 1, 0)).toBeCloseTo(0, 5);
    expect(initialBearingDeg(0, 0, 0, 1)).toBeCloseTo(90, 5);
    expect(initialBearingDeg(1, 0, 0, 0)).toBeCloseTo(180, 5);
  });
});

describe("elevationAngleDeg", () => {
  it("is 45 degrees at equal distance and altitude", () => {
    expect(elevationAngleDeg(1000, 1000)).toBeCloseTo(45, 5);
  });

  it("handles overhead and below-horizon targets", () => {
    expect(elevationAngleDeg(0, 500)).toBe(90);
    expect(elevationAngleDeg(1000, 0)).toBe(0);
  });
});

describe("projectToScreen", () => {
  const base = {
    headingDeg: 0,
    fovHorizontalDeg: 60,
    fovVerticalDeg: 40,
    width: 300,
    height: 200,
  };

  it("places a target in the center when looking straight at it", () => {
    const point = projectToScreen({ ...base, bearingDeg: 0, elevationDeg: 0 });
    expect(point).toEqual({ x: 150, y: 100, visible: true });
  });

  it("marks targets outside the field of view as invisible", () => {
    const point = projectToScreen({ ...base, bearingDeg: 60, elevationDeg: 0 });
    expect(point.visible).toBe(false);
    expect(point.x).toBeGreaterThan(base.width);
  });

  it("handles the wrap around north", () => {
    const point = projectToScreen({ ...base, bearingDeg: 355, elevationDeg: 0 });
    expect(point.visible).toBe(true);
    expect(point.x).toBeLessThan(base.width / 2);
  });
});

describe("signedBearingDeltaDeg", () => {
  it("returns the shortest signed turn", () => {
    expect(signedBearingDeltaDeg(10, 350)).toBeCloseTo(20, 5);
    expect(signedBearingDeltaDeg(350, 10)).toBeCloseTo(-20, 5);
    expect(signedBearingDeltaDeg(180, 0)).toBe(180);
  });
});

describe("projectToEdge", () => {
  const base = {
    headingDeg: 0,
    fovHorizontalDeg: 60,
    fovVerticalDeg: 40,
    width: 300,
    height: 200,
    padding: 28,
  };

  it("places a target to the right on the right edge", () => {
    const point = projectToEdge({ ...base, bearingDeg: 90, elevationDeg: 0 });
    expect(point.x).toBeCloseTo(272, 5);
    expect(point.y).toBeCloseTo(100, 5);
    expect(point.rotationDeg).toBeCloseTo(90, 5);
    expect(point.sideX).toBe(1);
    expect(point.sideY).toBe(0);
  });

  it("places a target to the left on the left edge", () => {
    const point = projectToEdge({ ...base, bearingDeg: 270, elevationDeg: 0 });
    expect(point.x).toBeCloseTo(28, 5);
    expect(point.y).toBeCloseTo(100, 5);
    expect(point.rotationDeg).toBeCloseTo(270, 5);
    expect(point.sideX).toBe(-1);
  });

  it("places a target above on the top edge", () => {
    const point = projectToEdge({ ...base, bearingDeg: 0, elevationDeg: 30 });
    expect(point.x).toBeCloseTo(150, 5);
    expect(point.y).toBeCloseTo(28, 5);
    expect(point.rotationDeg).toBeCloseTo(0, 5);
    expect(point.sideY).toBe(-1);
  });

  it("places a target below on the bottom edge", () => {
    const point = projectToEdge({ ...base, bearingDeg: 0, elevationDeg: -30 });
    expect(point.x).toBeCloseTo(150, 5);
    expect(point.y).toBeCloseTo(172, 5);
    expect(point.rotationDeg).toBeCloseTo(180, 5);
    expect(point.sideY).toBe(1);
  });
});
