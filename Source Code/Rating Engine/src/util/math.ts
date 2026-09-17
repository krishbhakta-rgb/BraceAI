/** Round half away from zero — the rounding the golden set was computed with (never banker's rounding). */
export function roundHalfAway(x: number): number {
  return Math.sign(x) * Math.floor(Math.abs(x) + 0.5);
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/** Clamp to a valid 0–100 integer score. */
export function toScore(x: number): number {
  return clamp(roundHalfAway(x), 0, 100);
}
