import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { distanceBetween, formatDistance } from '@/constants/map';
import type { Coordinate } from '@/types';

export type UserLocation = {
  /** True once the permission prompt has been answered and a fix attempted. */
  ready: boolean;
  granted: boolean;
  coordinate?: Coordinate;
  /** How far off the fix may be, in metres, when the platform says. */
  accuracy?: number;
};

/**
 * The last fix, kept for the rest of the launch.
 *
 * Every screen that shows a distance asks for the location, and a fix costs
 * about a second. Without this the figure would arrive after the screen
 * does, and the user would watch it appear.
 */
let known: UserLocation | null = null;

/**
 * Asks for foreground location once and reports the current position.
 *
 * A refusal is a normal outcome, not an error: the map still opens on the
 * default region, so callers only need `granted` to decide whether to draw the
 * blue dot.
 */
export function useUserLocation(): UserLocation {
  const [state, setState] = useState<UserLocation>(known ?? { ready: false, granted: false });

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { granted } = await Location.requestForegroundPermissionsAsync();
        if (!active) return;
        if (!granted) {
          known = { ready: true, granted: false };
          setState(known);
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active) return;
        known = {
          ready: true,
          granted: true,
          coordinate: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
          accuracy: position.coords.accuracy ?? undefined,
        };
        setState(known);
      } catch {
        // No fix available (simulator, location services off). Fall back to the
        // default region rather than blocking the screen.
        known = { ready: true, granted: false };
        if (active) setState(known);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return state;
}

/**
 * How far the user is from a point, ready to print.
 *
 * Returns a function rather than a figure so a list can call it per row off
 * one fix. Null while the fix is pending and whenever location was refused:
 * a screen shows the venue without a distance rather than inventing one.
 */
export function useDistance(): (coordinate: Coordinate) => string | null {
  const { coordinate: here } = useUserLocation();
  return (coordinate) => (here ? formatDistance(distanceBetween(here, coordinate)) : null);
}
