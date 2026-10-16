import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';

import { useCalibration, type Vector } from '@/lib/calibration';

/** 10 Hz is plenty for a surface that is not moving, and costs little battery. */
const SAMPLE_MS = 100;
/** Two seconds of samples, matching the "hold it still" instruction on screen. */
const WINDOW = 20;
/**
 * How tightly the window has to agree before we call the reading settled.
 *
 * ponytail: a fixed threshold. A phone resting on concrete settles well inside
 * this; widen it if readings on a real ramp never stop wobbling.
 */
const STABLE_SPREAD_DEG = 0.8;

/** Straight up, in device axes: what the phone reads lying on a level surface. */
const SCREEN_NORMAL: Vector = { x: 0, y: 0, z: 1 };

export type RampReading = {
  /** `null` while we are still asking the device. */
  available: boolean | null;
  /** Slope in degrees: from the zeroed surface if one was set, else from level. */
  degrees: number | null;
  /** The same slope as a `1:n` ratio, which is how gradients are quoted. */
  ratio: string | null;
  stable: boolean;
  /** Whether this phone's flat-surface offset has been measured. */
  calibrated: boolean;
};

/** Angle between two directions, in degrees. */
export function angleBetween(a: Vector, b: Vector): number {
  const magnitudes = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z);
  if (magnitudes === 0) return 0;
  const cosine = (a.x * b.x + a.y * b.y + a.z * b.z) / magnitudes;
  // Rounding can push this a hair outside [-1, 1], which would give NaN.
  return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
}

/**
 * Tilt of the phone's screen away from horizontal.
 *
 * Gravity is reported in device axes, so lying flat it is all on z; tilting
 * moves it into x and y. Taking the absolute z reads the same face up or down.
 */
export function tiltDegrees(g: Vector): number {
  return angleBetween({ x: g.x, y: g.y, z: Math.abs(g.z) }, SCREEN_NORMAL);
}

/**
 * Slope as the `1:n` ratio used for ramps: a rise of 1 over a run of n.
 *
 * Anything flatter than 1:100 is reported as level — past that the ratio grows
 * without bound and the number stops meaning anything.
 */
export function formatRatio(degrees: number): string {
  const run = 1 / Math.tan((degrees * Math.PI) / 180);
  if (!Number.isFinite(run) || run > 100) return 'Level';
  return `1:${Math.round(run)}`;
}

/**
 * Reads the slope the phone is resting on, while `active` is true.
 *
 * If the handset has been calibrated, the slope is measured away from the
 * orientation it reports on a flat surface rather than away from true
 * horizontal, which cancels the camera bump and any bias in the sensor. See
 * `lib/calibration.ts`.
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

      // Average the vectors rather than the angles, so a wobble in one axis
      // cannot swing the result the way averaging bare angles would.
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

      // Hold the reading once it settles rather than following the phone. A
      // nudge while reaching for the button would otherwise unsettle it and
      // take the button away. `runId` starts a fresh reading.
      if (settled) subscription?.remove();
    };

    // isAvailableAsync is not the last word: a desktop browser reports a
    // sensor because it defines DeviceMotionEvent, then has no listener to
    // give. Treat a refusal here the same as no sensor rather than crashing.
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

/**
 * Averages a short burst of samples, for one-off reads such as calibration.
 *
 * The measurement screen streams through `useRampGradient`; this is for the
 * single reading taken when the user calibrates the handset.
 */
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
