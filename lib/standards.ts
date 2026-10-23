/**
 * AS 1428.1 puts the limit for a ramp at 1:14 — one unit of rise for every
 * fourteen of run. Ratios read backwards from most numbers: a larger run is a
 * gentler slope, so 1:20 passes and 1:8 does not.
 */
export const MAX_RAMP_RUN = 14;

export type RampVerdict = {
  ok: boolean;
  /**
   * Plain language, because the think aloud study found a bare ratio carried
   * no meaning: the number was legible, what it implied was not. The standard
   * is named in `detail` as supporting evidence rather than as the headline.
   */
  summary: string;
  detail: string;
};

/** The run from a `1:n` ratio, or null when the text is not one. */
export function rampRun(ratio: string): number | null {
  const match = /^1\s*:\s*(\d+(?:\.\d+)?)/.exec(ratio.trim());
  if (!match) return null;
  const run = Number(match[1]);
  return Number.isFinite(run) && run > 0 ? run : null;
}

/** How a recorded gradient reads to someone deciding whether to travel. */
export function rampVerdict(ratio: string): RampVerdict | null {
  const run = rampRun(ratio);
  if (run === null) return null;

  const ok = run >= MAX_RAMP_RUN;
  return {
    ok,
    summary: ok ? 'Usable by most wheelchairs' : 'Too steep for most wheelchairs',
    detail: `1:${run} · ${ok ? 'within' : 'steeper than'} the 1:${MAX_RAMP_RUN} Australian standard`,
  };
}

/** Width-only fit estimate; does not guarantee overall access or account for turning space. */
export function doorwayFit(
  doorwayWidthCm: number | null | undefined,
  chairWidthCm: number | null | undefined,
): 'fits' | 'too-narrow' | 'unknown' {
  if (
    doorwayWidthCm == null ||
    chairWidthCm == null ||
    !Number.isFinite(doorwayWidthCm) ||
    !Number.isFinite(chairWidthCm) ||
    doorwayWidthCm <= 0 ||
    chairWidthCm <= 0
  )
    return 'unknown';
  return doorwayWidthCm >= chairWidthCm ? 'fits' : 'too-narrow';
}
