import type { BracesProfile, FoodCategory, Metric } from "../contracts/common.js";
import { DISH_CATEGORY_OF, METRICS } from "../contracts/common.js";
import type { IdentificationResult } from "../contracts/identification.js";
import type { ScanComponent, ScanResult } from "../contracts/scan.js";
import type { FoodRepository } from "../db/repository.js";
import { composeDish } from "./compose.js";
import { expandIdentification } from "./expand.js";
import { explain } from "./explain.js";
import { bracesScore10, personalize, summaryDriver, verdictOf } from "./personalize.js";
import { resolveComponent, type ResolvedComponent } from "./resolve.js";
import { suggestSwaps } from "./swap.js";

/** Prompt §4.2 / §4.8 confidence gates. */
export const CONFIDENCE = {
  /** Below this the dish name gets the "Is this right?" affordance and candidate chips. */
  hint: 0.55,
  /** Below this we ask the user to pick before scoring (Deviation D5). */
  pick: 0.35,
  /**
   * Absolute CLIP similarity floors. Softmax probabilities are relative, so a photo of nothing in
   * the catalog can still "win" with 50% at similarity 0.19; true matches sit around 0.25–0.35.
   */
  similarity_food: 0.2,
  similarity_sure: 0.23,
} as const;

export type IdentificationGate = "not-food" | "pick" | "hint" | "proceed";

export function identificationGate(id: IdentificationResult): IdentificationGate {
  if (!id.is_food || id.components.length === 0) return "not-food";
  const sim = id.dish.similarity;
  if (sim !== undefined && sim < CONFIDENCE.similarity_food) return "not-food";
  if (sim !== undefined && sim < CONFIDENCE.similarity_sure) return "pick";
  const top = id.dish.confidence;
  const family = id.dish.family_confidence ?? top;
  if (top >= CONFIDENCE.hint) return "proceed";
  // Sure of the texture family but not the exact product: score it, and offer the alternatives.
  if (top >= CONFIDENCE.pick || family >= CONFIDENCE.hint) return "hint";
  return "pick";
}

export interface PipelineInput {
  scan_id: string;
  identification: IdentificationResult;
  profile: BracesProfile;
  repo: FoodRepository;
  timings?: Partial<ScanResult["timings_ms"]>;
  images?: ScanResult["images"];
  /** Injectable clock for the `score` timing; defaults to a monotonic-ish Date.now. */
  now?: () => number;
}

/**
 * Stages 3–8 (prompt §4.1). Deterministic: identical `identification` + `profile` + database
 * produce a byte-identical `ScanResult` (apart from `timings_ms`).
 */
export function runPipeline(input: PipelineInput): ScanResult {
  const now = input.now ?? Date.now;
  const t0 = now();
  const { profile, repo } = input;
  if (input.identification.components.length === 0) throw new Error("runPipeline: identification has no components");
  const id = expandIdentification(input.identification, repo);

  const resolved = id.components.map((c) => resolveComponent(c, repo));

  const components: ScanComponent[] = resolved.map((r) => {
    const scores = personalize(r.raw_scores, profile);
    return {
      name: r.name,
      role: r.role,
      verdict: verdictOf(scores, profile.sensitivity),
      scores,
      raw_scores: r.raw_scores,
      record_id: r.record?.id ?? null,
      record_status: r.record_status,
      scoring_source: r.scoring_source,
      modifiers_applied: r.modifiers_applied,
      label_anchor: r.label_anchor,
      rationale: r.rationale,
    };
  });

  const composed = composeDish(resolved.map((r) => ({ name: r.name, role: r.role, scores: r.raw_scores })));
  const personalized = personalize(composed.scores, profile);
  const verdict = verdictOf(personalized, profile.sensitivity);
  const driverMetric = summaryDriver(personalized);

  const byName = new Map<string, ResolvedComponent>();
  for (const r of resolved) if (!byName.has(r.name)) byName.set(r.name, r);
  const driverOf = (m: Metric): ResolvedComponent => byName.get(composed.drivers[m]) ?? resolved[0]!;

  const explanations = explain({
    verdict,
    personalized,
    summaryDriver: driverMetric,
    drivers: {
      hard: { name: driverOf("hard").name, rationale: driverOf("hard").rationale },
      sticky: { name: driverOf("sticky").name, rationale: driverOf("sticky").rationale },
      corrosive: { name: driverOf("corrosive").name, rationale: driverOf("corrosive").rationale },
    },
    singleComponent: resolved.length === 1,
    bracesType: profile.braces_type,
  });

  const provisional_metrics = METRICS.filter((m) => driverOf(m).record_status === "provisional");
  const has_provisional = resolved.some((r) => r.record_status === "provisional");

  const main = resolved.find((r) => r.role === "main") ?? resolved[0]!;
  const dishRecordId = id.dish.record_id ?? (resolved.length === 1 ? (main.record?.id ?? null) : null);
  const swapCategory: FoodCategory = main.record?.category ?? "other";
  const safe_swaps =
    verdict === "Safe" ? [] : suggestSwaps({ name: id.dish.name, record_id: dishRecordId, category: swapCategory }, profile, repo);

  const dishCategory = id.dish.category ?? (main.record ? DISH_CATEGORY_OF[main.record.category] : "snack");

  const score = now() - t0;
  const t = input.timings ?? {};
  const preprocess = t.preprocess ?? 0;
  const upload = t.upload ?? 0;
  const identify = t.identify ?? 0;

  return {
    scan_id: input.scan_id,
    dish: {
      name: id.dish.name,
      category: dishCategory,
      name_editable_hint: id.dish.confidence < CONFIDENCE.hint,
      record_id: dishRecordId,
      confidence: id.dish.confidence,
    },
    verdict,
    scores: personalized,
    raw_scores: composed.scores,
    braces_score_10: bracesScore10(personalized),
    drivers: composed.drivers,
    summary_driver: driverMetric,
    explanations,
    components,
    has_provisional,
    provisional_metrics,
    safe_swaps,
    candidates: id.candidates,
    variants: id.variants,
    profile_used: profile,
    timings_ms: { preprocess, upload, identify, score, total: t.total ?? preprocess + upload + identify + score },
    images: input.images ?? { thumb: null, original: null },
    queued: false,
  };
}
