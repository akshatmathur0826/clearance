/**
 * Writes the seed venues and readings to Firestore: `npm run seed`.
 * Fixed ids make it safe to re-run. It never deletes.
 */
import { initializeApp } from 'firebase/app';
import { doc, getFirestore, writeBatch } from 'firebase/firestore';

import { READINGS, VENUES } from '../constants/demo-data.ts';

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

// A reading for an unknown venue could never be shown, so refuse.
const ids = new Set(VENUES.map((venue) => venue.id));
const stray = READINGS.filter((reading) => !ids.has(reading.venueKey));
if (stray.length) {
  console.error(`Readings for unknown venues: ${stray.map((r) => r.id).join(', ')}`);
  process.exit(1);
}

const db = getFirestore(initializeApp(config));
const batch = writeBatch(db);

for (const { id, ...venue } of VENUES) {
  batch.set(doc(db, 'venues', id), venue);
}
for (const { id, ...reading } of READINGS) {
  batch.set(doc(db, 'measurements', id), reading);
}

await batch.commit();
console.log(`Seeded ${VENUES.length} venues and ${READINGS.length} readings.`);

// The Firestore client otherwise keeps the process alive.
process.exit(0);
