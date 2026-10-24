import { storedValue } from '@/lib/stored-value';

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
const calibration = storedValue<Vector>('clearance.calibration', (stored) => {
  const v = stored as Partial<Vector> | null;
  return v && [v.x, v.y, v.z].every((n) => typeof n === 'number') ? (v as Vector) : null;
});

/** The stored calibration, re-rendering callers when it changes. */
export const useCalibration = calibration.useValue;

export const setCalibration = (value: Vector) => calibration.set(value);

export const clearCalibration = () => calibration.set(null);
