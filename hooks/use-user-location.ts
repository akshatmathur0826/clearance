import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { distanceBetween, formatDistance } from '@/constants/map';
import type { Coordinate } from '@/types';

export type UserLocation = {
  /** True once the permission prompt has been answered and a position requested. */
  ready: boolean;
  granted: boolean;
  coordinate?: Coordinate;
  /** How far off the position may be, in metres, when the platform says. */
  accuracy?: number;
};

/** The last known position, reused so screens showing a distance need not wait for GPS. */
let known: UserLocation | null = null;

/** Asks for location once and reports the position. A refusal is a normal outcome. */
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
        // No position available (simulator, location services off).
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

/** Distance to a point, formatted for display, or null while the position is unknown. */
export function useDistance(): (coordinate: Coordinate) => string | null {
  const { coordinate: here } = useUserLocation();
  return (coordinate) => (here ? formatDistance(distanceBetween(here, coordinate)) : null);
}
