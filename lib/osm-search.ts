/**
 * Place search over OpenStreetMap, via Photon.
 *
 * Photon is a public geocoder built for type-ahead search. It needs no API key
 * and no billing account, which is why we use it instead of Google Places —
 * `lib/places.ts` keeps that implementation for comparison in the report.
 *
 * It searches OSM's index, so it returns the name, address and category of a
 * place but not its other tags. The `wheelchair=*` and entrance detail OSM
 * holds needs a second lookup through Overpass, which we do not do here.
 *
 * Data is © OpenStreetMap contributors, ODbL licensed.
 */

import type { Coordinate, PlaceResult } from '@/types';

const ENDPOINT = 'https://photon.komoot.io/api/';

/** Photon is donated infrastructure; identify ourselves and keep calls few. */
const USER_AGENT = 'COMP5216-2026-GP-11/1.0 (university project)';

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    city?: string;
    postcode?: string;
  };
};

/** "restaurant" and "fast_food" are how OSM spells categories; we are not. */
function readableCategory(value?: string) {
  if (!value) return undefined;
  const words = value.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Photon splits the address across fields; put it back together. */
function formatAddress(props: NonNullable<PhotonFeature['properties']>) {
  const street = [props.housenumber, props.street].filter(Boolean).join(' ');
  // `district` is the suburb in Australian results, which is what people use.
  return [street, props.district ?? props.city, props.postcode].filter(Boolean).join(', ');
}

/**
 * Searches OpenStreetMap for `query`, preferring results near `near`.
 *
 * Only named places are returned: Photon also matches bare streets and
 * suburbs, which cannot have an entrance measured.
 */
export async function searchPlaces(
  query: string,
  { near, signal }: { near: Coordinate; radius?: number; signal?: AbortSignal },
): Promise<PlaceResult[]> {
  if (!query.trim()) return [];

  const url =
    `${ENDPOINT}?q=${encodeURIComponent(query)}` +
    `&lat=${near.latitude}&lon=${near.longitude}&limit=10`;

  const response = await fetch(url, { signal, headers: { 'User-Agent': USER_AGENT } });

  if (!response.ok) {
    throw new Error(`Place search is unavailable right now (${response.status})`);
  }

  const body: { features?: PhotonFeature[] } = await response.json();

  return (body.features ?? [])
    .filter((feature) => feature.properties?.name && feature.geometry?.coordinates)
    .map((feature) => {
      const props = feature.properties!;
      // GeoJSON orders coordinates longitude first.
      const [longitude, latitude] = feature.geometry!.coordinates!;

      return {
        id: `${props.osm_type ?? 'N'}${props.osm_id}`,
        name: props.name!,
        address: formatAddress(props),
        category: readableCategory(props.osm_value),
        coordinate: { latitude, longitude },
      };
    });
}
