import type { ComponentRole, DishCategory, FoodCategory, Preparation, Scores } from "@braceai/core";
import type { GenericFood } from "../../src/types.js";

export interface GenericOpts {
  prep?: Preparation;
  /** Extra preparation variants generated with the §4.4.3 modifiers. */
  preps?: Preparation[];
  category?: FoodCategory;
  aliases?: string[];
  mods?: string[];
  scores?: Partial<Scores>;
  visual?: string;
  noVisual?: boolean;
  dish?: DishCategory;
}

/** Compact generic-food constructor. */
export function G(name: string, archetype: string, opts: GenericOpts = {}): GenericFood {
  const g: GenericFood = { name, archetype };
  if (opts.prep) g.preparation = opts.prep;
  if (opts.preps) g.preparations = opts.preps;
  if (opts.category) g.category = opts.category;
  if (opts.aliases) g.aliases = opts.aliases;
  if (opts.mods) g.mods = opts.mods;
  if (opts.scores) g.scores = opts.scores;
  if (opts.visual) g.visual = opts.visual;
  if (opts.noVisual) g.noVisual = true;
  if (opts.dish) g.dish = opts.dish;
  return g;
}

/** Composite constructor: parts are generic names with prominence roles. */
export function C(
  name: string,
  archetype: string,
  parts: Array<[name: string, role: ComponentRole]>,
  opts: Omit<GenericOpts, "preps" | "scores" | "mods"> = {},
): GenericFood {
  const g = G(name, archetype, opts);
  g.components = parts;
  return g;
}
