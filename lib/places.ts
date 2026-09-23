/**
 * Google Places "Text Search (New)".
 *
 * This is a different product from the map: its own key, its own billing, and
 * a plain HTTPS call rather than a native module — which is why it works in
 * Expo Go with nothing installed.
 *
 * Google only reports accessibility as yes/no flags (`wheelchairAccessible*`).
 * We surface them so a contributor can see what is already claimed, but they
 * are not a substitute for a measurement — that gap is the point of this app.
 *
 * Nothing imports this yet: search runs through `lib/osm-search.ts`, which
 * needs no key. Kept so the two can be compared in the report. Set
 * EXPO_PUBLIC_GOOGLE_PLACES_API_KEY to switch to it.
 */

import type { Coordinate, PlaceResult } from '@/types';

const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';

/**
 * Readable by app code, so it ships inside the bundle. Restrict it to our
 * bundle id / package name in the Google console and cap its quota; do not
 * treat it as a secret.
 */
const KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY;

/**
 * Only the fields we draw. Google bills per field group, so adding to this
 * list costs money on every search.
 */
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.primaryTypeDisplayName',
  'places.accessibilityOptions',
].join(',');

/** False when no key is configured, so callers can hide the Google section. */
export const placesEnabled = Boolean(KEY);

type ApiPlace = {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  primaryTypeDisplayName?: { text?: string };
  accessibilityOptions?: {
    wheelchairAccessibleEntrance?: boolean;
    wheelchairAccessibleRestroom?: boolean;
    wheelchairAccessibleParking?: boolean;
    wheelchairAccessibleSeating?: boolean;
  };
};

/**
 * Searches Google for `query`, preferring results near `near`.
 *
 * Returns an empty list when no key is set, so the screen degrades to searching
 * our own venues instead of erroring.
 */
export async function searchPlaces(
  query: string,
  { near, radius = 5000, signal }: { near: Coordinate; radius?: number; signal?: AbortSignal },
): Promise<PlaceResult[]> {
  if (!KEY || !query.trim()) return [];

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEY,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: query,
      pageSize: 10,
      locationBias: { circle: { center: near, radius } },
    }),
  });

  if (!response.ok) {
    // Google puts the useful part in error.message — a bad key, a disabled API
    // or billing not enabled all land here.
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? `Places search failed (${response.status})`);
  }

  const body: { places?: ApiPlace[] } = await response.json();

  return (body.places ?? [])
    .filter((place): place is ApiPlace & { location: Coordinate } => Boolean(place.location))
    .map((place) => ({
      id: place.id,
      name: place.displayName?.text ?? 'Unnamed place',
      address: place.formattedAddress ?? '',
      category: place.primaryTypeDisplayName?.text,
      coordinate: {
        latitude: place.location.latitude,
        longitude: place.location.longitude,
      },
      wheelchair: place.accessibilityOptions && {
        entrance: place.accessibilityOptions.wheelchairAccessibleEntrance,
        restroom: place.accessibilityOptions.wheelchairAccessibleRestroom,
        parking: place.accessibilityOptions.wheelchairAccessibleParking,
        seating: place.accessibilityOptions.wheelchairAccessibleSeating,
      },
    }));
}
