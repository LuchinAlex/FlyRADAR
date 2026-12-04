export const EARTH_RADIUS_M = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Normalize an angle to the [0, 360) range. */
export function normalizeAngle(degrees: number): number {
  const normalized = degrees % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

/** Great-circle distance between two coordinates, in meters. */
export function haversineDistanceM(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Initial bearing from point 1 to point 2, in degrees clockwise from north. */
export function initialBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const deltaLambda = toRadians(lon2 - lon1);
  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
  return normalizeAngle(toDegrees(Math.atan2(y, x)));
}

/** Elevation angle of a target above the horizon, in degrees. */
export function elevationAngleDeg(
  distanceM: number,
  altitudeM: number,
  observerAltitudeM = 0,
): number {
  const height = altitudeM - observerAltitudeM;
  if (distanceM <= 0) {
    return height > 0 ? 90 : 0;
  }
  return toDegrees(Math.atan2(height, distanceM));
}

export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectionParams {
  bearingDeg: number;
  elevationDeg: number;
  headingDeg: number;
  fovHorizontalDeg: number;
  fovVerticalDeg: number;
  width: number;
  height: number;
}

/**
 * Project a world direction (bearing + elevation) onto the camera frame.
 * The camera is assumed to look at the horizon, centered on the device heading.
 */
export function projectToScreen(params: ProjectionParams): ScreenPoint {
  const relative = normalizeAngle(params.bearingDeg - params.headingDeg);
  const relativeSigned = relative > 180 ? relative - 360 : relative;
  const halfHorizontal = params.fovHorizontalDeg / 2;
  const halfVertical = params.fovVerticalDeg / 2;
  const x = params.width / 2 + (relativeSigned / halfHorizontal) * (params.width / 2);
  const y = params.height / 2 - (params.elevationDeg / halfVertical) * (params.height / 2);
  const visible =
    Math.abs(relativeSigned) <= halfHorizontal && Math.abs(params.elevationDeg) <= halfVertical;
  return { x, y, visible };
}
