import type { BracesProfile, FoodCategory } from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import type { FoodRecord } from "../contracts/foodRecord.js";
import type { SafeSwap } from "../contracts/scan.js";
import { normalizeName } from "../db/normalize.js";
import type { FoodRepository } from "../db/repository.js";
import { jaccard, trigrams } from "../db/trigram.js";
import { personalize, verdictOf } from "./personalize.js";

/**
 * `agentSuggestSwap` (prompt §4.6): up to `limit` curated records in the same category whose
 * personalized verdict is Safe, closest by name first. Deterministic; no model call.
 */
export function suggestSwaps(
  dish: { name: string; record_id: string | null; category: FoodCategory },
  profile: BracesProfile,
  repo: FoodRepository,
  limit = 3,
): SafeSwap[] {
  const q = trigrams(normalizeName(dish.name));
  const scored: Array<{ r: FoodRecord; sim: number; worst: number }> = [];
  for (const r of repo.byCategory(dish.category)) {
    if (r.status !== "curated" || r.id === dish.record_id) continue;
    const p = personalize(r.scores, profile);
    if (verdictOf(p, profile.sensitivity) !== "Safe") continue;
    scored.push({
      r,
      sim: jaccard(q, trigrams(normalizeName(r.name))),
      worst: Math.max(...METRICS.map((m) => p[m])),
    });
  }
  scored.sort((a, b) => b.sim - a.sim || a.worst - b.worst || a.r.name.localeCompare(b.r.name));
  // Only one variant per product line, so three Cheetos flavours never crowd out real alternatives.
  const seenLines = new Set<string>();
  const out: SafeSwap[] = [];
  for (const s of scored) {
    const line = s.r.brand && s.r.product_line ? `${s.r.brand}|${s.r.product_line}` : s.r.id;
    if (seenLines.has(line)) continue;
    seenLines.add(line);
    out.push({ record_id: s.r.id, name: s.r.name, verdict: "Safe" });
    if (out.length >= limit) break;
  }
  return out;
}
