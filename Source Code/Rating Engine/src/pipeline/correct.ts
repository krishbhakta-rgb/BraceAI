import type { BracesProfile, Metric, Scores } from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import type { FoodRecord } from "../contracts/foodRecord.js";
import type { ScanResult } from "../contracts/scan.js";
import { METRIC_LABEL } from "./explain.js";
import { bracesScore10, summaryDriver, verdictOf } from "./personalize.js";
import { toScore } from "../util/math.js";

/**
 * `onRatingOverride` (build spec §6.6): the user dragged a score. The result is re-verdicted with
 * their numbers and the affected lines are marked as a correction; nothing in the database changes.
 */
export function applyUserOverrides(result: ScanResult, overrides: Partial<Scores>, profile: BracesProfile): ScanResult {
  const scores = { ...result.scores };
  const explanations = { ...result.explanations };
  const touched: Metric[] = [];
  for (const m of METRICS) {
    const v = overrides[m];
    if (v === undefined || v === result.scores[m]) continue;
    scores[m] = toScore(v);
    touched.push(m);
    explanations[m] = `${METRIC_LABEL[m]} ${scores[m]} — your correction.`;
  }
  if (touched.length === 0) return result;
  const verdict = verdictOf(scores, profile.sensitivity);
  const driver = summaryDriver(scores);
  return {
    ...result,
    scores,
    verdict,
    summary_driver: driver,
    braces_score_10: bracesScore10(scores),
    explanations: { ...explanations, summary: verdict === "Safe" ? "Safe with your corrections." : `${verdict} — based on your corrections.` },
    components: result.components.map((c) => (result.components.length === 1 ? { ...c, scores, verdict, scoring_source: "user-override" as const } : c)),
  };
}

/** Bounded learning step for `agentLearnFromCorrection` (prompt §4.4.5). */
export const MAX_CORRECTION_STEP = 10;

/**
 * Nudge a provisional record's raw scores toward a user's corrected values by at most
 * `MAX_CORRECTION_STEP` per metric, weighted by the user's reliability (0–1). Curated records are
 * returned untouched — they only change through the review tool.
 */
export function learnFromCorrection(record: FoodRecord, corrected: Partial<Scores>, reliability = 1, now = new Date().toISOString()): FoodRecord {
  if (record.status !== "provisional") return record;
  const scores = { ...record.scores };
  let changed = false;
  for (const m of METRICS) {
    const target = corrected[m];
    if (target === undefined) continue;
    const delta = Math.max(-MAX_CORRECTION_STEP, Math.min(MAX_CORRECTION_STEP, (target - scores[m]) * Math.max(0, Math.min(1, reliability))));
    const next = toScore(scores[m] + delta);
    if (next !== scores[m]) {
      scores[m] = next;
      changed = true;
    }
  }
  if (!changed) return record;
  return {
    ...record,
    scores,
    evidence: { ...record.evidence, source: "correction" },
    review: { ...record.review, version: record.review.version + 1 },
    updated_at: now,
  };
}
