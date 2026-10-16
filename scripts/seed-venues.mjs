/**
 * Puts the demo venues into Firestore.
 *
 *   npm run seed
 *
 * Reads the same `.env` the app does, and writes one document per venue to
 * the `venues` collection under the venue's own id, so running it twice
 * refreshes the data instead of duplicating it. Everything the app shows on
 * the map comes from there; `constants/demo-data.ts` stays as the fallback
 * for a clone with no config.
 */
import { initializeApp } from 'firebase/app';
import { doc, getFirestore, writeBatch } from 'firebase/firestore';

import { VENUES } from '../constants/demo-data.ts';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (!config.apiKey || !config.projectId) {
  console.error('No Firebase config found. Copy .env.example to .env and fill it in first.');
  process.exit(1);
}

const db = getFirestore(initializeApp(config));
const batch = writeBatch(db);

for (const { id, ...venue } of VENUES) {
  batch.set(doc(db, 'venues', id), venue);
}

await batch.commit();
console.log(`Seeded ${VENUES.length} venues.`);

// The Firestore client keeps a connection open waiting for more work.
process.exit(0);
