import type { Metric, Preparation, Scores } from "../contracts/common.js";
import { toScore } from "../util/math.js";

/** Multiplicative modifier on the three raw scores. Results are clamped to 0–100. */
export interface ScoreMultipliers {
  hard: number;
  sticky: number;
  corrosive: number;
}

export interface PreparationModifier {
  id: string;
  /** Base preparations this transition may start from; `"any"` = all of them. */
  from: readonly Preparation[] | "any";
  to: Preparation;
  multipliers: ScoreMultipliers;
  /** Clause appended to the base rationale for the metrics it changes. */
  clause: Partial<Record<Metric, string>>;
}

/**
 * Prompt §4.4.3 — applied when a base record exists but the requested preparation variant does not.
 * "with sticky topping" is not here: toppings are modelled as components (Stage 5), never as a modifier.
 */
export const PREPARATION_MODIFIERS: readonly PreparationModifier[] = [
  {
    id: "prep:cooked",
    from: ["raw"],
    to: "cooked",
    multipliers: { hard: 0.45, sticky: 1.0, corrosive: 1.0 },
    clause: { hard: "cooking softens it" },
  },
  {
    id: "prep:baked",
    from: ["raw"],
    to: "baked",
    multipliers: { hard: 0.65, sticky: 1.0, corrosive: 1.05 },
    clause: { hard: "roasting softens it while leaving some firmness", corrosive: "roasting concentrates sugars slightly" },
  },
  {
    id: "prep:fried",
    from: "any",
    to: "fried",
    multipliers: { hard: 1.3, sticky: 0.9, corrosive: 1.0 },
    clause: { hard: "frying makes it crisp and harder to bite", sticky: "a crisp surface clings less" },
  },
  {
    id: "prep:frozen",
    from: "any",
    to: "frozen",
    multipliers: { hard: 1.6, sticky: 0.8, corrosive: 1.0 },
    clause: { hard: "frozen solid it needs real bite force", sticky: "frozen surfaces cling less" },
  },
  {
    id: "prep:melted",
    from: "any",
    to: "melted",
    multipliers: { hard: 0.3, sticky: 1.4, corrosive: 1.0 },
    clause: { hard: "melted, it needs almost no bite force", sticky: "melted, it coats wires and brackets" },
  },
  {
    id: "prep:dried",
    from: "any",
    to: "dried",
    multipliers: { hard: 1.2, sticky: 1.5, corrosive: 1.1 },
    clause: { hard: "drying makes it firmer and chewier", sticky: "drying concentrates sugars into a chewy, clinging texture", corrosive: "drying concentrates the sugars" },
  },
  {
    id: "prep:chopped",
    from: "any",
    to: "chopped",
    multipliers: { hard: 0.6, sticky: 1.0, corrosive: 1.0 },
    clause: { hard: "small pieces need far less bite force than a whole piece" },
  },
  {
    id: "prep:pureed",
    from: "any",
    to: "pureed",
    multipliers: { hard: 0.15, sticky: 0.9, corrosive: 1.0 },
    clause: { hard: "pureed, there is nothing to bite", sticky: "a smooth puree clings less than pieces" },
  },
];

export function findPreparationModifier(from: Preparation, to: Preparation): PreparationModifier | undefined {
  if (from === to) return undefined;
  return PREPARATION_MODIFIERS.find((m) => m.to === to && (m.from === "any" || m.from.includes(from)));
}

export function applyMultipliers(scores: Scores, m: ScoreMultipliers): Scores {
  return {
    hard: toScore(scores.hard * m.hard),
    sticky: toScore(scores.sticky * m.sticky),
    corrosive: toScore(scores.corrosive * m.corrosive),
  };
}
