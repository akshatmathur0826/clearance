import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

/** Keys come from `.env`, which is not committed; without them the app runs on the phone alone. */
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** Whether this build has a shared database to read from and write to. */
export const backendEnabled = Boolean(config.apiKey && config.projectId);

export const app: FirebaseApp | null = backendEnabled
  ? (getApps()[0] ?? initializeApp(config))
  : null;

export const db: Firestore | null = app ? getFirestore(app) : null;
