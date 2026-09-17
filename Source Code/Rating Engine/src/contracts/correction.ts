import { z } from "zod";
import { ScoreSchema } from "./common.js";

/** Prompt §6.5 — from `onSubmitCorrectionTap()`. */
export const CorrectionSchema = z.object({
  scan_id: z.string(),
  submitted_at: z.string(),
  wrong_food: z.boolean(),
  corrected_dish_name: z.string().optional(),
  corrected_components: z
    .array(z.object({ name: z.string(), record_id: z.string().nullable() }))
    .default([]),
  /** Only the metrics the user dragged. */
  overrides: z
    .object({
      hard: ScoreSchema.optional(),
      sticky: ScoreSchema.optional(),
      corrosive: ScoreSchema.optional(),
    })
    .default({}),
  note: z.string().max(500).default(""),
  consent_to_store_image: z.boolean().default(false),
});
export type Correction = z.infer<typeof CorrectionSchema>;
export type CorrectionInput = z.input<typeof CorrectionSchema>;
