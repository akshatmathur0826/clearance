import { useFocusEffect } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { VENUES } from '@/constants/demo-data';
import { db } from '@/lib/firebase';
import { venuesWaitingOnThisPhone } from '@/lib/measurements';
import type { Entrance, PlaceResult, Venue } from '@/types';

/**
 * Where venues come from.
 *
 * Firestore holds them: the seed script writes the first ones (`npm run
 * seed`), and the app adds one the first time a place found through search
 * is measured. Until the seed has run — and on a clone without `.env`, and
 * whenever the network is down — the screens fall back to
 * `constants/demo-data.ts`, so the map is never empty.
 */
const COLLECTION = 'venues';

/** What a venue is created with, before anyone has recorded an entrance. */
export type NewVenue = Omit<Venue, 'id' | 'entrances'>;

/**
 * The id a place found through search is stored under. It comes from the
 * OpenStreetMap id, so measuring the same place again finds the same venue
 * rather than creating a second one.
 */
export const placeVenueId = (place: PlaceResult) => `osm-${place.id}`;

export function newVenueFrom(place: PlaceResult): NewVenue {
  return {
    name: place.name,
    address: place.address,
    category: place.category ?? 'Place',
    coordinate: place.coordinate,
  };
}

let cached: Venue[] | null = null;
let inFlight: Promise<Venue[]> | null = null;
/** Venues added on this phone whose write may not have reached the server. */
const added = new Map<string, Venue>();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function read(): Promise<Venue[]> {
  if (!db) return VENUES;
  try {
    const snapshot = await getDocs(collection(db, COLLECTION));
    // A venue made from a search result has no entrances until one is
    // recorded, and OpenStreetMap does not always know what a place is.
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

/** Fetches the venues, one request at a time however many screens ask. */
export function loadVenues(): Promise<Venue[]> {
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

/**
 * Puts a newly made venue on the map straight away.
 *
 * Its write travels with the reading that created it and may be waiting for
 * a connection, so the venue is kept here until a fetch returns it.
 */
export function rememberVenue(venue: Venue) {
  added.set(venue.id, venue);
  cached = [...(cached ?? VENUES).filter((v) => v.id !== venue.id), venue];
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Every venue.
 *
 * Re-read whenever a screen showing venues comes into focus, so one added on
 * another phone appears on the next visit. Starts on the seed rather than on
 * a spinner: a map that draws immediately beats one that blinks empty.
 */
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

export const entranceLabel = (count: number) => `${count} entrance${count === 1 ? '' : 's'}`;

/** Entrance names are typed by hand, so compare them loosely. */
export const nameKey = (name: string) => name.trim().toLowerCase();

type Named = { entranceName: string };

/**
 * Every entrance at a venue, by name: its seeded ones first, then any new
 * name a visitor recorded. Readings of the same name are one entrance.
 */
export function entranceNames(venue: Venue, readings: Named[]): string[] {
  const names = venue.entrances.map((entrance) => entrance.name);
  for (const reading of readings) {
    if (!names.some((name) => nameKey(name) === nameKey(reading.entranceName))) {
      names.push(reading.entranceName);
    }
  }
  return names;
}

/**
 * How many separate readings an entrance has behind it: what the seed
 * records for it, if it is a seeded entrance, plus the readings sent since
 * under the same name.
 */
export function confirmationsOf(venue: Venue, name: string, readings: Named[]): number {
  const seeded = venue.entrances.find((entrance) => nameKey(entrance.name) === nameKey(name));
  return (
    (seeded?.confirmations ?? 0) +
    readings.filter((reading) => nameKey(reading.entranceName) === nameKey(name)).length
  );
}

/** As `confirmationsOf`, for a seeded entrance. */
export function confirmationsFor(entrance: Entrance, readings: Named[]): number {
  return (
    entrance.confirmations +
    readings.filter((reading) => nameKey(reading.entranceName) === nameKey(entrance.name)).length
  );
}

/**
 * Whether a venue's data has been seen by more than one person.
 *
 * Two readings of the same entrance is the bar: one person can be wrong
 * about where they held the phone, and the badge is the only thing on the
 * screen claiming the numbers are trustworthy, so it has to mean something.
 */
export function isVerified(venue: Venue, readings: Named[] = []): boolean {
  return entranceNames(venue, readings).some((name) => confirmationsOf(venue, name, readings) >= 2);
}

/**
 * One venue by id, or undefined when there is no such venue.
 *
 * Never a stand-in: showing the first venue for an unknown id would let a
 * reading be recorded against a place the person was not standing at.
 */
export function useVenue(id?: string): Venue | undefined {
  const venues = useVenues();
  return venues.find((venue) => venue.id === id);
}
