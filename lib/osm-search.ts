/**
 * Place search over OpenStreetMap, via Photon.
 *
 * Photon is a public geocoder built for type-ahead search, with no API key or
 * billing account. It returns a place's name, address and category.
 *
 * Data is © OpenStreetMap contributors, ODbL licensed.
 */

import type { Coordinate, PlaceResult } from '@/types';

const ENDPOINT = 'https://photon.komoot.io/api/';

/** Photon is donated infrastructure; identify ourselves and keep calls few. */
const USER_AGENT = 'COMP5216-2026-GP-11/1.0 (university project)';

/** Far enough to cross Sydney; past this a place is not one someone is about to visit. */
const DEFAULT_RADIUS_KM = 50;
const KM_PER_DEGREE = 111.32;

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

/** A box `radiusKm` either side of `centre`, in Photon's `minLon,minLat,maxLon,maxLat` order. */
function boundingBox(centre: Coordinate, radiusKm: number) {
  const latSpan = radiusKm / KM_PER_DEGREE;
  // A degree of longitude shrinks towards the poles.
  const lonSpan = radiusKm / (KM_PER_DEGREE * Math.cos((centre.latitude * Math.PI) / 180));
  return [
    centre.longitude - lonSpan,
    centre.latitude - latSpan,
    centre.longitude + lonSpan,
    centre.latitude + latSpan,
  ].join(',');
}

/**
 * Searches OpenStreetMap for `query` within `radius` km of `near`.
 *
 * Photon only uses `lat`/`lon` as a nudge: with no close match it returns
 * name matches from anywhere in the world, so the bounding box is what keeps
 * results local. Only named places are returned: Photon also matches bare
 * streets and suburbs, which cannot have an entrance measured.
 */
export async function searchPlaces(
  query: string,
  {
    near,
    radius = DEFAULT_RADIUS_KM,
    signal,
  }: { near: Coordinate; radius?: number; signal?: AbortSignal },
): Promise<PlaceResult[]> {
  if (!query.trim()) return [];

  const url =
    `${ENDPOINT}?q=${encodeURIComponent(query)}` +
    `&lat=${near.latitude}&lon=${near.longitude}` +
    `&bbox=${boundingBox(near, radius)}&limit=10`;

  const response = await fetch(url, { signal, headers: { 'User-Agent': USER_AGENT } });

  if (!response.ok) {
    throw new Error(`Place search failed (${response.status})`);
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
