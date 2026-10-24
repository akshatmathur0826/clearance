import { storedValue } from '@/lib/stored-value';

/** The user's wheelchair width in cm, kept on this phone. Doorways are judged against it. */
const width = storedValue<number>('clearance.chairWidthCm', (stored) =>
  typeof stored === 'number' && Number.isFinite(stored) && stored > 0 ? stored : null,
);

export const useChairWidth = width.useValue;

export async function saveChairWidth(value: number | null): Promise<void> {
  if (value !== null && (!Number.isFinite(value) || value <= 0 || value > 300)) {
    throw new Error('Enter a valid wheelchair width (1–300 cm).');
  }
  await width.set(value);
}
