import { z } from "zod";
import {
  BracesProfileSchema,
  ComponentRoleSchema,
  DishCategorySchema,
  METRICS,
  NormalizedPointSchema,
  RecordStatusSchema,
  ScoresSchema,
  VerdictSchema,
} from "./common.js";
import { CandidateSchema } from "./identification.js";

/** Prompt §6.1. `image.bytes` is the inference derivative (JPEG), never the original. */
export const ScanRequestSchema = z.object({
  scan_id: z.string(),
  user_id: z.string(),
  captured_at: z.string(),
  source: z.enum(["camera", "gallery"]),
  image: z.object({
    hash: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    bytes: z.instanceof(Uint8Array),
  }),
  /** Normalized crop of the viewfinder within the full frame. Absent for gallery images. */
  viewfinder_crop: z
    .object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() })
    .optional(),
  profile: BracesProfileSchema,
  locale: z.string().default("en-US"),
});
export type ScanRequest = z.infer<typeof ScanRequestSchema>;

export const SCORING_SOURCES = ["db", "db+modifier", "estimate", "user-override"] as const;
export const ScoringSourceSchema = z.enum(SCORING_SOURCES);
export type ScoringSource = z.infer<typeof ScoringSourceSchema>;

export const ScanComponentSchema = z.object({
  name: z.string(),
  role: ComponentRoleSchema,
  verdict: VerdictSchema,
  /** Personalized (profile-weighted) scores for this component alone. */
  scores: ScoresSchema,
  raw_scores: ScoresSchema,
  record_id: z.string().nullable(),
  record_status: RecordStatusSchema,
  scoring_source: ScoringSourceSchema,
  /** Which modifiers were applied when the exact preparation variant did not exist. */
  modifiers_applied: z.array(z.string()).default([]),
  label_anchor: NormalizedPointSchema,
  rationale: z.object({ hard: z.string(), sticky: z.string(), corrosive: z.string() }),
});
export type ScanComponent = z.infer<typeof ScanComponentSchema>;

export const DriversSchema = z.object({
  hard: z.string(),
  sticky: z.string(),
  corrosive: z.string(),
});

export const ExplanationsSchema = z.object({
  summary: z.string(),
  hard: z.string(),
  sticky: z.string(),
  corrosive: z.string(),
});
export type Explanations = z.infer<typeof ExplanationsSchema>;

export const SafeSwapSchema = z.object({
  record_id: z.string(),
  name: z.string(),
  verdict: VerdictSchema,
});
export type SafeSwap = z.infer<typeof SafeSwapSchema>;

/** Prompt §6.4 — what the results card renders and what gets logged. */
export const ScanResultSchema = z.object({
  scan_id: z.string(),
  dish: z.object({
    name: z.string(),
    category: DishCategorySchema,
    name_editable_hint: z.boolean(),
    record_id: z.string().nullable(),
    confidence: z.number().min(0).max(1),
  }),
  verdict: VerdictSchema,
  /** Personalized dish scores. */
  scores: ScoresSchema,
  raw_scores: ScoresSchema,
  braces_score_10: z.number().int().min(0).max(10),
  /** Name of the component that produced each metric's max. */
  drivers: DriversSchema,
  /** The metric named in the summary: highest personalized score, ties Hard > Sticky > Corrosive. */
  summary_driver: z.enum(METRICS),
  explanations: ExplanationsSchema,
  components: z.array(ScanComponentSchema),
  has_provisional: z.boolean(),
  /** Metrics whose driver is provisional (scan-estimated) — these tiles show the "estimated" micro-label. */
  provisional_metrics: z.array(z.enum(METRICS)).default([]),
  safe_swaps: z.array(SafeSwapSchema),
  candidates: z.array(CandidateSchema).default([]),
  variants: z.array(CandidateSchema).default([]),
  profile_used: BracesProfileSchema,
  timings_ms: z.object({
    preprocess: z.number(),
    upload: z.number(),
    identify: z.number(),
    score: z.number(),
    total: z.number(),
  }),
  images: z.object({
    thumb: z.string().nullable(),
    original: z.string().nullable(),
  }),
  /** Set when the scan was captured while the model/database were not yet available. */
  queued: z.boolean().default(false),
});
export type ScanResult = z.infer<typeof ScanResultSchema>;
