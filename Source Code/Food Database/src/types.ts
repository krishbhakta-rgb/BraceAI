import type {
  Anchors,
  ComponentRole,
  DishCategory,
  FoodCategory,
  Metric,
  Preparation,
  Rationale,
  Scores,
} from "@braceai/core";

/**
 * A texture archetype: one hand-scored, hand-explained texture class calibrated against the
 * §4.4.1 anchors ("extruded cheese puff", "gummy candy", "fruit puree pouch"). Every record in the
 * database is an archetype plus modifiers, so ~300 of these carry the whole catalog.
 */
export interface Archetype {
  id: string;
  /** Generic display name; also becomes the archetype's canonical generic record unless a generic overrides it. */
  name: string;
  category: FoodCategory;
  preparation: Preparation;
  scores: Scores;
  /** Lowercase noun/adjective phrases that complete "{name}: ___". No subject, no trailing period. */
  rationale: Rationale;
  /** The §4.4.1 anchor food each score was calibrated against (must be in the anchor table). */
  anchors: Anchors;
  /** Upper bounds modifiers can never push past (a drink is never hard). */
  caps?: Partial<Scores>;
  /** Text used to build the CLIP prompt for the archetype's generic record. */
  visual?: string;
  aliases?: string[];
  dish?: DishCategory;
  /** Abstract archetypes (composites) get no canonical generic record of their own. */
  abstract?: boolean;
}

/** A named, reusable adjustment. Applied in order: multiply → add → floor → cap. */
export interface Modifier {
  id: string;
  mult?: Partial<Scores>;
  add?: Partial<Scores>;
  floor?: Partial<Scores>;
  cap?: Partial<Scores>;
  /** Clause appended to the rationale of the metrics this modifier changes. */
  clause: Partial<Record<Metric, string>>;
  /** Auto-applied when a variant name matches (so authors only list variant names). */
  match?: RegExp;
  /** Do not auto-apply when the variant name also matches this (e.g. "almond" but not "almond milk"). */
  unless?: RegExp;
}

export interface Variant {
  name: string;
  /** Override the line's archetype for this variant. */
  archetype?: string;
  /** Explicit modifiers in addition to the auto-matched ones. */
  mods?: string[];
  /** Disable auto-matching for this variant. */
  noAuto?: boolean;
  /** Hard overrides on individual metrics after modifiers. */
  scores?: Partial<Scores>;
  aliases?: string[];
}

/** A commercial product line: brand → line → variants. */
export interface ProductLine {
  brand: string;
  /** Line name used to build record names ("Cheetos Puffs"). Defaults to `brand`. */
  line?: string;
  archetype: string;
  category?: FoodCategory;
  preparation?: Preparation;
  variants: Array<string | Variant>;
  /** Name of the default variant (the one the identifier lands on). Defaults to the first. */
  default?: string;
  /** Line-level aliases, applied to the default variant ("cheetos"). */
  aliases?: string[];
  /** CLIP prompt override for the line's visual class. */
  visual?: string;
  /** Add each bare variant name as an alias ("Big Mac" for "McDonald's Big Mac"). */
  bareVariantAlias?: boolean;
  /** Record name format. `line-variant` → "Lay's Classic"; `variant-only` → "Big Mac". */
  nameFormat?: "line-variant" | "variant-only";
  /**
   * Restaurant menus: each variant is visually its own thing, so each gets its own visual class
   * and its own `product_line` (no sibling chips between a Big Mac and a McFlurry).
   */
  classPerVariant?: boolean;
}

/** A generic (unbranded) food or dish. */
export interface GenericFood {
  name: string;
  archetype: string;
  preparation?: Preparation;
  category?: FoodCategory;
  aliases?: string[];
  mods?: string[];
  scores?: Partial<Scores>;
  /** Extra preparation variants generated with the §4.4.3 modifiers ("carrot": raw + cooked + chopped). */
  preparations?: Preparation[];
  /** Composite: the parts by generic name, with prominence roles. Scores are composed (worst part × prominence). */
  components?: Array<[name: string, role: ComponentRole]>;
  /** CLIP prompt override. */
  visual?: string;
  /** Share the archetype's visual class instead of getting its own. */
  noVisual?: boolean;
  dish?: DishCategory;
}

/** A non-food visual class so the identifier can say "that doesn't look like food". */
export interface NonFoodClass {
  id: string;
  prompts: string[];
}

export interface VisualClass {
  id: string;
  kind: "generic" | "line" | "nonfood";
  prompts: string[];
  /** Record shown when this class wins. Null for non-food. */
  default_record_id: string | null;
  /** All records under this class (variants / preparations), default first. */
  record_ids: string[];
  category: FoodCategory | null;
  dish: DishCategory | null;
  label: string;
  /** Archetype id of the default record; classes in one family pool their probability. */
  family: string | null;
}
