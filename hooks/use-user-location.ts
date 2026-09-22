import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { Coordinate } from '@/types';

export type UserLocation = {
  /** True once the permission prompt has been answered and a fix attempted. */
  ready: boolean;
  granted: boolean;
  coordinate?: Coordinate;
};

/**
 * Asks for foreground location once and reports the current position.
 *
 * A refusal is a normal outcome, not an error: the map still opens on the
 * default region, so callers only need `granted` to decide whether to draw the
 * blue dot.
 */
export function useUserLocation(): UserLocation {
  const [state, setState] = useState<UserLocation>({ ready: false, granted: false });

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { granted } = await Location.requestForegroundPermissionsAsync();
        if (!active) return;
        if (!granted) {
          setState({ ready: true, granted: false });
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active) return;
        setState({
          ready: true,
          granted: true,
          coordinate: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
        });
      } catch {
        // No fix available (simulator, location services off). Fall back to the
        // default region rather than blocking the screen.
        if (active) setState({ ready: true, granted: false });
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return state;
}
