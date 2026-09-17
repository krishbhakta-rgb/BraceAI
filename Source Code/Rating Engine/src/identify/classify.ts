import type { DishCategory, FoodCategory } from "../contracts/common.js";
import { DISH_CATEGORY_OF } from "../contracts/common.js";
import type { Candidate, IdentificationResult } from "../contracts/identification.js";
import type { FoodRepository } from "../db/repository.js";
import { componentsFor } from "../pipeline/expand.js";
import { CLIP_LOGIT_SCALE, rankClasses, similarities, softmax, type ClassEmbeddings } from "./rank.js";

/** One row of `classes.json` as the app ships it (embedding row `i` ↔ class `i`). */
export interface VisualClassEntry {
  id: string;
  kind: "generic" | "line" | "nonfood";
  label: string;
  default_record_id: string | null;
  record_ids: string[];
  category: FoodCategory | null;
  dish: DishCategory | null;
  /** Archetype of the default record, so near-duplicate classes can pool their probability. */
  family: string | null;
}

export interface ClassTable {
  classes: VisualClassEntry[];
  embeddings: ClassEmbeddings;
}

export interface ClassifyOptions {
  topK?: number;
  logitScale?: number;
  /** Non-food wins when its pooled probability exceeds this. */
  nonFoodThreshold?: number;
  maxCandidates?: number;
  maxVariants?: number;
}

export interface ClassifyDebug {
  top: Array<{ id: string; label: string; similarity: number; probability: number }>;
  nonfood_probability: number;
  family_probability: number;
}

/**
 * Turn an image embedding into the prompt's `IdentificationResult` (Deviation D1).
 * `dish.confidence` is the top class probability; `dish.family_confidence` pools every class
 * whose default record shares the top class's texture archetype, so "some kind of tortilla chip"
 * can be confident even when the brand is not.
 */
export function classifyEmbedding(
  image: Float32Array,
  table: ClassTable,
  repo: FoodRepository,
  opts: ClassifyOptions = {},
): { result: IdentificationResult; debug: ClassifyDebug } {
  const topK = opts.topK ?? 10;
  const logitScale = opts.logitScale ?? CLIP_LOGIT_SCALE;
  const sims = similarities(image, table.embeddings);
  const logits = new Float32Array(sims.length);
  for (let i = 0; i < sims.length; i++) logits[i] = sims[i]! * logitScale;
  const probs = softmax(logits);
  const ranked = rankClasses(image, table.embeddings, topK, logitScale);

  let nonfood = 0;
  for (let i = 0; i < table.classes.length; i++) if (table.classes[i]!.kind === "nonfood") nonfood += probs[i]!;

  const debug: ClassifyDebug = {
    top: ranked.map((r) => ({ id: table.classes[r.index]!.id, label: table.classes[r.index]!.label, similarity: r.similarity, probability: r.probability })),
    nonfood_probability: nonfood,
    family_probability: 0,
  };

  const topFood = ranked.find((r) => table.classes[r.index]!.kind !== "nonfood");
  const topAny = ranked[0];
  const notFood =
    !topFood ||
    nonfood >= (opts.nonFoodThreshold ?? 0.5) ||
    (topAny !== undefined && table.classes[topAny.index]!.kind === "nonfood" && topAny.probability > topFood.probability * 1.5);

  if (notFood) {
    return {
      result: {
        is_food: false,
        dish: { name: "", category: "snack", confidence: 0 },
        portion: { count: 1, unit: "serving", confidence: 0 },
        components: [],
        candidates: [],
        variants: [],
      },
      debug,
    };
  }

  const cls = table.classes[topFood.index]!;
  const record = cls.default_record_id ? repo.getById(cls.default_record_id) : undefined;
  if (!record) throw new Error(`class ${cls.id} has no default record in the repository`);

  let family = 0;
  if (cls.family) for (let i = 0; i < table.classes.length; i++) if (table.classes[i]!.family === cls.family) family += probs[i]!;
  debug.family_probability = family;

  const candidates: Candidate[] = [];
  for (const r of ranked) {
    if (r.index === topFood.index) continue;
    const c = table.classes[r.index]!;
    if (c.kind === "nonfood" || !c.default_record_id) continue;
    const rec = repo.getById(c.default_record_id);
    if (!rec) continue;
    candidates.push({ record_id: rec.id, name: rec.name, confidence: r.probability });
    if (candidates.length >= (opts.maxCandidates ?? 5)) break;
  }

  // Variants: preparation variants inside the class first, then commercial siblings.
  const variantIds: string[] = [];
  for (const id of cls.record_ids) if (!variantIds.includes(id)) variantIds.push(id);
  for (const v of repo.variantsOf(record)) if (!variantIds.includes(v.id)) variantIds.push(v.id);
  const variants: Candidate[] = [];
  for (const id of variantIds) {
    const v = repo.getById(id);
    if (!v) continue;
    const name = v.variant && v.brand ? v.variant : v.preparation !== "none" && v.name === record.name ? `${v.name} (${v.preparation})` : v.name;
    variants.push({ record_id: v.id, name, confidence: v.id === record.id ? 1 : 0.5 });
    if (variants.length >= (opts.maxVariants ?? 16)) break;
  }

  const components = componentsFor(record, repo, topFood.probability);
  const result: IdentificationResult = {
    is_food: true,
    dish: {
      name: record.name,
      category: cls.dish ?? DISH_CATEGORY_OF[record.category],
      confidence: topFood.probability,
      family_confidence: family,
      similarity: topFood.similarity,
      record_id: record.id,
    },
    portion: { count: 1, unit: "serving", confidence: 0.5 },
    components,
    candidates,
    variants: variants.length > 1 ? variants : [],
  };
  return { result, debug };
}
