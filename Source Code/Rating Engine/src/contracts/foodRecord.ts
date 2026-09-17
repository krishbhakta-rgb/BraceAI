import { z } from "zod";
import {
  FoodCategorySchema,
  PreparationSchema,
  RecordStatusSchema,
  ScoresSchema,
} from "./common.js";

/** One plain-English predicate per metric, e.g. "coats wires and pulls at brackets". Lowercase, no trailing period. */
export const RationaleSchema = z.object({
  hard: z.string().min(1),
  sticky: z.string().min(1),
  corrosive: z.string().min(1),
});
export type Rationale = z.infer<typeof RationaleSchema>;

/** The §4.4.1 anchor food each score was calibrated against. */
export const AnchorsSchema = z.object({
  hard: z.string().min(1),
  sticky: z.string().min(1),
  corrosive: z.string().min(1),
});
export type Anchors = z.infer<typeof AnchorsSchema>;

export const EVIDENCE_SOURCES = [
  "seed-gen-2026-09",
  "scan-estimate",
  "reviewer",
  "correction",
  "user-custom",
] as const;
export const EvidenceSourceSchema = z.enum(EVIDENCE_SOURCES);
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;

export const EvidenceSchema = z.object({
  source: EvidenceSourceSchema,
  scan_id: z.string().nullable(),
  /** Identifier/estimator confidence for scan-estimates; 1 for hand-authored data. */
  model_confidence: z.number().min(0).max(1),
  /** Ids of the archetype and modifiers this record was generated from (traceability for reviewers). */
  archetype_id: z.string().optional(),
  modifier_ids: z.array(z.string()).optional(),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

export const ReviewMetaSchema = z.object({
  reviewed_by: z.string().nullable(),
  reviewed_at: z.string().nullable(),
  version: z.number().int().min(0),
});
export type ReviewMeta = z.infer<typeof ReviewMetaSchema>;

/** A referenced part of a composite food ("PB&J" → bread, peanut butter, jelly). */
export const RecordComponentRefSchema = z.object({
  record_id: z.string(),
  role: z.enum(["main", "secondary", "garnish"]),
});
export type RecordComponentRef = z.infer<typeof RecordComponentRefSchema>;

/** A row in the BraceAI Food Database (prompt §6.3, plus product/traceability fields). */
export const FoodRecordSchema = z.object({
  id: z.string().regex(/^food_[0-9a-f]{12}$/),
  name: z.string().min(1),
  aliases: z.array(z.string()),
  category: FoodCategorySchema,
  preparation: PreparationSchema,
  scores: ScoresSchema,
  rationale: RationaleSchema,
  anchors: AnchorsSchema,
  /** Non-empty for composite foods. Ids of other records with their prominence role. */
  components: z.array(RecordComponentRefSchema),
  status: RecordStatusSchema,
  evidence: EvidenceSchema,
  review: ReviewMetaSchema,
  created_at: z.string(),
  updated_at: z.string(),
  /** Commercial products only. */
  brand: z.string().optional(),
  product_line: z.string().optional(),
  variant: z.string().optional(),
  /** Id of the visual class (archetype or product line) the identifier maps to this record. */
  visual_class: z.string().optional(),
  /** True for the record the identifier lands on first for its visual class (e.g. "Cheetos Crunchy" for "Cheetos"). */
  is_default_variant: z.boolean().optional(),
});
export type FoodRecord = z.infer<typeof FoodRecordSchema>;
