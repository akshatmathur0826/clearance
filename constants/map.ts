/**
 * Map defaults and the geography the screens need.
 *
 * Deltas are in degrees of latitude/longitude and set the zoom: smaller is
 * closer in. 0.012 is roughly a suburb, 0.004 roughly a few blocks.
 */

import type { Coordinate } from '@/types';

/** Where the map opens before we know where the user is: Newtown, Sydney. */
export const DEFAULT_REGION = {
  latitude: -33.8951,
  longitude: 151.1793,
  latitudeDelta: 0.012,
  longitudeDelta: 0.012,
};

/** How close the map zooms when it follows a selected venue. */
export const FOCUS_DELTA = 0.004;

/** A region centred on `coordinate`, zoomed to `FOCUS_DELTA`. */
export function regionAround(coordinate: Coordinate) {
  return { ...coordinate, latitudeDelta: FOCUS_DELTA, longitudeDelta: FOCUS_DELTA };
}

const EARTH_RADIUS_M = 6371000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Metres between two points, by the haversine formula.
 *
 * Treats the earth as a sphere, which is wrong by about half a percent at
 * worst. Over the few hundred metres between a user and a venue that is
 * centimetres, far inside the error of the fix itself.
 */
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

/**
 * How far that reads to someone deciding whether to walk or roll there.
 *
 * Rounded to ten metres under a kilometre: a phone fix is good to about
 * five, so a figure to the metre would claim precision we do not have.
 */
export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}
