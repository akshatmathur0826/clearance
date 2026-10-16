import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { db, sharingEnabled } from '@/lib/firebase';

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
};

export type NewMeasurement = Omit<Measurement, 'id' | 'createdAt'>;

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

async function load(venueKey: string) {
  let found: Measurement[] = [];
  try {
    if (db) {
      const snapshot = await getDocs(
        query(collection(db, COLLECTION), where('venueKey', '==', venueKey)),
      );
      found = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }) as Measurement);
    } else {
      found = (await readAll()).filter((item) => item.venueKey === venueKey);
    }
  } catch {
    // An unreachable database leaves the seeded entrances on screen rather
    // than an error: the venue is still worth reading.
    found = [];
  }
  cache = { ...cache, [venueKey]: found.sort((a, b) => b.createdAt - a.createdAt) };
  emit();
}

async function keepOnDevice(measurement: Measurement) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...(await readAll()), measurement]));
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
  };
  let destination: 'shared' | 'device' = 'device';

  if (db) {
    const { id: _ignored, ...payload } = measurement;
    // Firestore rejects a document carrying undefined, and a reading only
    // fills the fields for its own kind, so drop the empty ones.
    const defined = Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== undefined),
    );
    try {
      const written = await Promise.race([
        addDoc(collection(db, COLLECTION), defined),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), WRITE_TIMEOUT_MS),
        ),
      ]);
      measurement.id = written.id;
      destination = 'shared';
    } catch {
      await keepOnDevice(measurement);
    }
  } else {
    await keepOnDevice(measurement);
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

export { sharingEnabled };
