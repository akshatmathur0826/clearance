import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { auth } from '@/lib/auth';
import { db } from '@/lib/firebase';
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
  /** Still on this phone, waiting to be uploaded. Never stored or sent. */
  pending?: boolean;
};

export type NewMeasurement = Omit<Measurement, 'id' | 'createdAt' | 'pending'>;

const COLLECTION = 'measurements';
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
 * Seeded venues have an id. Places found through search are only a name on a
 * map until someone measures them, so they fall back to a slug of that name.
 * Two venues with the same name would share a key — acceptable here, and
 * noted in the README.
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
 * Puts one reading on the shared map. Throws when it cannot.
 *
 * Written under the id the phone gave it, never a fresh one. A write that
 * times out is not cancelled — Firestore keeps it queued and sends it when
 * the connection returns — and the upload from the device copy follows it,
 * so with server-made ids one offline reading arrived as several. Under one
 * id every attempt lands on the same document.
 */
async function share(measurement: Measurement): Promise<void> {
  if (!db) throw new Error('no shared database configured');

  const { id: _id, pending: _pending, ...payload } = measurement;
  // Firestore rejects a document carrying undefined, and a reading only
  // fills the fields for its own kind, so drop the empty ones.
  const defined = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  );

  await Promise.race([
    setDoc(doc(db, COLLECTION, measurement.id), defined),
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
  await flushPending();
  if (!venueKey) return;

  let found: Measurement[] = [];
  try {
    if (db) {
      const snapshot = await getDocs(
        query(collection(db, COLLECTION), where('venueKey', '==', venueKey)),
      );
      found = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }) as Measurement);
    }
  } catch {
    // An unreachable database leaves the seeded entrances on screen rather
    // than an error: the venue is still worth reading.
    found = [];
  }

  // A reading that has not been uploaded yet is still a reading the person
  // took, so it belongs on the venue beside the shared ones.
  // Skip any the server already has: the queued write can land before the
  // device copy is cleared.
  const shared = new Set(found.map((item) => item.id));
  const stillHere = (await readAll())
    .filter((item) => item.venueKey === venueKey && !shared.has(item.id))
    .map((item) => ({ ...item, pending: true }));

  cache = {
    ...cache,
    [venueKey]: [...found, ...stillHere].sort((a, b) => b.createdAt - a.createdAt),
  };
  emit();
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
