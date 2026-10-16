import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { app } from '@/lib/firebase';

/**
 * Accounts are optional, like the database behind them.
 *
 * A clone without `.env` has nowhere to sign in to, so `auth` is null and
 * the app opens straight onto the map. Everything below treats that as a
 * normal state rather than an error.
 */
function connect(): Auth | null {
  if (!app) return null;
  if (Platform.OS === 'web') return getAuth(app);

  // Left to itself the session lives in memory and the user is signed out
  // on every launch. The helper that stores it in AsyncStorage ships only
  // in the React Native build of firebase/auth, so it cannot be imported at
  // the top of a file the web build also loads.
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

/**
 * Who is signed in.
 *
 * `ready` starts true when there are no accounts to check, so a build with
 * no configuration never waits on a session that cannot arrive.
 */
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
 * What went wrong, in words someone can act on.
 *
 * Firebase reports a wrong password and an unknown address with the same
 * code on purpose, so that an attacker cannot tell which addresses have
 * accounts. The message keeps that ambiguity rather than guessing.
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

/** Resolves to null once the email is on its way, or to the message to show. */
export async function resetPassword(email: string): Promise<string | null> {
  if (!auth) return null;
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return null;
  } catch (error) {
    return explain(error);
  }
}

export async function leave(): Promise<void> {
  if (auth) await signOut(auth);
}
