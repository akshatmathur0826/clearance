import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Vector = { x: number; y: number; z: number };

/**
 * The orientation this phone reports while lying on a flat surface.
 *
 * Phones do not sit flat — a camera bump lifts one end by a degree or two,
 * which is a large error when a compliant ramp is only about four degrees.
 * That offset belongs to the handset, not to the place being measured, so it
 * is captured once and kept on the device. It is deliberately not synced:
 * one phone's bump must never be applied to anyone else's readings.
 */
const KEY = 'clearance.calibration';

let reference: Vector | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function load() {
  loaded = true;
  try {
    const stored = await AsyncStorage.getItem(KEY);
    reference = stored ? (JSON.parse(stored) as Vector) : null;
  } catch {
    // A device that cannot read storage simply measures uncalibrated.
    reference = null;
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

export function getCalibration(): Vector | null {
  return reference;
}

export async function setCalibration(value: Vector) {
  reference = value;
  emit();
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Kept for this session even if it could not be persisted.
  }
}

export async function clearCalibration() {
  reference = null;
  emit();
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Already cleared in memory, which is what the reading uses.
  }
}

/** The stored calibration, re-rendering callers when it changes. */
export function useCalibration(): Vector | null {
  return useSyncExternalStore(subscribe, getCalibration, getCalibration);
}
