import { z } from "zod";

/** The three 0–100 metrics every food is scored on. Order matters: it is the tie-break order (Hard > Sticky > Corrosive). */
export const METRICS = ["hard", "sticky", "corrosive"] as const;
export type Metric = (typeof METRICS)[number];

export const ScoreSchema = z.number().int().min(0).max(100);

export const ScoresSchema = z.object({
  hard: ScoreSchema,
  sticky: ScoreSchema,
  corrosive: ScoreSchema,
});
export type Scores = z.infer<typeof ScoresSchema>;

export const VERDICTS = ["Safe", "Caution", "Avoid"] as const;
export const VerdictSchema = z.enum(VERDICTS);
export type Verdict = z.infer<typeof VerdictSchema>;

export const BRACES_TYPES = ["metal", "ceramic", "aligners", "retainer", "unknown"] as const;
export const BracesTypeSchema = z.enum(BRACES_TYPES);
export type BracesType = z.infer<typeof BracesTypeSchema>;

/** 1 = Relaxed · 2 = Balanced (default) · 3 = Very Careful */
export const SensitivitySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type Sensitivity = z.infer<typeof SensitivitySchema>;

export const BracesProfileSchema = z.object({
  braces_type: BracesTypeSchema,
  sensitivity: SensitivitySchema,
});
export type BracesProfile = z.infer<typeof BracesProfileSchema>;

export const DEFAULT_PROFILE: BracesProfile = { braces_type: "metal", sensitivity: 2 };

/**
 * How the food was prepared. Hardness of a carrot depends on whether it is raw or cooked,
 * so this is part of a record's identity (`carrot|raw` ≠ `carrot|cooked`).
 * `none` = not applicable (a packaged product, a drink, a condiment).
 */
export const PREPARATIONS = [
  "none",
  "raw",
  "cooked",
  "baked",
  "fried",
  "frozen",
  "melted",
  "dried",
  "chopped",
  "pureed",
] as const;
export const PreparationSchema = z.enum(PREPARATIONS);
export type Preparation = z.infer<typeof PreparationSchema>;

export const COMPONENT_ROLES = ["main", "secondary", "garnish"] as const;
export const ComponentRoleSchema = z.enum(COMPONENT_ROLES);
export type ComponentRole = z.infer<typeof ComponentRoleSchema>;

/** Coarse dish category used on the results card chip and by the identifier. */
export const DISH_CATEGORIES = ["meal", "snack", "drink", "dessert"] as const;
export const DishCategorySchema = z.enum(DISH_CATEGORIES);
export type DishCategory = z.infer<typeof DishCategorySchema>;

/**
 * Fine-grained record category. Used for review filtering and for "Find a safe swap"
 * (swaps come from the same category). Keep this list closed; add deliberately.
 */
export const FOOD_CATEGORIES = [
  "chips",
  "crackers",
  "cookies",
  "candy",
  "chocolate",
  "gum-mints",
  "cereal",
  "bars",
  "fruit-snacks",
  "nuts-seeds",
  "popcorn",
  "pretzels",
  "jerky",
  "drinks",
  "coffee-tea",
  "dairy",
  "frozen-treats",
  "fruit",
  "vegetables",
  "grains-pasta",
  "bread-bakery",
  "breakfast",
  "protein",
  "meals",
  "fast-food",
  "pizza",
  "mexican",
  "asian",
  "sandwiches",
  "soups-salads",
  "condiments",
  "spreads",
  "desserts",
  "baby-kids",
  "other",
] as const;
export const FoodCategorySchema = z.enum(FOOD_CATEGORIES);
export type FoodCategory = z.infer<typeof FoodCategorySchema>;

/** Which coarse dish category a record category rolls up to. */
export const DISH_CATEGORY_OF: Record<FoodCategory, DishCategory> = {
  chips: "snack",
  crackers: "snack",
  cookies: "dessert",
  candy: "dessert",
  chocolate: "dessert",
  "gum-mints": "snack",
  cereal: "meal",
  bars: "snack",
  "fruit-snacks": "snack",
  "nuts-seeds": "snack",
  popcorn: "snack",
  pretzels: "snack",
  jerky: "snack",
  drinks: "drink",
  "coffee-tea": "drink",
  dairy: "snack",
  "frozen-treats": "dessert",
  fruit: "snack",
  vegetables: "meal",
  "grains-pasta": "meal",
  "bread-bakery": "meal",
  breakfast: "meal",
  protein: "meal",
  meals: "meal",
  "fast-food": "meal",
  pizza: "meal",
  mexican: "meal",
  asian: "meal",
  sandwiches: "meal",
  "soups-salads": "meal",
  condiments: "snack",
  spreads: "snack",
  desserts: "dessert",
  "baby-kids": "snack",
  other: "snack",
};

export const NormalizedPointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});
export type NormalizedPoint = z.infer<typeof NormalizedPointSchema>;

export const RECORD_STATUSES = ["curated", "provisional", "flagged"] as const;
export const RecordStatusSchema = z.enum(RECORD_STATUSES);
export type RecordStatus = z.infer<typeof RecordStatusSchema>;
