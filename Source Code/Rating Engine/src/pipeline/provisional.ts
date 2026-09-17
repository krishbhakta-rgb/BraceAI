import type { FoodCategory } from "../contracts/common.js";
import type { FoodRecord } from "../contracts/foodRecord.js";
import type { ScanComponent } from "../contracts/scan.js";
import { canonicalKey } from "../db/normalize.js";
import type { FoodRepository } from "../db/repository.js";
import { bandOf } from "../rubric/anchors.js";
import { recordIdFor } from "../util/hash.js";

/**
 * Prompt §4.4.5 steps 2–5: a scan-estimated component becomes a `provisional` record so the
 * next scan of it hits the database (no second estimate) and it enters the review queue.
 * Repeated misses for the same normalized name dedupe onto one id.
 */
export function makeProvisionalRecord(
  component: ScanComponent,
  scan_id: string,
  confidence: number,
  category: FoodCategory = "other",
  now = new Date().toISOString(),
): FoodRecord {
  const preparation = "none";
  return {
    id: recordIdFor(canonicalKey(component.name, preparation)),
    name: component.name,
    aliases: [],
    category,
    preparation,
    scores: component.raw_scores,
    rationale: component.rationale,
    anchors: {
      hard: bandOf("hard", component.raw_scores.hard).anchors[0]!,
      sticky: bandOf("sticky", component.raw_scores.sticky).anchors[0]!,
      corrosive: bandOf("corrosive", component.raw_scores.corrosive).anchors[0]!,
    },
    components: [],
    status: "provisional",
    evidence: { source: "scan-estimate", scan_id, model_confidence: confidence },
    review: { reviewed_by: null, reviewed_at: null, version: 1 },
    created_at: now,
    updated_at: now,
  };
}

/** Records to persist for every estimated component of a result that is not already in the repository. */
export function provisionalRecordsFor(components: ScanComponent[], scan_id: string, confidence: number, repo: FoodRepository): FoodRecord[] {
  const out: FoodRecord[] = [];
  for (const c of components) {
    if (c.scoring_source !== "estimate" || c.record_id) continue;
    const rec = makeProvisionalRecord(c, scan_id, confidence);
    if (!repo.getById(rec.id)) out.push(rec);
  }
  return out;
}
