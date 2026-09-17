import type { Metric } from "../contracts/common.js";

/** One row of a §4.4.1 anchor table. */
export interface AnchorBand {
  min: number;
  max: number;
  anchors: readonly string[];
}

/**
 * Prompt §4.4.1 — the scoring rubric every score in the database is calibrated against.
 * Seeding, review and the miss-path estimator all use exactly this table.
 */
export const ANCHOR_TABLE: Record<Metric, readonly AnchorBand[]> = {
  hard: [
    { min: 0, max: 10, anchors: ["yogurt", "pudding", "mashed potato", "soup", "smoothie", "soft-serve ice cream"] },
    { min: 11, max: 25, anchors: ["banana", "pancakes", "scrambled eggs", "soft bread", "pasta", "rice", "cooked fish"] },
    { min: 26, max: 40, anchors: ["soft-cooked vegetables", "soft cheese", "deli meat", "cake", "soft tortilla", "boneless chicken"] },
    { min: 41, max: 55, anchors: ["sandwich with crust", "soft-crust pizza", "cooked steak", "soft pretzel", "thin apple slices", "cereal in milk"] },
    { min: 56, max: 70, anchors: ["crusty bread", "thin-crust pizza", "granola", "tortilla chips", "dry cereal", "corn kernels cut off the cob"] },
    { min: 71, max: 85, anchors: ["raw carrot", "raw celery", "whole apple", "popcorn", "bagel", "corn on the cob", "hard pretzels"] },
    { min: 86, max: 100, anchors: ["whole almonds", "hard candy", "ice cubes", "jawbreakers", "corn nuts", "pork rinds", "bones", "unpopped kernels"] },
  ],
  sticky: [
    { min: 0, max: 10, anchors: ["water", "plain rice", "lettuce", "apple slices", "grilled chicken", "most vegetables"] },
    { min: 11, max: 25, anchors: ["bread", "pasta", "cheese", "banana", "yogurt", "cake", "plain pancakes"] },
    { min: 26, max: 40, anchors: ["thin peanut butter", "honey drizzle", "soft cookies", "oatmeal", "jam"] },
    { min: 41, max: 55, anchors: ["melted cheese", "maple syrup on food", "soft marshmallow", "raisins", "dried mango"] },
    { min: 56, max: 70, anchors: ["thick peanut butter", "fruit snacks", "soft caramel sauce", "chewy granola bar", "sticky rice"] },
    { min: 71, max: 85, anchors: ["caramel", "soft toffee", "licorice", "chewy candy", "fruit leather", "mochi"] },
    { min: 86, max: 100, anchors: ["gum", "taffy", "hard caramel", "gummy bears", "starburst-type candy", "jelly beans"] },
  ],
  corrosive: [
    { min: 0, max: 10, anchors: ["water", "milk", "plain rice", "eggs", "chicken", "bread"] },
    { min: 11, max: 25, anchors: ["banana", "cheese", "oatmeal", "most cooked vegetables", "unsweetened tea"] },
    { min: 26, max: 40, anchors: ["coffee", "pancakes with syrup", "apple", "strawberries", "sweet cereal"] },
    { min: 41, max: 55, anchors: ["orange", "grapes", "blueberries", "ketchup", "sweet yogurt", "chocolate"] },
    { min: 56, max: 70, anchors: ["orange juice", "pickles", "tomato sauce", "balsamic dressing", "sweetened iced tea", "red wine"] },
    { min: 71, max: 85, anchors: ["regular soda", "lemonade", "energy drinks", "mild sour candy", "vinegar hot sauce", "turmeric curry"] },
    { min: 86, max: 100, anchors: ["straight lemon juice", "extreme sour candy", "sports drink with citrus", "undiluted vinegar"] },
  ],
};

const normalizeAnchor = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The band a score falls into. */
export function bandOf(metric: Metric, score: number): AnchorBand {
  const bands = ANCHOR_TABLE[metric];
  for (const b of bands) if (score >= b.min && score <= b.max) return b;
  return score < 0 ? bands[0]! : bands[bands.length - 1]!;
}

/** The band an anchor food name belongs to, or undefined if it is not in the table. */
export function bandOfAnchor(metric: Metric, anchor: string): AnchorBand | undefined {
  const key = normalizeAnchor(anchor);
  return ANCHOR_TABLE[metric].find((b) => b.anchors.some((a) => normalizeAnchor(a) === key));
}

/** Midpoint of the anchor's band — the value "nearest anchor within ±15" is measured against. */
export function anchorMidpoint(metric: Metric, anchor: string): number | undefined {
  const band = bandOfAnchor(metric, anchor);
  return band ? Math.round((band.min + band.max) / 2) : undefined;
}

/** Prompt §4.4.4 sanity gate: the assigned score must sit within ±tolerance of its anchor's band midpoint. */
export function isScoreNearAnchor(metric: Metric, score: number, anchor: string, tolerance = 15): boolean {
  const mid = anchorMidpoint(metric, anchor);
  if (mid === undefined) return false;
  return Math.abs(score - mid) <= tolerance;
}

/** Every anchor food name for a metric, flattened. */
export function allAnchors(metric: Metric): string[] {
  return ANCHOR_TABLE[metric].flatMap((b) => [...b.anchors]);
}
