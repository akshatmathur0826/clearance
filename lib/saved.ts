import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { auth, useSession } from '@/lib/auth';
import { db } from '@/lib/firebase';

/** Saved venues: on the account when signed in, on the phone otherwise. */
const COLLECTION = 'users';
const STORAGE_KEY = 'clearance.saved';

let ids: string[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function account(): string | null {
  return auth?.currentUser?.uid ?? null;
}

async function load(uid: string | null) {
  let next: string[] = [];

  try {
    if (uid && db) {
      const stored = await getDoc(doc(db, COLLECTION, uid));
      next = (stored.data()?.saved as string[] | undefined) ?? [];
    } else {
      next = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? '[]') as string[];
    }
  } catch {
    // Unreachable: shown as empty until the next focus.
    next = [];
  }

  // Keep the same array when nothing changed, to avoid re-rendering.
  if (next.length !== ids.length || next.some((id, index) => id !== ids[index])) {
    ids = next;
    emit();
  }
}

/** Adds or removes a venue. The screen updates first; a failed write is corrected on the next load. */
export async function toggleSaved(venueId: string): Promise<void> {
  ids = ids.includes(venueId) ? ids.filter((id) => id !== venueId) : [...ids, venueId];
  emit();

  const uid = account();
  try {
    if (uid && db) {
      await setDoc(doc(db, COLLECTION, uid), { saved: ids }, { merge: true });
    } else {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    }
  } catch {
    // The next load shows what was actually saved.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Saved venue ids, re-read on focus. Waits for the session, which Firebase
 * restores asynchronously, or it would read the phone's list instead.
 */
export function useSaved(): string[] {
  const session = useSession();
  const uid = session.account?.uid ?? null;

  useFocusEffect(
    useCallback(() => {
      if (session.ready) void load(uid);
    }, [session.ready, uid]),
  );

  return useSyncExternalStore(
    subscribe,
    () => ids,
    () => ids,
  );
}
