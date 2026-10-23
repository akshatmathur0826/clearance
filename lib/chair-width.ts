import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'clearance.chairWidthCm';
let widthCm: number | null = null;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

async function load() {
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw === null ? null : Number(raw);
    widthCm = parsed !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    widthCm = null;
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loaded) void load();
  return () => {
    listeners.delete(listener);
  };
}

function snapshot() {
  return widthCm;
}
export function useChairWidth(): number | null {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export async function saveChairWidth(value: number | null): Promise<void> {
  if (value !== null && (!Number.isFinite(value) || value <= 0 || value > 300)) {
    throw new Error('Enter a valid wheelchair width (1–300 cm).');
  }
  if (value === null) await AsyncStorage.removeItem(KEY);
  else await AsyncStorage.setItem(KEY, String(value));
  widthCm = value;
  emit();
}
