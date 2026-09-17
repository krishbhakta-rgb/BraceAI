import type { ComponentRole, NormalizedPoint, Preparation, RecordStatus, Scores } from "../contracts/common.js";
import type { Anchors, FoodRecord, Rationale } from "../contracts/foodRecord.js";
import type { IdentifiedComponent } from "../contracts/identification.js";
import type { ScoringSource } from "../contracts/scan.js";
import type { FoodRepository } from "../db/repository.js";
import { composeRationale } from "../db/compact.js";
import { estimateTexture, type Estimate } from "./estimate.js";
import { applyMultipliers, findPreparationModifier } from "./modifiers.js";

/** Fuzzy matches below this similarity are treated as misses (Decide D-03). */
export const FUZZY_RESOLVE_THRESHOLD = 0.6;

export interface ResolvedComponent {
  name: string;
  role: ComponentRole;
  preparation: Preparation;
  label_anchor: NormalizedPoint;
  record: FoodRecord | null;
  raw_scores: Scores;
  scoring_source: ScoringSource;
  modifiers_applied: string[];
  record_status: RecordStatus;
  rationale: Rationale;
  anchors: Anchors;
  estimate?: Estimate;
}

/** Among records sharing a name, the best base to derive another preparation from. */
function pickBase(records: readonly FoodRecord[]): FoodRecord {
  return (
    records.find((r) => r.preparation === "none") ??
    records.find((r) => r.preparation === "raw") ??
    records.find((r) => r.preparation === "cooked") ??
    records[0]!
  );
}

function fromRecord(c: IdentifiedComponent, record: FoodRecord): ResolvedComponent {
  const base = {
    name: record.name,
    role: c.role,
    preparation: record.preparation,
    label_anchor: c.label_anchor,
    record,
    record_status: record.status,
    anchors: record.anchors,
  };
  const mod = findPreparationModifier(record.preparation, c.preparation);
  if (record.preparation === c.preparation || !mod) {
    return { ...base, raw_scores: record.scores, scoring_source: "db", modifiers_applied: [], rationale: record.rationale };
  }
  return {
    ...base,
    preparation: c.preparation,
    raw_scores: applyMultipliers(record.scores, mod.multipliers),
    scoring_source: "db+modifier",
    modifiers_applied: [mod.id],
    rationale: composeRationale(record.rationale, [mod.clause]),
  };
}

/**
 * Stage 3 (prompt §4.3): exact name/alias → preparation-aware → fuzzy → miss path.
 * Deterministic: the same identified component against the same database always resolves the same way.
 */
export function resolveComponent(c: IdentifiedComponent, repo: FoodRepository): ResolvedComponent {
  if (c.record_id) {
    const r = repo.getById(c.record_id);
    if (r) return fromRecord(c, r);
  }
  const exactPrep = repo.findExact(c.name, c.preparation);
  if (exactPrep.length) return fromRecord(c, exactPrep[0]!);

  const exactAny = repo.findExact(c.name);
  if (exactAny.length) return fromRecord(c, pickBase(exactAny));

  const fuzzy = repo.search(c.name, { limit: 5, minSimilarity: FUZZY_RESOLVE_THRESHOLD, preparation: c.preparation });
  if (fuzzy.length) {
    const top = fuzzy[0]!;
    const samePrep = fuzzy.find((h) => h.score >= top.score - 0.001 && h.record.preparation === c.preparation);
    return fromRecord(c, (samePrep ?? top).record);
  }

  const est = estimateTexture({ name: c.name, preparation: c.preparation, visual_cues: c.visual_cues }, repo);
  return {
    name: c.name,
    role: c.role,
    preparation: c.preparation,
    label_anchor: c.label_anchor,
    record: null,
    raw_scores: est.scores,
    scoring_source: "estimate",
    modifiers_applied: [],
    record_status: "provisional",
    rationale: est.rationale,
    anchors: est.anchors,
    estimate: est,
  };
}
