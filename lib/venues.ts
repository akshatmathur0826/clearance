import { useFocusEffect } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { VENUES } from '@/constants/demo-data';
import { db } from '@/lib/firebase';
import { venuesWaitingOnThisPhone } from '@/lib/measurements';
import type { PlaceResult, Venue } from '@/types';

/**
 * Venues live in Firestore: seeded by `npm run seed`, and added by the app the
 * first time a searched place is measured. Without a config, a connection or
 * any seeded data, the screens fall back to `constants/demo-data.ts`.
 */
const COLLECTION = 'venues';

export type NewVenue = Omit<Venue, 'id' | 'entrances'>;

/** Derived from the OpenStreetMap id, so measuring a place again finds the same venue. */
export const placeVenueId = (place: PlaceResult) => `osm-${place.id}`;

export function newVenueFrom(place: PlaceResult): NewVenue {
  return {
    name: place.name,
    address: place.address,
    category: place.category ?? 'Place',
    coordinate: place.coordinate,
  };
}

/** The place handed on from search as a route param, or undefined if it does not parse. */
export function parseVenue(json?: string): NewVenue | undefined {
  if (!json) return undefined;
  try {
    return JSON.parse(json) as NewVenue;
  } catch {
    return undefined;
  }
}

let cached: Venue[] | null = null;
let inFlight: Promise<Venue[]> | null = null;
/** Venues added on this phone that the server may not have yet. */
const added = new Map<string, Venue>();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function read(): Promise<Venue[]> {
  if (!db) return VENUES;
  try {
    const snapshot = await getDocs(collection(db, COLLECTION));
    // Venues made from a search result have no entrances yet, and may have no category.
    const venues = snapshot.docs.map((entry) => {
      const data = entry.data();
      return {
        ...data,
        id: entry.id,
        category: data.category ?? 'Place',
        entrances: data.entrances ?? [],
      } as Venue;
    });
    return venues.length ? venues : VENUES;
  } catch {
    return VENUES;
  }
}

function loadVenues(): Promise<Venue[]> {
  inFlight ??= read().then(async (venues) => {
    for (const { id, place } of await venuesWaitingOnThisPhone()) {
      if (!added.has(id)) added.set(id, { ...place, id, entrances: [] });
    }
    const missing = [...added.values()].filter((venue) => !venues.some((v) => v.id === venue.id));
    cached = [...venues, ...missing];
    inFlight = null;
    emit();
    return cached;
  });
  return inFlight;
}

/** Shows a newly created venue straight away, before the server has it. */
export function rememberVenue(venue: Venue) {
  added.set(venue.id, venue);
  cached = [...(cached ?? VENUES).filter((v) => v.id !== venue.id), venue];
  emit();
}

/** Every venue, re-read on focus. Starts on the demo data so the map draws at once. */
export function useVenues(): Venue[] {
  useFocusEffect(
    useCallback(() => {
      void loadVenues();
    }, []),
  );

  return useSyncExternalStore(
    subscribe,
    () => cached ?? VENUES,
    () => VENUES,
  );
}

/** One venue by id, or undefined. Never a stand-in, so a reading cannot land on the wrong venue. */
export function useVenue(id?: string): Venue | undefined {
  const venues = useVenues();
  return venues.find((venue) => venue.id === id);
}

export const entranceLabel = (count: number) => `${count} entrance${count === 1 ? '' : 's'}`;

/** Entrance names are typed by hand, so compare them loosely. */
export const nameKey = (name: string) => name.trim().toLowerCase();

type Named = { entranceName: string; kind?: string };

/** Lift reports describe the venue, so they never count as an entrance or confirm one. */
const atEntrances = <T extends Named>(readings: T[]) =>
  readings.filter((reading) => reading.kind !== 'lift');

/** A venue's entrances by name: seeded ones first, then names visitors added. */
export function entranceNames(venue: Venue, readings: Named[]): string[] {
  const names = venue.entrances.map((entrance) => entrance.name);
  for (const reading of atEntrances(readings)) {
    if (!names.some((name) => nameKey(name) === nameKey(reading.entranceName))) {
      names.push(reading.entranceName);
    }
  }
  return names;
}

/** Seeded confirmations for an entrance plus the readings recorded under its name. */
export function confirmationsOf(venue: Venue, name: string, readings: Named[]): number {
  const seeded = venue.entrances.find((entrance) => nameKey(entrance.name) === nameKey(name));
  return (
    (seeded?.confirmations ?? 0) +
    atEntrances(readings).filter((reading) => nameKey(reading.entranceName) === nameKey(name))
      .length
  );
}

/** Verified once any entrance has two readings behind it. */
export function isVerified(venue: Venue, readings: Named[] = []): boolean {
  return entranceNames(venue, readings).some((name) => confirmationsOf(venue, name, readings) >= 2);
}
