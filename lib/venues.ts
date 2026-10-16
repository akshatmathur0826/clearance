import { collection, getDocs } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { VENUES } from '@/constants/demo-data';
import { db } from '@/lib/firebase';
import type { Entrance, Venue } from '@/types';

/**
 * Where venues come from.
 *
 * Firestore holds them once the seed script has run (`npm run seed`). Until
 * then — and on a clone without `.env`, and whenever the network is down —
 * the screens fall back to `constants/demo-data.ts`, so the map is never
 * empty. The fallback covers an empty collection too: a blank database is
 * more likely to be an unseeded one than a city with no accessible venues.
 */
const COLLECTION = 'venues';

/**
 * Fetched once per launch. Venues change far more slowly than measurements
 * do, so re-reading them on every screen would spend a round trip to tell us
 * what we already know.
 */
let cached: Venue[] | null = null;
let inFlight: Promise<Venue[]> | null = null;

async function read(): Promise<Venue[]> {
  if (!db) return VENUES;
  try {
    const snapshot = await getDocs(collection(db, COLLECTION));
    const venues = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as Venue);
    return venues.length ? venues : VENUES;
  } catch {
    return VENUES;
  }
}

export function loadVenues(): Promise<Venue[]> {
  if (cached) return Promise.resolve(cached);
  inFlight ??= read().then((venues) => {
    cached = venues;
    inFlight = null;
    return venues;
  });
  return inFlight;
}

/**
 * Every venue.
 *
 * Starts on the seed rather than on a spinner: the fetch usually finishes
 * before the first frame is read, and a map that draws immediately beats one
 * that blinks empty for a moment.
 */
export function useVenues(): Venue[] {
  const [venues, setVenues] = useState<Venue[]>(cached ?? VENUES);

  useEffect(() => {
    let current = true;
    void loadVenues().then((next) => {
      if (current) setVenues(next);
    });
    return () => {
      current = false;
    };
  }, []);

  return venues;
}

/**
 * How many separate readings an entrance has behind it.
 *
 * An entrance carries what earlier visitors recorded; `readings` adds what
 * this venue has been sent since. Matching is by name, which is what the
 * measure flow asks the contributor for.
 */
export function confirmationsFor(entrance: Entrance, readings: { entranceName: string }[]): number {
  const name = entrance.name.trim().toLowerCase();
  return (
    entrance.confirmations +
    readings.filter((reading) => reading.entranceName.trim().toLowerCase() === name).length
  );
}

/**
 * Whether a venue's data has been seen by more than one person.
 *
 * Two readings of the same entrance is the bar: one person can be wrong
 * about where they held the phone, and the badge is the only thing on the
 * screen claiming the numbers are trustworthy, so it has to mean something.
 *
 * ponytail: counts only what the seed records, since a contributed reading
 * is stored against the venue rather than folded into its entrances. Fold
 * them in when measurements write back to the venue document.
 */
export function isVerified(venue: Venue): boolean {
  return venue.entrances.some((entrance) => entrance.confirmations >= 2);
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
