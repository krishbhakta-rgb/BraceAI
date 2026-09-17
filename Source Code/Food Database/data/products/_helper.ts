import type { FoodCategory, Preparation } from "@braceai/core";
import type { ProductLine, Variant } from "../../src/types.js";

export interface LineOpts {
  /** Line name when it differs from the brand ("Lay's" brand, "Baked Lay's" line). */
  line?: string;
  category?: FoodCategory;
  preparation?: Preparation;
  default?: string;
  aliases?: string[];
  visual?: string;
  bareVariantAlias?: boolean;
  nameFormat?: "line-variant" | "variant-only";
  classPerVariant?: boolean;
}

/** Compact product-line constructor. Variants are names (auto-modifiers) or full `Variant` objects. */
export function P(brand: string, archetype: string, variants: Array<string | Variant>, opts: LineOpts = {}): ProductLine {
  const p: ProductLine = { brand, archetype, variants };
  if (opts.line) p.line = opts.line;
  if (opts.category) p.category = opts.category;
  if (opts.preparation) p.preparation = opts.preparation;
  if (opts.default) p.default = opts.default;
  if (opts.aliases) p.aliases = opts.aliases;
  if (opts.visual) p.visual = opts.visual;
  if (opts.bareVariantAlias) p.bareVariantAlias = true;
  if (opts.nameFormat) p.nameFormat = opts.nameFormat;
  if (opts.classPerVariant) p.classPerVariant = true;
  return p;
}

/** A variant with explicit settings. */
export function V(name: string, extra: Omit<Variant, "name">): Variant {
  return { name, ...extra };
}

/**
 * Restaurant menus: records are "Brand Item" ("McDonald's Big Mac") so chains never collide with
 * each other or with generic foods; the bare item name ("Big Mac") is added as a search alias.
 * Each item is its own visual class.
 */
export function MENU(brand: string, archetype: string, variants: Array<string | Variant>, opts: LineOpts = {}): ProductLine {
  return P(brand, archetype, variants, { category: "fast-food", classPerVariant: true, bareVariantAlias: true, ...opts });
}
