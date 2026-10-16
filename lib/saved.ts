import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { auth, useSession } from '@/lib/auth';
import { db } from '@/lib/firebase';

/**
 * The venues someone wants to come back to.
 *
 * Kept against the account when there is one, so the list follows the
 * person to another phone, and on the device otherwise — a build with no
 * Firebase configuration still has a working Saved tab, it just cannot
 * carry the list anywhere.
 */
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
    // An unreachable list is an empty one for this screen; the next focus
    // tries again.
    next = [];
  }

  // Keep the old array when nothing moved, so the hook does not re-render
  // every screen that reads it.
  if (next.length !== ids.length || next.some((id, index) => id !== ids[index])) {
    ids = next;
    emit();
  }
}

/**
 * Adds or removes a venue.
 *
 * ponytail: the screen updates first and the write follows, so a write that
 * fails leaves the heart filled until the next load corrects it. Report the
 * failure if anyone notices it.
 */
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
    // Left as it is on screen; the next load says what actually stuck.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The saved venue ids, re-read whenever the screen comes into focus.
 *
 * Waits for the session before reading. Firebase restores a stored session
 * asynchronously, so a read taken at mount would find nobody signed in and
 * answer with the device's list instead of the account's.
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
