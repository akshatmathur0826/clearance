/**
 * Map defaults.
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
