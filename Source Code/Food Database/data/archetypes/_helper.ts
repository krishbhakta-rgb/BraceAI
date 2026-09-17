import type { DishCategory, FoodCategory, Preparation, Scores } from "@braceai/core";
import type { Archetype } from "../../src/types.js";

export interface ArchetypeOpts {
  caps?: Partial<Scores>;
  visual?: string;
  aliases?: string[];
  dish?: DishCategory;
  abstract?: boolean;
}

/**
 * Compact archetype constructor.
 * `scores` / `rationale` / `anchors` are ordered Hard, Sticky, Corrosive.
 * Rationales are lowercase noun/adjective phrases completing "{name}: ___" — no subject, no period.
 * Anchors must be names from the §4.4.1 table (the validator enforces it).
 */
export function A(
  id: string,
  name: string,
  category: FoodCategory,
  preparation: Preparation,
  scores: [hard: number, sticky: number, corrosive: number],
  rationale: [hard: string, sticky: string, corrosive: string],
  anchors: [hard: string, sticky: string, corrosive: string],
  opts: ArchetypeOpts = {},
): Archetype {
  const a: Archetype = {
    id,
    name,
    category,
    preparation,
    scores: { hard: scores[0], sticky: scores[1], corrosive: scores[2] },
    rationale: { hard: rationale[0], sticky: rationale[1], corrosive: rationale[2] },
    anchors: { hard: anchors[0], sticky: anchors[1], corrosive: anchors[2] },
  };
  if (opts.caps) a.caps = opts.caps;
  if (opts.visual) a.visual = opts.visual;
  if (opts.aliases) a.aliases = opts.aliases;
  if (opts.dish) a.dish = opts.dish;
  if (opts.abstract) a.abstract = true;
  return a;
}

/** Common caps. */
export const LIQUID = { hard: 4, sticky: 20 } as const;
export const SPOONABLE = { hard: 10 } as const;
