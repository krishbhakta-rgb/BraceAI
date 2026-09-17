import type { BracesProfile, BracesType, Metric, Scores, Sensitivity, Verdict } from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import { toScore } from "../util/math.js";

/** Prompt §4.6 — profile weights by braces type. `unknown` falls back to metal (strictest) per build spec §3.2. */
export const PROFILE_WEIGHTS: Record<BracesType, Scores> = {
  metal: { hard: 1.0, sticky: 1.0, corrosive: 0.9 },
  unknown: { hard: 1.0, sticky: 1.0, corrosive: 0.9 },
  ceramic: { hard: 1.0, sticky: 1.0, corrosive: 1.15 },
  aligners: { hard: 0.6, sticky: 0.7, corrosive: 1.0 },
  retainer: { hard: 0.5, sticky: 0.6, corrosive: 0.8 },
};

/** Prompt §4.6 — a metric is green below `safe`, red at or above `avoid`, amber between. */
export const CUTOFFS: Record<Sensitivity, { safe: number; avoid: number }> = {
  1: { safe: 50, avoid: 80 },
  2: { safe: 40, avoid: 70 },
  3: { safe: 30, avoid: 60 },
};

export function personalize(raw: Scores, profile: BracesProfile): Scores {
  const w = PROFILE_WEIGHTS[profile.braces_type];
  return {
    hard: toScore(raw.hard * w.hard),
    sticky: toScore(raw.sticky * w.sticky),
    corrosive: toScore(raw.corrosive * w.corrosive),
  };
}

/** `Avoid` if any metric ≥ avoid cutoff; else `Safe` if all < safe cutoff; else `Caution`. */
export function verdictOf(personalized: Scores, sensitivity: Sensitivity): Verdict {
  const { safe, avoid } = CUTOFFS[sensitivity];
  const values = METRICS.map((m) => personalized[m]);
  if (values.some((v) => v >= avoid)) return "Avoid";
  if (values.every((v) => v < safe)) return "Safe";
  return "Caution";
}

/** Per-metric colour band for tiles. */
export function metricBand(value: number, sensitivity: Sensitivity): "green" | "amber" | "red" {
  const { safe, avoid } = CUTOFFS[sensitivity];
  if (value >= avoid) return "red";
  if (value < safe) return "green";
  return "amber";
}

/** The metric with the highest personalized score; ties break Hard > Sticky > Corrosive. */
export function summaryDriver(personalized: Scores): Metric {
  let best: Metric = "hard";
  for (const m of METRICS) if (personalized[m] > personalized[best]) best = m;
  return best;
}

/** Analog of Cal AI's Health score: `round(10 − max(personalized) / 10)`. */
export function bracesScore10(personalized: Scores): number {
  const max = Math.max(...METRICS.map((m) => personalized[m]));
  return Math.max(0, Math.min(10, Math.floor(10 - max / 10 + 0.5)));
}
