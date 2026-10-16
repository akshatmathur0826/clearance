import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { auth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import type { NewVenue } from '@/lib/venues';
import type { Coordinate } from '@/types';

export type Measurement = {
  id: string;
  /** Which venue this belongs to. See `venueKey` below. */
  venueKey: string;
  venueName: string;
  entranceName: string;
  notes?: string;
  kind: 'ramp' | 'doorway';
  rampRatio?: string;
  degrees?: number;
  doorwayWidthCm?: number;
  createdAt: number;
  /** The account that recorded it, when one was signed in. */
  createdBy?: string;
  /** Where the phone was when the reading was taken, if location was allowed. */
  coordinate?: Coordinate;
  /** How far off that position may be, in metres. */
  accuracyM?: number;
  /**
   * The venue to create, when the reading is the first for a place found
   * through search. Kept with the reading so that one taken offline creates
   * its venue when it is uploaded. Never stored on the reading itself.
   */
  place?: NewVenue;
  /** Still on this phone, waiting to be uploaded. Never stored or sent. */
  pending?: boolean;
};

export type NewMeasurement = Omit<Measurement, 'id' | 'createdAt' | 'pending'>;

const COLLECTION = 'measurements';
const VENUES = 'venues';
const STORAGE_KEY = 'clearance.measurements';
/**
 * Firestore resolves a write only once the server acknowledges it, and on a
 * phone its offline queue lives in memory, so a dropped connection would hang
 * the save and then lose the reading on restart. Past this we keep it on the
 * device instead.
 */
const WRITE_TIMEOUT_MS = 8000;

/**
 * Readings are stored structured rather than as the string the screen shows,
 * so a later reader can compare them without parsing display text back out.
 */

/**
 * A venue the measurement hangs off.
 *
 * Every venue has an id: seeded ones their own, places found through search
 * one made from their OpenStreetMap id (see `placeVenueId`). The slug of the
 * name is only a last resort for a caller with no id, and two places with the
 * same name would share it.
 */
export function venueKeyFor(name: string, id?: string): string {
  if (id) return id;
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const EMPTY: Measurement[] = [];
let cache: Record<string, Measurement[]> = {};
/** Every reading, for the screens that summarise venues side by side. */
let everything: Measurement[] = EMPTY;
let everythingInFlight: Promise<void> | null = null;
let waitingCount = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function readAll(): Promise<Measurement[]> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Measurement[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(measurements: Measurement[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(measurements));
  waitingCount = measurements.length;
}

/**
 * Venues created by readings still waiting on this phone.
 *
 * A place measured offline is a venue on this phone before it is one on the
 * server; this lets it survive the app being closed in between.
 */
export async function venuesWaitingOnThisPhone(): Promise<{ id: string; place: NewVenue }[]> {
  return (await readAll())
    .filter((item): item is Measurement & { place: NewVenue } => Boolean(item.place))
    .map((item) => ({ id: item.venueKey, place: item.place }));
}

/**
 * Puts one reading on the shared map. Throws when it cannot.
 *
 * Written under the id the phone gave it, never a fresh one. A write that
 * times out is not cancelled — Firestore keeps it queued and sends it when
 * the connection returns — and the upload from the device copy follows it,
 * so with server-made ids one offline reading arrived as several. Under one
 * id every attempt lands on the same document.
 */
async function share(measurement: Measurement): Promise<void> {
  const firestore = db;
  if (!firestore) throw new Error('no shared database configured');

  const { id: _id, pending: _pending, place, ...payload } = measurement;
  // Firestore rejects a document carrying undefined, and a reading only
  // fills the fields for its own kind, so drop the empty ones.
  const defined = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  );

  const write = async () => {
    // The venue goes first, so a reading never points at a venue that does
    // not exist. Merged, so writing it again changes nothing.
    if (place) await setDoc(doc(firestore, VENUES, measurement.venueKey), place, { merge: true });
    await setDoc(doc(firestore, COLLECTION, measurement.id), defined);
  };

  await Promise.race([
    write(),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), WRITE_TIMEOUT_MS),
    ),
  ]);
}

/**
 * Uploads whatever has been waiting on the device, and reports what is left.
 *
 * Called whenever a screen that shows readings comes into focus, which is
 * the closest thing to "the connection came back" that costs nothing to
 * check. The first failure stops the run: if one write cannot reach the
 * server the next will not either, and each attempt costs the timeout above.
 */
export async function flushPending(): Promise<number> {
  let waiting = await readAll();

  if (db) {
    for (const measurement of [...waiting]) {
      try {
        await share(measurement);
      } catch {
        break;
      }
      waiting = waiting.filter((item) => item.id !== measurement.id);
      await writeAll(waiting);
    }
  }

  waitingCount = waiting.length;
  emit();
  return waiting.length;
}

async function load(venueKey: string) {
  if (!venueKey) return;

  // A reading that has not been uploaded yet is still a reading the person
  // took, so it belongs on the venue beside the shared ones. Skip any the
  // server already has: the queued write can land before the device copy is
  // cleared.
  const publish = async (shared: Measurement[]) => {
    const ids = new Set(shared.map((item) => item.id));
    const stillHere = (await readAll())
      .filter((item) => item.venueKey === venueKey && !ids.has(item.id))
      .map((item) => ({ ...item, pending: true }));
    cache = {
      ...cache,
      [venueKey]: [...shared, ...stillHere].sort((a, b) => b.createdAt - a.createdAt),
    };
    emit();
  };
  const fetchShared = async (fallback: Measurement[]) => {
    try {
      if (!db) return fallback;
      const snapshot = await getDocs(
        query(collection(db, COLLECTION), where('venueKey', '==', venueKey)),
      );
      return snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }) as Measurement);
    } catch {
      // An unreachable database leaves what was last read on screen.
      return fallback;
    }
  };

  // What the phone already holds goes on screen at once. Offline, the read
  // and the upload below can each take seconds to give up.
  const previous = (cache[venueKey] ?? []).filter((item) => !item.pending);
  await publish(previous);

  let shared = await fetchShared(previous);
  await publish(shared);

  // Then upload anything waiting, and show it as shared if it went.
  const waiting = (await readAll()).length;
  if ((await flushPending()) < waiting) {
    shared = await fetchShared(shared);
    await publish(shared);
  }
}

/**
 * Reads every reading, for counts across venues.
 *
 * ponytail: fetches the whole collection, which is a few hundred documents
 * at most here. Past a few thousand, keep a count on each venue document and
 * read that instead.
 */
function loadEverything(): Promise<void> {
  everythingInFlight ??= (async () => {
    // Offline, keep what was last read rather than forgetting it.
    let found = everything.filter((item) => !item.pending);
    try {
      if (db) {
        const snapshot = await getDocs(collection(db, COLLECTION));
        found = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }) as Measurement);
      }
    } catch {
      // as above
    }
    const shared = new Set(found.map((item) => item.id));
    const stillHere = (await readAll())
      .filter((item) => !shared.has(item.id))
      .map((item) => ({ ...item, pending: true }));
    everything = [...found, ...stillHere];
    emit();
  })().finally(() => {
    everythingInFlight = null;
  });
  return everythingInFlight;
}

/**
 * Records a reading, and shows it on the venue straight away.
 *
 * Resolves to where it ended up, so the screen can say whether the reading is
 * shared or is waiting on this phone.
 */
export async function addMeasurement(input: NewMeasurement): Promise<'shared' | 'device'> {
  const measurement: Measurement = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    createdBy: auth?.currentUser?.uid,
  };
  let destination: 'shared' | 'device' = 'device';

  try {
    await share(measurement);
    destination = 'shared';
  } catch {
    await writeAll([...(await readAll()), measurement]);
    measurement.pending = true;
  }

  cache = {
    ...cache,
    [measurement.venueKey]: [measurement, ...(cache[measurement.venueKey] ?? [])],
  };
  everything = [measurement, ...everything];
  emit();
  return destination;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Readings contributed for one venue.
 *
 * Re-read whenever the screen comes back into focus, so a reading added on
 * another phone shows up on the next visit rather than only after a restart.
 */
export function useMeasurements(venueKey: string): Measurement[] {
  useFocusEffect(
    useCallback(() => {
      void load(venueKey);
    }, [venueKey]),
  );

  return useSyncExternalStore(
    subscribe,
    () => cache[venueKey] ?? EMPTY,
    () => EMPTY,
  );
}

/**
 * Every reading, grouped by the venue it belongs to, newest first.
 *
 * Re-read whenever the screen comes into focus, so the counts on the map,
 * in search and in the saved list include what visitors have added.
 */
export function useReadingsByVenue(): Map<string, Measurement[]> {
  useFocusEffect(
    useCallback(() => {
      void loadEverything();
    }, []),
  );

  const readings = useSyncExternalStore(
    subscribe,
    () => everything,
    () => EMPTY,
  );

  return useMemo(() => {
    const byVenue = new Map<string, Measurement[]>();
    const newestFirst = [...readings].sort((a, b) => b.createdAt - a.createdAt);
    for (const reading of newestFirst) {
      byVenue.set(reading.venueKey, [...(byVenue.get(reading.venueKey) ?? []), reading]);
    }
    return byVenue;
  }, [readings]);
}

/** How many readings are still waiting on this phone. */
export function useWaitingUploads(): number {
  useFocusEffect(
    useCallback(() => {
      void flushPending();
    }, []),
  );

  return useSyncExternalStore(
    subscribe,
    () => waitingCount,
    () => 0,
  );
}
