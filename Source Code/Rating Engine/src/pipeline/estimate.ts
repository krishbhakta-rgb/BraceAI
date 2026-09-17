import type { Metric, Preparation, Scores } from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import type { Anchors, Rationale } from "../contracts/foodRecord.js";
import type { FoodRepository } from "../db/repository.js";
import { tokens } from "../db/normalize.js";
import { bandOf } from "../rubric/anchors.js";
import { toScore } from "../util/math.js";
import { applyMultipliers, findPreparationModifier } from "./modifiers.js";

/**
 * Deterministic replacement for the prompt's model-backed `agentEstimateTexture()` (Deviation D3).
 * Used only when Stage 3 misses. Blends (a) the nearest known records by name similarity and
 * (b) keyword rules over the name, preparation and visual cues, all calibrated to §4.4.1.
 */

interface KeywordRule {
  /** Matched against normalized name tokens and visual cues joined by spaces. */
  pattern: RegExp;
  /** Floor values: the metric is at least this. */
  hard?: number;
  sticky?: number;
  corrosive?: number;
  /** Ceiling values: the metric is at most this (softness words). */
  capHard?: number;
  capSticky?: number;
  capCorrosive?: number;
  label: string;
}

export const KEYWORD_RULES: readonly KeywordRule[] = [
  // hard
  { pattern: /\b(nut|almond|walnut|pecan|hazelnut|cashew|pistachio|peanut)\b/, hard: 88, label: "whole nuts" },
  { pattern: /\b(hard candy|jawbreaker|lollipop|jolly rancher|butterscotch|ice cube|ice)\b/, hard: 92, label: "hard candy / ice" },
  { pattern: /\b(corn nut|pork rind|brittle|biscotti)\b/, hard: 90, label: "very hard snack" },
  { pattern: /\b(crunchy|crispy|crisp|crunch)\b/, hard: 62, label: "crunchy" },
  { pattern: /\b(chip|tortilla chip|cracker|pretzel|granola|toast|bagel|crust|crouton)\b/, hard: 60, label: "crunchy snack" },
  { pattern: /\b(popcorn|kernel)\b/, hard: 75, label: "popcorn" },
  { pattern: /\b(raw|whole|carrot|celery|apple)\b/, hard: 72, label: "raw whole produce" },
  { pattern: /\b(steak|jerky|rib|wing|bone)\b/, hard: 55, label: "chewy meat" },
  { pattern: /\b(cereal|dry cereal)\b/, hard: 58, label: "dry cereal" },
  // sticky
  { pattern: /\b(gum|taffy|gummy|gummies|jelly bean|starburst|skittle|laffy|airhead|hi chew|mochi)\b/, sticky: 92, label: "gummy / taffy" },
  { pattern: /\b(caramel|toffee|licorice|fruit leather|fruit roll|chewy)\b/, sticky: 78, label: "caramel / chewy" },
  { pattern: /\b(fruit snack|marshmallow|nougat|dried fruit|raisin|date)\b/, sticky: 62, label: "chewy sweet" },
  { pattern: /\b(peanut butter|nut butter|syrup|honey|sticky|glossy|glaze|frosting)\b/, sticky: 50, label: "sticky coating" },
  { pattern: /\b(melted cheese|cheese pull|jam|jelly|oatmeal)\b/, sticky: 40, label: "clinging" },
  // corrosive
  { pattern: /\b(sour|warhead|citric|lemon|lime|vinegar)\b/, corrosive: 82, label: "sour / acidic" },
  { pattern: /\b(soda|cola|energy drink|lemonade|sports drink|gatorade|powerade)\b/, corrosive: 76, label: "acidic drink" },
  { pattern: /\b(orange|grapefruit|pineapple|pickle|tomato sauce|salsa|ketchup|juice|wine|kombucha)\b/, corrosive: 58, label: "acidic food" },
  { pattern: /\b(candy|sweet|sugar|chocolate|cookie|donut|doughnut|frosted|glazed|dessert)\b/, corrosive: 45, label: "sugary" },
  { pattern: /\b(coffee|tea|curry|turmeric|blueberry|beet|balsamic|soy)\b/, corrosive: 40, label: "staining" },
  // caps (softness)
  { pattern: /\b(soup|broth|smoothie|shake|milkshake|yogurt|pudding|puree|pureed|applesauce|custard|mousse)\b/, capHard: 8, capSticky: 30, label: "soft / spoonable" },
  { pattern: /\b(drink|juice|soda|water|milk|latte|coffee|tea|beverage)\b/, capHard: 4, capSticky: 12, label: "liquid" },
  { pattern: /\b(soft|fluffy|tender|mashed|steamed|boiled|scrambled)\b/, capHard: 25, label: "soft" },
  { pattern: /\b(pasta|noodle|rice|bread|pancake|waffle|muffin|cake|banana)\b/, capHard: 30, label: "soft carb" },
];

export interface EstimateInput {
  name: string;
  preparation: Preparation;
  visual_cues: readonly string[];
}

export interface Estimate {
  scores: Scores;
  rationale: Rationale;
  anchors: Anchors;
  confidence: number;
  /** Names of the records the estimate borrowed from, if any. */
  neighbours: string[];
  /** Keyword rules that fired, if any. */
  keywords: string[];
}

const BASELINE: Scores = { hard: 35, sticky: 25, corrosive: 25 };

function keywordScores(input: EstimateInput): { scores: Partial<Scores>; caps: Partial<Scores>; labels: string[] } {
  const text = [...tokens(input.name), ...input.visual_cues.flatMap((c) => tokens(c)), input.preparation].join(" ");
  const scores: Partial<Scores> = {};
  const caps: Partial<Scores> = {};
  const labels: string[] = [];
  for (const rule of KEYWORD_RULES) {
    if (!rule.pattern.test(text)) continue;
    labels.push(rule.label);
    for (const m of METRICS) {
      const floor = rule[m];
      if (floor !== undefined) scores[m] = Math.max(scores[m] ?? 0, floor);
      const capKey = `cap${m[0]!.toUpperCase()}${m.slice(1)}` as "capHard" | "capSticky" | "capCorrosive";
      const cap = rule[capKey];
      if (cap !== undefined) caps[m] = Math.min(caps[m] ?? 100, cap);
    }
  }
  return { scores, caps, labels };
}

export function estimateTexture(input: EstimateInput, repo: FoodRepository): Estimate {
  const hits = repo.search(input.name, { limit: 5, minSimilarity: 0.5, preparation: input.preparation });
  const kw = keywordScores(input);
  const hasKw = Object.keys(kw.scores).length > 0 || Object.keys(kw.caps).length > 0;

  let nn: Scores | undefined;
  const neighbours: string[] = [];
  if (hits.length) {
    let wsum = 0;
    const acc = { hard: 0, sticky: 0, corrosive: 0 };
    for (const h of hits) {
      let s = h.record.scores;
      const mod = findPreparationModifier(h.record.preparation, input.preparation);
      if (mod) s = applyMultipliers(s, mod.multipliers);
      const w = h.score * h.score;
      for (const m of METRICS) acc[m] += s[m] * w;
      wsum += w;
      neighbours.push(h.record.name);
    }
    nn = { hard: acc.hard / wsum, sticky: acc.sticky / wsum, corrosive: acc.corrosive / wsum };
  }

  const out = { hard: 0, sticky: 0, corrosive: 0 };
  for (const m of METRICS) {
    const k = kw.scores[m];
    let v: number;
    if (nn && k !== undefined) v = nn[m] * 0.6 + k * 0.4;
    else if (nn) v = nn[m];
    else if (k !== undefined) v = k;
    else v = BASELINE[m];
    const cap = kw.caps[m];
    if (cap !== undefined) v = Math.min(v, cap);
    out[m] = toScore(v);
  }

  const topSim = hits[0]?.score ?? 0;
  const confidence = nn && topSim >= 0.7 ? 0.6 : nn ? 0.45 : hasKw ? 0.35 : 0.2;

  const basis =
    neighbours.length && kw.labels.length
      ? `estimated from similar foods (${neighbours.slice(0, 2).join(", ")}) and the description (${kw.labels.slice(0, 2).join(", ")})`
      : neighbours.length
        ? `estimated from similar foods (${neighbours.slice(0, 3).join(", ")})`
        : kw.labels.length
          ? `estimated from the description (${kw.labels.slice(0, 3).join(", ")})`
          : "estimated — BraceAI has not seen this food before";
  const rationale: Rationale = { hard: basis, sticky: basis, corrosive: basis };
  const anchors = {} as Anchors;
  for (const m of METRICS) anchors[m] = bandOf(m, out[m]).anchors[0]!;
  return { scores: out, rationale, anchors, confidence, neighbours, keywords: kw.labels };
}
