import type {
  ComponentRole,
  FoodCategory,
  Metric,
  Preparation,
  RecordStatus,
} from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import type { Anchors, EvidenceSource, FoodRecord, Rationale } from "../contracts/foodRecord.js";

/**
 * Compact columnar payload the app ships (`public/db/records.json`).
 * Rationale and anchors are not stored per record — they are rebuilt from the
 * archetype + modifier dictionaries on decode, which keeps ~40k records to a few MB.
 */
export interface CompactDb {
  version: 1;
  generated_at: string;
  source: EvidenceSource;
  archetypes: Record<string, { rationale: Rationale; anchors: Anchors }>;
  modifiers: Record<string, { clause: Partial<Record<Metric, string>> }>;
  records: CompactRecord[];
}

export type CompactRecord = [
  id: string,
  name: string,
  aliases: string[],
  category: FoodCategory,
  preparation: Preparation,
  hard: number,
  sticky: number,
  corrosive: number,
  archetype: string,
  modifiers: string[],
  status: RecordStatus,
  components: Array<[record_id: string, role: ComponentRole]>,
  product: [brand: string, line: string, variant: string, isDefault: 0 | 1] | null,
  visualClass: string | null,
];

/** Compose a record's rationale from its archetype rationale and modifier clauses. */
export function composeRationale(
  base: Rationale,
  clauses: ReadonlyArray<Partial<Record<Metric, string>>>,
): Rationale {
  const out: Rationale = { ...base };
  for (const m of METRICS) {
    const extra = clauses.map((c) => c[m]).filter((s): s is string => Boolean(s));
    if (extra.length) out[m] = `${base[m]}; ${extra.join("; ")}`;
  }
  return out;
}

export function decodeCompactDb(db: CompactDb): FoodRecord[] {
  const out: FoodRecord[] = new Array(db.records.length);
  for (let i = 0; i < db.records.length; i++) {
    const [id, name, aliases, category, preparation, hard, sticky, corrosive, archetype, modifiers, status, components, product, visualClass] =
      db.records[i]!;
    const arch = db.archetypes[archetype];
    if (!arch) throw new Error(`Compact DB: unknown archetype "${archetype}" on ${id}`);
    const clauses = modifiers.map((m) => {
      const mod = db.modifiers[m];
      if (!mod) throw new Error(`Compact DB: unknown modifier "${m}" on ${id}`);
      return mod.clause;
    });
    const rec: FoodRecord = {
      id,
      name,
      aliases,
      category,
      preparation,
      scores: { hard, sticky, corrosive },
      rationale: composeRationale(arch.rationale, clauses),
      anchors: arch.anchors,
      components: components.map(([record_id, role]) => ({ record_id, role })),
      status,
      evidence: {
        source: db.source,
        scan_id: null,
        model_confidence: 1,
        archetype_id: archetype,
        modifier_ids: modifiers,
      },
      review: { reviewed_by: null, reviewed_at: null, version: 1 },
      created_at: db.generated_at,
      updated_at: db.generated_at,
    };
    if (product) {
      rec.brand = product[0];
      rec.product_line = product[1];
      rec.variant = product[2];
      rec.is_default_variant = product[3] === 1;
    }
    if (visualClass) rec.visual_class = visualClass;
    out[i] = rec;
  }
  return out;
}

/**
 * Encode generated records. Every record must carry `evidence.archetype_id` and
 * `evidence.modifier_ids` and the dictionaries must reproduce its rationale exactly —
 * `decodeCompactDb(encodeCompactDb(x))` is asserted equal to `x` in tests.
 */
export function encodeCompactDb(
  records: readonly FoodRecord[],
  dictionaries: Pick<CompactDb, "archetypes" | "modifiers">,
  meta: { generated_at: string; source: EvidenceSource },
): CompactDb {
  const rows: CompactRecord[] = records.map((r) => {
    const archetype = r.evidence.archetype_id;
    if (!archetype) throw new Error(`Cannot encode ${r.id} (${r.name}): no archetype_id`);
    const product: CompactRecord[12] =
      r.brand && r.product_line
        ? [r.brand, r.product_line, r.variant ?? "", r.is_default_variant ? 1 : 0]
        : null;
    return [
      r.id,
      r.name,
      r.aliases,
      r.category,
      r.preparation,
      r.scores.hard,
      r.scores.sticky,
      r.scores.corrosive,
      archetype,
      r.evidence.modifier_ids ?? [],
      r.status,
      r.components.map((c) => [c.record_id, c.role] as [string, ComponentRole]),
      product,
      r.visual_class ?? null,
    ];
  });
  return {
    version: 1,
    generated_at: meta.generated_at,
    source: meta.source,
    archetypes: dictionaries.archetypes,
    modifiers: dictionaries.modifiers,
    records: rows,
  };
}
