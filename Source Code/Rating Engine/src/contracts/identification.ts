import { z } from "zod";
import {
  ComponentRoleSchema,
  DishCategorySchema,
  NormalizedPointSchema,
  PreparationSchema,
} from "./common.js";

export const IdentifiedComponentSchema = z.object({
  name: z.string().min(1),
  role: ComponentRoleSchema,
  preparation: PreparationSchema,
  visual_cues: z.array(z.string()),
  /** 0–1 share of the dish. Informational; prominence comes from `role`. */
  estimated_share: z.number().min(0).max(1),
  /** Normalized position in the *displayed* photo (full frozen frame), for the floating label. */
  label_anchor: NormalizedPointSchema,
  confidence: z.number().min(0).max(1),
  /** Set when the identifier resolved this component straight to a database record. */
  record_id: z.string().optional(),
});
export type IdentifiedComponent = z.infer<typeof IdentifiedComponentSchema>;

/** An alternative the user can pick with one tap ("Is it one of these?"). */
export const CandidateSchema = z.object({
  record_id: z.string(),
  name: z.string(),
  confidence: z.number().min(0).max(1),
});
export type Candidate = z.infer<typeof CandidateSchema>;

/** Output of Stage 2 (prompt §6.2) — the contract every identifier implementation must meet. */
export const IdentificationResultSchema = z.object({
  is_food: z.boolean(),
  dish: z.object({
    name: z.string(),
    category: DishCategorySchema,
    confidence: z.number().min(0).max(1),
    /** Pooled probability of every class in the same texture family ("some kind of tortilla chip"). */
    family_confidence: z.number().min(0).max(1).optional(),
    /** Raw cosine similarity of the winning class (CLIP: true matches ≈ 0.25–0.35; noise ≈ 0.15–0.20). */
    similarity: z.number().min(-1).max(1).optional(),
    /** Record the dish resolved to, when the identifier works from the database's own classes. */
    record_id: z.string().optional(),
  }),
  portion: z.object({
    count: z.number().positive(),
    unit: z.string(),
    confidence: z.number().min(0).max(1),
  }),
  components: z.array(IdentifiedComponentSchema),
  /** Top alternatives, best first, excluding the chosen dish. */
  candidates: z.array(CandidateSchema).default([]),
  /** Sibling variants of the chosen product line (Crunchy · Puffs · Flamin' Hot…), default variant first. */
  variants: z.array(CandidateSchema).default([]),
  /** Optional free text, ≤ 200 chars, never shown to the user. */
  notes: z.string().max(200).optional(),
});
export type IdentificationResult = z.infer<typeof IdentificationResultSchema>;
export type IdentificationResultInput = z.input<typeof IdentificationResultSchema>;
