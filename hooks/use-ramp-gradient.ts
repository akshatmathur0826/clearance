import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';

import { useCalibration, type Vector } from '@/lib/calibration';

const SAMPLE_MS = 100;
/** Two seconds of samples, matching the on-screen instruction. */
const WINDOW = 20;
/** Spread of angles within the window below which the reading counts as settled. */
const STABLE_SPREAD_DEG = 0.8;

/** Straight up in device axes: the phone lying level. */
const SCREEN_NORMAL: Vector = { x: 0, y: 0, z: 1 };

export type RampReading = {
  /** `null` until the device has answered. */
  available: boolean | null;
  degrees: number | null;
  ratio: string | null;
  stable: boolean;
  calibrated: boolean;
};

/** Angle between two directions, in degrees. */
export function angleBetween(a: Vector, b: Vector): number {
  const magnitudes = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z);
  if (magnitudes === 0) return 0;
  const cosine = (a.x * b.x + a.y * b.y + a.z * b.z) / magnitudes;
  // Rounding can push this just outside [-1, 1], which would give NaN.
  return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
}

/** Tilt of the screen from horizontal; the absolute z reads the same face up or down. */
export function tiltDegrees(g: Vector): number {
  return angleBetween({ x: g.x, y: g.y, z: Math.abs(g.z) }, SCREEN_NORMAL);
}

/** Slope as a `1:n` ratio. Flatter than 1:100 reads as level. */
export function formatRatio(degrees: number): string {
  const run = 1 / Math.tan((degrees * Math.PI) / 180);
  if (!Number.isFinite(run) || run > 100) return 'Level';
  return `1:${Math.round(run)}`;
}

/**
 * Reads the slope the phone rests on while `active`. A calibrated phone is
 * measured from its own flat reading, which cancels the camera bump.
 */
export function useRampGradient(active: boolean, runId = 0): RampReading {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [reading, setReading] = useState<{ degrees: number; stable: boolean } | null>(null);
  const reference = useCalibration();
  const samples = useRef<Vector[]>([]);

  useEffect(() => {
    let cancelled = false;
    Accelerometer.isAvailableAsync().then((ok) => {
      if (!cancelled) setAvailable(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!active) {
      samples.current = [];
      setReading(null);
      return;
    }

    let subscription: { remove: () => void } | null = null;
    const onSample = ({ x, y, z }: Vector) => {
      const window = [...samples.current, { x, y, z }].slice(-WINDOW);
      samples.current = window;

      // Average the vectors, not the angles, so a wobble in one axis cannot swing it.
      const mean = window.reduce(
        (total, sample) => ({
          x: total.x + sample.x / window.length,
          y: total.y + sample.y / window.length,
          z: total.z + sample.z / window.length,
        }),
        { x: 0, y: 0, z: 0 },
      );
      const angleOf = (g: Vector) => (reference ? angleBetween(g, reference) : tiltDegrees(g));
      const angles = window.map(angleOf);

      const settled =
        window.length === WINDOW && Math.max(...angles) - Math.min(...angles) < STABLE_SPREAD_DEG;

      setReading({ degrees: angleOf(mean), stable: settled });

      // Hold a settled reading, so reaching for the button cannot unsettle it.
      // `runId` starts a fresh one.
      if (settled) subscription?.remove();
    };

    // A desktop browser reports a sensor it cannot deliver; treat that as none.
    try {
      Accelerometer.setUpdateInterval(SAMPLE_MS);
      subscription = Accelerometer.addListener(onSample);
    } catch {
      setAvailable(false);
      return;
    }

    return () => subscription?.remove();
  }, [active, reference, runId]);

  return {
    available,
    degrees: reading?.degrees ?? null,
    ratio: reading ? formatRatio(reading.degrees) : null,
    stable: reading?.stable ?? false,
    calibrated: reference !== null,
  };
}

/** Averages a short burst of samples, for calibration. */
export function readGravity(durationMs = 1500): Promise<Vector> {
  return new Promise((resolve) => {
    const collected: Vector[] = [];
    Accelerometer.setUpdateInterval(SAMPLE_MS);
    const subscription = Accelerometer.addListener(({ x, y, z }) => collected.push({ x, y, z }));

    setTimeout(() => {
      subscription.remove();
      const count = collected.length || 1;
      resolve(
        collected.reduce(
          (total, sample) => ({
            x: total.x + sample.x / count,
            y: total.y + sample.y / count,
            z: total.z + sample.z / count,
          }),
          { x: 0, y: 0, z: 0 },
        ),
      );
    }, durationMs);
  });
}
