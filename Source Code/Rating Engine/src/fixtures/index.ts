import type { FoodCategory, Preparation, Scores } from "../contracts/common.js";
import type { Anchors, FoodRecord, Rationale, RecordComponentRef } from "../contracts/foodRecord.js";
import type { IdentificationResult, IdentifiedComponent } from "../contracts/identification.js";
import { canonicalKey } from "../db/normalize.js";
import { InMemoryFoodRepository } from "../db/repository.js";
import { bandOf } from "../rubric/anchors.js";
import { recordIdFor } from "../util/hash.js";

export const FIXTURE_TIME = "2026-09-16T00:00:00.000Z";

export interface FixtureSpec {
  name: string;
  category: FoodCategory;
  scores: Scores;
  preparation?: Preparation;
  aliases?: string[];
  rationale?: Partial<Rationale>;
  components?: RecordComponentRef[];
  status?: FoodRecord["status"];
}

/** Build a valid, fully-populated `FoodRecord` for tests and stubs. */
export function makeRecord(spec: FixtureSpec): FoodRecord {
  const preparation = spec.preparation ?? "none";
  const rationale: Rationale = {
    hard: spec.rationale?.hard ?? `about as much bite force as ${bandOf("hard", spec.scores.hard).anchors[0]}`,
    sticky: spec.rationale?.sticky ?? `clings about as much as ${bandOf("sticky", spec.scores.sticky).anchors[0]}`,
    corrosive: spec.rationale?.corrosive ?? `about as acidic or sugary as ${bandOf("corrosive", spec.scores.corrosive).anchors[0]}`,
  };
  const anchors: Anchors = {
    hard: bandOf("hard", spec.scores.hard).anchors[0]!,
    sticky: bandOf("sticky", spec.scores.sticky).anchors[0]!,
    corrosive: bandOf("corrosive", spec.scores.corrosive).anchors[0]!,
  };
  return {
    id: recordIdFor(canonicalKey(spec.name, preparation)),
    name: spec.name,
    aliases: spec.aliases ?? [],
    category: spec.category,
    preparation,
    scores: spec.scores,
    rationale,
    anchors,
    components: spec.components ?? [],
    status: spec.status ?? "curated",
    evidence: { source: "seed-gen-2026-09", scan_id: null, model_confidence: 1, archetype_id: "fixture", modifier_ids: [] },
    review: { reviewed_by: null, reviewed_at: null, version: 1 },
    created_at: FIXTURE_TIME,
    updated_at: FIXTURE_TIME,
  };
}

/** Fixture raw scores from the prompt's golden set (§7.2). All sit inside the §4.4.1 anchor bands. */
export const GOLDEN_FIXTURES: FixtureSpec[] = [
  { name: "plain yogurt", category: "dairy", scores: { hard: 5, sticky: 15, corrosive: 15 }, aliases: ["yogurt"] },
  { name: "banana", category: "fruit", preparation: "raw", scores: { hard: 15, sticky: 20, corrosive: 20 } },
  {
    name: "pancakes",
    category: "breakfast",
    preparation: "cooked",
    scores: { hard: 15, sticky: 20, corrosive: 25 },
    rationale: { hard: "soft and fluffy, little bite force needed", sticky: "light crumb that rinses away", corrosive: "a little sugar from the batter" },
  },
  {
    name: "maple syrup",
    category: "condiments",
    scores: { hard: 0, sticky: 48, corrosive: 45 },
    aliases: ["pancake syrup", "syrup"],
    rationale: { hard: "a liquid, no bite force", sticky: "sugar film that coats wires and pulls at brackets", corrosive: "high in sugar, which feeds acid around brackets" },
  },
  {
    name: "blueberries",
    category: "fruit",
    preparation: "raw",
    scores: { hard: 12, sticky: 8, corrosive: 42 },
    rationale: { hard: "small and soft", sticky: "no clinging", corrosive: "dark pigment that stains ceramic and ligatures" },
  },
  { name: "popcorn", category: "popcorn", scores: { hard: 72, sticky: 10, corrosive: 15 }, rationale: { hard: "hard hulls and unpopped kernels that snap wires" } },
  { name: "carrot", category: "vegetables", preparation: "raw", scores: { hard: 78, sticky: 5, corrosive: 12 }, aliases: ["carrots", "carrot sticks", "raw carrot sticks"], rationale: { hard: "a hard bite that can pop a bracket" } },
  { name: "apple", category: "fruit", preparation: "raw", scores: { hard: 76, sticky: 8, corrosive: 34 }, aliases: ["whole apple"], rationale: { hard: "a hard front-tooth bite when eaten whole" } },
  { name: "almonds", category: "nuts-seeds", scores: { hard: 92, sticky: 10, corrosive: 5 }, aliases: ["whole almonds", "almond"], rationale: { hard: "a hard single mass that can snap a wire" } },
  { name: "caramel candy", category: "candy", scores: { hard: 40, sticky: 82, corrosive: 50 }, aliases: ["caramel", "caramels"], rationale: { sticky: "grips brackets and can pull them off" } },
  { name: "chewing gum", category: "gum-mints", scores: { hard: 20, sticky: 98, corrosive: 20 }, aliases: ["gum", "bubble gum"], rationale: { sticky: "wraps around wires and brackets" } },
  { name: "soda", category: "drinks", scores: { hard: 0, sticky: 5, corrosive: 80 }, aliases: ["regular soda", "cola", "soft drink"], rationale: { corrosive: "acid plus sugar that etch enamel around brackets" } },
  { name: "black coffee", category: "coffee-tea", scores: { hard: 0, sticky: 2, corrosive: 36 }, aliases: ["coffee"], rationale: { corrosive: "stains ceramic braces and clear ligatures" } },
  { name: "pizza crust", category: "pizza", preparation: "baked", scores: { hard: 48, sticky: 10, corrosive: 20 }, rationale: { hard: "chewy crust that takes a firm bite" } },
  { name: "melted cheese", category: "dairy", preparation: "melted", scores: { hard: 5, sticky: 45, corrosive: 15 }, rationale: { sticky: "strings and clings to brackets" } },
  { name: "tomato sauce", category: "condiments", preparation: "cooked", scores: { hard: 0, sticky: 10, corrosive: 50 }, rationale: { corrosive: "acidic and staining" } },
  { name: "ice cubes", category: "other", preparation: "frozen", scores: { hard: 100, sticky: 0, corrosive: 0 }, aliases: ["ice"], rationale: { hard: "as hard as it gets, chewing it snaps wires" } },
];

export function goldenRecords(): FoodRecord[] {
  const records = GOLDEN_FIXTURES.map(makeRecord);
  const byName = new Map(records.map((r) => [r.name, r]));
  const ref = (name: string, role: RecordComponentRef["role"]): RecordComponentRef => ({ record_id: byName.get(name)!.id, role });
  records.push(
    makeRecord({
      name: "pancakes with blueberries & syrup",
      category: "breakfast",
      preparation: "cooked",
      scores: { hard: 15, sticky: 43, corrosive: 41 },
      aliases: ["blueberry pancakes with syrup"],
      components: [ref("pancakes", "main"), ref("maple syrup", "secondary"), ref("blueberries", "garnish")],
    }),
    makeRecord({
      name: "cheese pizza",
      category: "pizza",
      preparation: "baked",
      scores: { hard: 48, sticky: 41, corrosive: 45 },
      aliases: ["pizza", "pizza slice"],
      components: [ref("pizza crust", "main"), ref("melted cheese", "secondary"), ref("tomato sauce", "secondary")],
    }),
  );
  return records;
}

export function goldenRepository(): InMemoryFoodRepository {
  return new InMemoryFoodRepository(goldenRecords());
}

export function component(
  name: string,
  role: IdentifiedComponent["role"],
  preparation: Preparation = "none",
  extra: Partial<IdentifiedComponent> = {},
): IdentifiedComponent {
  return {
    name,
    role,
    preparation,
    visual_cues: [],
    estimated_share: role === "main" ? 0.7 : 0.15,
    label_anchor: { x: 0.5, y: 0.5 },
    confidence: 0.9,
    ...extra,
  };
}

/** A single-food identification, the shape most scans take. */
export function singleFood(name: string, preparation: Preparation = "none", confidence = 0.9): IdentificationResult {
  return {
    is_food: true,
    dish: { name, category: "snack", confidence },
    portion: { count: 1, unit: "serving", confidence: 0.6 },
    components: [component(name, "main", preparation)],
    candidates: [],
    variants: [],
  };
}

/** Prompt §6.2 — the reference photo (pancakes with blueberries and syrup). */
export const PANCAKES_IDENTIFICATION: IdentificationResult = {
  is_food: true,
  dish: { name: "Pancakes with blueberries & syrup", category: "meal", confidence: 0.93 },
  portion: { count: 1, unit: "plate", confidence: 0.6 },
  components: [
    component("pancakes", "main", "cooked", { visual_cues: ["fluffy", "stacked", "soft"], estimated_share: 0.7, label_anchor: { x: 0.52, y: 0.48 }, confidence: 0.95 }),
    component("maple syrup", "secondary", "none", { visual_cues: ["glossy", "pooled", "sticky"], estimated_share: 0.15, label_anchor: { x: 0.3, y: 0.62 }, confidence: 0.88 }),
    component("blueberries", "garnish", "raw", { visual_cues: ["whole", "small", "dark-pigmented"], estimated_share: 0.15, label_anchor: { x: 0.55, y: 0.3 }, confidence: 0.97 }),
  ],
  candidates: [],
  variants: [],
};
