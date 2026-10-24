import { useEffect, useState } from 'react';

import { DEFAULT_REGION } from '@/constants/map';
import { searchPlaces } from '@/lib/osm-search';
import type { Coordinate, PlaceResult } from '@/types';

/** How long typing has to stop before we spend a search on it. */
const DEBOUNCE_MS = 350;

const IDLE: PlaceSearch = { results: [], loading: false };

export type PlaceSearch = {
  results: PlaceResult[];
  loading: boolean;
  /** Set when the search service could not be reached. */
  error?: string;
};

/**
 * Searches OpenStreetMap as the user types.
 *
 * Waits for a pause before calling, and cancels the previous call when a new
 * one starts, so a fast typist costs one search rather than one per keystroke.
 */
export function usePlaceSearch(query: string, near: Coordinate = DEFAULT_REGION): PlaceSearch {
  const [state, setState] = useState<PlaceSearch>(IDLE);
  const term = query.trim();

  // Depend on the numbers rather than the object, so a caller passing an inline
  // `{ latitude, longitude }` does not restart the search on every render.
  const { latitude, longitude } = near;

  useEffect(() => {
    if (!term) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((current) => ({ ...current, loading: true, error: undefined }));
      try {
        const results = await searchPlaces(term, {
          near: { latitude, longitude },
          signal: controller.signal,
        });
        setState({ results, loading: false });
      } catch {
        // An abort is the expected outcome of typing another character.
        if (controller.signal.aborted) return;
        // The network's own message ("Failed to fetch") means nothing to a user.
        setState({
          results: [],
          loading: false,
          error: 'Could not search other places. Check your connection and try again.',
        });
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, latitude, longitude]);

  // An empty box shows nothing, whatever the last search left behind.
  return term ? state : IDLE;
}
