import type { NormalizedPoint } from "../contracts/common.js";
import type { FoodRecord } from "../contracts/foodRecord.js";
import type { IdentificationResult, IdentifiedComponent } from "../contracts/identification.js";
import type { FoodRepository } from "../db/repository.js";

/**
 * Deterministic floating-label layout for composites (Deviation D6): reading order,
 * roughly where the reference photo places its three labels.
 */
export const LABEL_LAYOUT: readonly NormalizedPoint[] = [
  { x: 0.52, y: 0.48 },
  { x: 0.3, y: 0.62 },
  { x: 0.58, y: 0.3 },
  { x: 0.74, y: 0.64 },
];

/** Components for a composite record's parts, in role order (main, secondary, garnish). */
export function expandComposite(record: FoodRecord, repo: FoodRepository, confidence = 0.9): IdentifiedComponent[] {
  const order = { main: 0, secondary: 1, garnish: 2 };
  const parts = [...record.components].sort((a, b) => order[a.role] - order[b.role]);
  const out: IdentifiedComponent[] = [];
  for (const part of parts) {
    const r = repo.getById(part.record_id);
    if (!r) continue;
    out.push({
      name: r.name,
      role: part.role,
      preparation: r.preparation,
      visual_cues: [],
      estimated_share: part.role === "main" ? 0.6 : part.role === "secondary" ? 0.25 : 0.15,
      label_anchor: LABEL_LAYOUT[Math.min(out.length, LABEL_LAYOUT.length - 1)]!,
      confidence,
      record_id: r.id,
    });
  }
  return out;
}

/** A single component for a plain record. */
export function componentFor(record: FoodRecord, confidence = 0.9, anchor: NormalizedPoint = LABEL_LAYOUT[0]!): IdentifiedComponent {
  return {
    name: record.name,
    role: "main",
    preparation: record.preparation,
    visual_cues: [],
    estimated_share: 1,
    label_anchor: anchor,
    confidence,
    record_id: record.id,
  };
}

/** Components for any record: its parts if composite, else itself. */
export function componentsFor(record: FoodRecord, repo: FoodRepository, confidence = 0.9): IdentifiedComponent[] {
  if (record.components.length >= 2) {
    const parts = expandComposite(record, repo, confidence);
    if (parts.length >= 2) return parts;
  }
  return [componentFor(record, confidence)];
}

/**
 * If a single-component identification points at a composite record (by id or exact name),
 * replace it with the record's parts so labels, breakdown and drivers are per part.
 */
export function expandIdentification(id: IdentificationResult, repo: FoodRepository): IdentificationResult {
  if (id.components.length !== 1) return id;
  const c = id.components[0]!;
  const record = (c.record_id && repo.getById(c.record_id)) || repo.findExact(c.name, c.preparation)[0] || repo.findExact(c.name)[0];
  if (!record || record.components.length < 2) return id;
  const parts = expandComposite(record, repo, c.confidence);
  if (parts.length < 2) return id;
  return { ...id, dish: { ...id.dish, record_id: id.dish.record_id ?? record.id }, components: parts };
}
