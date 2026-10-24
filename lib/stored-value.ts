import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * One value kept on this phone, read from storage the first time a screen
 * uses it and shared by every screen after that. A value that fails to load
 * or parse reads as null.
 */
export function storedValue<T>(key: string, parse: (stored: unknown) => T | null) {
  let value: T | null = null;
  let loaded = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  async function load() {
    loaded = true;
    try {
      const stored = await AsyncStorage.getItem(key);
      value = stored === null ? null : parse(JSON.parse(stored));
    } catch {
      value = null;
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

  const get = () => value;

  return {
    /** The current value, re-rendering the caller when it changes. */
    useValue: () => useSyncExternalStore(subscribe, get, get),
    /** Updates every screen at once; kept for this session even if storage fails. */
    async set(next: T | null) {
      value = next;
      emit();
      try {
        if (next === null) await AsyncStorage.removeItem(key);
        else await AsyncStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Already updated in memory, which is what the screens read.
      }
    },
  };
}
