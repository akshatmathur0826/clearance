import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import {
  collection,
  doc,
  getDocs,
  query,
  type QuerySnapshot,
  setDoc,
  where,
} from 'firebase/firestore';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { auth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import type { NewVenue } from '@/lib/venues';
import type { Coordinate } from '@/types';

/** Whether upper floors can be reached. A single-level venue needs no lift. */
export type LiftStatus = 'available' | 'none' | 'single-level';
/** A visitor's judgement of the lift car, not a measurement. */
export type LiftSize = 'wheelchair' | 'small' | 'unsure';

/** The entrance name lift reports are filed under; they describe the venue, not an entrance. */
export const LIFT_ENTRANCE = 'Lift';

export type Measurement = {
  id: string;
  /** The id of the venue this reading belongs to. */
  venueKey: string;
  venueName: string;
  entranceName: string;
  notes?: string;
  kind: 'ramp' | 'doorway' | 'lift';
  rampRatio?: string;
  degrees?: number;
  doorwayWidthCm?: number;
  /** Lift only. */
  liftStatus?: LiftStatus;
  /** Lift only, when `liftStatus` is `available`. */
  liftSize?: LiftSize;
  createdAt: number;
  createdBy?: string;
  coordinate?: Coordinate;
  accuracyM?: number;
  /** Set on the first reading of a searched place; creates the venue on upload. Not stored. */
  place?: NewVenue;
  /** Still waiting on this phone. Not stored. */
  pending?: boolean;
};

export type NewMeasurement = Omit<Measurement, 'id' | 'createdAt' | 'pending'>;

const COLLECTION = 'measurements';
const VENUES = 'venues';
const STORAGE_KEY = 'clearance.measurements';
/**
 * Firestore only resolves a write once the server acknowledges it, so without
 * a limit an offline save would hang. Past this the reading is kept on the phone.
 */
const WRITE_TIMEOUT_MS = 8000;

const EMPTY: Measurement[] = [];
let cache: Record<string, Measurement[]> = {};
let everything: Measurement[] = EMPTY;
let everythingInFlight: Promise<void> | null = null;
let waitingCount = 0;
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

const asPending = (items: Measurement[]) => items.map((item) => ({ ...item, pending: true }));

/** Venues created offline, so they survive the app closing before upload. */
export async function venuesWaitingOnThisPhone(): Promise<{ id: string; place: NewVenue }[]> {
  return (await readAll())
    .filter((item): item is Measurement & { place: NewVenue } => Boolean(item.place))
    .map((item) => ({ id: item.venueKey, place: item.place }));
}

/**
 * Uploads one reading. Written under the phone's own id: a timed-out write is
 * still queued by Firestore and sent later, so every retry must land on the
 * same document or one offline reading arrives several times.
 */
async function share(measurement: Measurement): Promise<void> {
  const firestore = db;
  if (!firestore) throw new Error('no shared database configured');

  const { id: _id, pending: _pending, place, ...payload } = measurement;
  // Firestore rejects undefined fields.
  const defined = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  );

  const write = async () => {
    // The venue first, so a reading never points at a missing venue.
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
 * Uploads readings waiting on the phone and returns how many are left. Stops
 * at the first failure: the rest would only wait out the same timeout.
 */
export async function flushPending(): Promise<number> {
  let waiting = await readAll();
  // Show the count before trying: offline, each attempt waits out the timeout.
  waitingCount = waiting.length;
  emit();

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

/**
 * Readings from a query. Firestore answers with writes it has queued but not
 * yet sent, so those are marked as still waiting on this phone.
 */
function fromSnapshot(snapshot: QuerySnapshot): Measurement[] {
  return snapshot.docs.map(
    (entry) =>
      ({
        id: entry.id,
        ...entry.data(),
        pending: entry.metadata.hasPendingWrites || undefined,
      }) as Measurement,
  );
}

async function fetchShared(venueKey: string, fallback: Measurement[]): Promise<Measurement[]> {
  if (!db) return fallback;
  try {
    const snapshot = await getDocs(
      query(collection(db, COLLECTION), where('venueKey', '==', venueKey)),
    );
    return fromSnapshot(snapshot);
  } catch {
    return fallback;
  }
}

async function load(venueKey: string) {
  if (!venueKey) return;

  // Readings still on the phone are shown beside the shared ones, minus any
  // the server already has.
  const publish = async (shared: Measurement[]) => {
    const ids = new Set(shared.map((item) => item.id));
    const onPhone = (await readAll()).filter(
      (item) => item.venueKey === venueKey && !ids.has(item.id),
    );
    cache = {
      ...cache,
      [venueKey]: [...shared, ...asPending(onPhone)].sort((a, b) => b.createdAt - a.createdAt),
    };
    emit();
  };

  // Show what is already known first, including what the map has loaded:
  // the read takes a moment online, and seconds to give up offline.
  let shared = (cache[venueKey] ?? everything.filter((item) => item.venueKey === venueKey)).filter(
    (item) => !item.pending,
  );
  await publish(shared);
  shared = await fetchShared(venueKey, shared);
  await publish(shared);

  const waiting = (await readAll()).length;
  if ((await flushPending()) < waiting) {
    shared = await fetchShared(venueKey, shared);
    await publish(shared);
  }
}

/**
 * Reads every reading for the per-venue counts. Fine at this size; past a few
 * thousand, keep the counts on the venue instead.
 */
function loadEverything(): Promise<void> {
  everythingInFlight ??= (async () => {
    let found = everything.filter((item) => !item.pending);
    try {
      if (db) {
        const snapshot = await getDocs(collection(db, COLLECTION));
        found = fromSnapshot(snapshot);
      }
    } catch {
      // Offline: keep what was last read.
    }
    const ids = new Set(found.map((item) => item.id));
    const onPhone = (await readAll()).filter((item) => !ids.has(item.id));
    everything = [...found, ...asPending(onPhone)];
    emit();
  })().finally(() => {
    everythingInFlight = null;
  });
  return everythingInFlight;
}

/** Saves a reading, to the server if it can be reached and to the phone if not. */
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

/** Readings for one venue, re-read on focus. */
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

/** Every reading grouped by venue, newest first, re-read on focus. */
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
    for (const reading of [...readings].sort((a, b) => b.createdAt - a.createdAt)) {
      byVenue.set(reading.venueKey, [...(byVenue.get(reading.venueKey) ?? []), reading]);
    }
    return byVenue;
  }, [readings]);
}

/** How many readings are waiting on this phone; tries to upload them on focus. */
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
