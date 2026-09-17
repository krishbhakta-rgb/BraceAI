import {
  FoodRecordSchema,
  METRICS,
  bandOfAnchor,
  isScoreNearAnchor,
  normalizeName,
  type FoodCategory,
  type FoodRecord,
  type Scores,
} from "@braceai/core";
import type { Archetype, VisualClass } from "./types.js";

export interface ValidationReport {
  errors: string[];
  warnings: string[];
}

/** Sanity ceilings per category — a drink is never hard, a chip is never gummy. Violations are warnings. */
const CATEGORY_CAPS: Partial<Record<FoodCategory, Partial<Scores>>> = {
  drinks: { hard: 8, sticky: 25 },
  "coffee-tea": { hard: 25, sticky: 60 },
  dairy: { hard: 65 },
  "soups-salads": { hard: 70 },
  spreads: { hard: 50 },
  condiments: { hard: 50 },
  "baby-kids": { hard: 55 },
};

/**
 * Prompt §4.4.4 step 3 gates plus structural checks. `errors` fail the build; `warnings` are printed.
 */
export function validate(records: readonly FoodRecord[], archetypes: readonly Archetype[], classes: readonly VisualClass[]): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Archetypes: anchors must exist and scores must sit within ±15 of the anchor band midpoint.
  for (const a of archetypes) {
    for (const m of METRICS) {
      const anchor = a.anchors[m];
      if (!bandOfAnchor(m, anchor)) errors.push(`archetype ${a.id}: ${m} anchor "${anchor}" is not in the §4.4.1 table`);
      else if (!isScoreNearAnchor(m, a.scores[m], anchor)) errors.push(`archetype ${a.id}: ${m} ${a.scores[m]} is more than 15 from anchor "${anchor}"`);
      if (!a.rationale[m]?.trim()) errors.push(`archetype ${a.id}: empty ${m} rationale`);
      if (/^[A-Z]/.test(a.rationale[m] ?? "") || /\.$/.test(a.rationale[m] ?? "")) warnings.push(`archetype ${a.id}: ${m} rationale should be a lowercase phrase without a trailing period`);
    }
    if (a.scores.hard === a.scores.sticky && a.scores.sticky === a.scores.corrosive && a.scores.hard !== 0)
      errors.push(`archetype ${a.id}: all three scores identical (${a.scores.hard})`);
  }

  const ids = new Set<string>();
  const names = new Map<string, string>();
  const archetypeUse = new Map<string, number>();
  let highRiskNotCurated = 0;
  for (const r of records) {
    const parsed = FoodRecordSchema.safeParse(r);
    if (!parsed.success) {
      errors.push(`record ${r.id} (${r.name}): ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      continue;
    }
    if (ids.has(r.id)) errors.push(`duplicate id ${r.id} (${r.name})`);
    ids.add(r.id);
    const key = `${normalizeName(r.name)}|${r.preparation}`;
    if (names.has(key)) errors.push(`duplicate canonical key ${key}: "${r.name}" and "${names.get(key)}"`);
    names.set(key, r.name);
    if (r.components.length === 1) errors.push(`record ${r.name}: composite with a single component`);
    if (r.scores.hard === r.scores.sticky && r.scores.sticky === r.scores.corrosive && r.scores.hard !== 0)
      warnings.push(`record ${r.name}: all three scores identical (${r.scores.hard})`);
    const caps = CATEGORY_CAPS[r.category];
    if (caps) for (const m of METRICS) if (caps[m] !== undefined && r.scores[m] > caps[m]!) warnings.push(`record ${r.name}: ${m} ${r.scores[m]} exceeds the ${r.category} ceiling ${caps[m]}`);
    if (r.evidence.archetype_id) archetypeUse.set(r.evidence.archetype_id, (archetypeUse.get(r.evidence.archetype_id) ?? 0) + 1);
    if (METRICS.some((m) => r.scores[m] >= 60) && r.status !== "curated") highRiskNotCurated++;
  }
  for (const a of archetypes) if (!archetypeUse.get(a.id)) warnings.push(`archetype ${a.id} is not used by any record`);

  // Launch gate (prompt §4.4.4 step 5).
  if (highRiskNotCurated > 0) errors.push(`launch gate: ${highRiskNotCurated} records with a score ≥ 60 are not curated`);

  // Classes must point at existing records.
  for (const c of classes) {
    if (c.kind !== "nonfood" && !c.default_record_id) errors.push(`class ${c.id} has no default record`);
    for (const id of c.record_ids) if (!ids.has(id)) errors.push(`class ${c.id} references missing record ${id}`);
    if (c.prompts.length === 0) errors.push(`class ${c.id} has no prompts`);
  }

  return { errors, warnings };
}
