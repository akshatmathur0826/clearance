import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { app } from '@/lib/firebase';

/** Null without a Firebase config; the app then skips sign-in entirely. */
function connect(): Auth | null {
  if (!app) return null;
  if (Platform.OS === 'web') return getAuth(app);

  // Persist the session across launches. The helper exists only in the React
  // Native build of firebase/auth, so it is required here, not imported.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getReactNativePersistence } = require('firebase/auth');
  return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}

export const auth = connect();

export type Account = { uid: string; email: string | null };

const toAccount = (user: User): Account => ({ uid: user.uid, email: user.email });

export type Session = {
  account: Account | null;
  /** False until the stored session has been read back. */
  ready: boolean;
};

/** The signed-in account. `ready` starts true when there are no accounts to check. */
export function useSession(): Session {
  const [session, setSession] = useState<Session>(() => ({
    account: auth?.currentUser ? toAccount(auth.currentUser) : null,
    ready: !auth,
  }));

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (user) =>
      setSession({ account: user ? toAccount(user) : null, ready: true }),
    );
  }, []);

  return session;
}

/**
 * A sign-in error in plain words. A wrong password and an unknown address
 * share one message, as Firebase intends, so addresses cannot be probed.
 */
function explain(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'That does not look like an email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Those details do not match an account.';
    case 'auth/email-already-in-use':
      return 'There is already an account with that address.';
    case 'auth/weak-password':
      return 'Use a password of at least six characters.';
    case 'auth/network-request-failed':
      return 'Could not reach the server. Check your connection.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.';
    default:
      return 'Could not sign in. Please try again.';
  }
}

/** Resolves to null on success, or to the message to show. */
export async function signIn(email: string, password: string): Promise<string | null> {
  if (!auth) return null;
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    return null;
  } catch (error) {
    return explain(error);
  }
}

/** Resolves to null on success, or to the message to show. */
export async function register(email: string, password: string): Promise<string | null> {
  if (!auth) return null;
  try {
    await createUserWithEmailAndPassword(auth, email.trim(), password);
    return null;
  } catch (error) {
    return explain(error);
  }
}

export async function leave(): Promise<void> {
  if (auth) await signOut(auth);
}
