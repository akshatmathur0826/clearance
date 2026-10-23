/** Map defaults and distances. Deltas set the zoom: 0.012° is roughly a suburb. */

import type { Coordinate } from '@/types';

/** Opens on the area the seeded venues cover, Erskineville to Glebe. */
export const DEFAULT_REGION = {
  latitude: -33.8914,
  longitude: 151.1851,
  latitudeDelta: 0.026,
  longitudeDelta: 0.026,
};

/** How close the map zooms when it follows a selected venue. */
export const FOCUS_DELTA = 0.004;

/** A region centred on `coordinate`, zoomed to `FOCUS_DELTA`. */
export function regionAround(coordinate: Coordinate) {
  return { ...coordinate, latitudeDelta: FOCUS_DELTA, longitudeDelta: FOCUS_DELTA };
}

/** Beyond this distance from the venue's pin, saving a reading asks if it is the right place. */
export const NEAR_VENUE_M = 200;

const EARTH_RADIUS_M = 6371000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Metres between two points (haversine). */
export function distanceBetween(from: Coordinate, to: Coordinate): number {
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const half =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(deltaLon / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(half));
}

/** Rounded to 10 m under a kilometre; a phone fix is only good to about 5 m. */
export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}
