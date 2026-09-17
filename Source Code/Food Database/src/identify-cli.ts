import {
  DEFAULT_PROFILE,
  InMemoryFoodRepository,
  buildClassTable,
  classifyEmbedding,
  decodeCompactDb,
  identificationGate,
  l2normalize,
  runPipeline,
  type ClassIndexMeta,
  type CompactDb,
  type VisualClassEntry,
} from "@braceai/core";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DB_DIR, MODELS_DIR, MODEL_ID, VISION_DTYPE } from "./model-paths.js";

/**
 * `npm run identify -- <image path>` — run the real on-device pipeline in Node:
 * MobileCLIP vision encoder → class ranking → IdentificationResult → rating pipeline.
 * Prints the top classes with probabilities so thresholds can be tuned on real photos.
 */
const file = process.argv[2];
if (!file) {
  console.error("usage: npm run identify -- <image path> [braces_type] [sensitivity]");
  process.exit(1);
}
// npm runs workspace scripts from the package folder; INIT_CWD is where the user typed the command.
const imagePath = resolve(process.env["INIT_CWD"] ?? process.cwd(), file);
if (!existsSync(imagePath)) {
  console.error(`no such file: ${imagePath}`);
  process.exit(1);
}
const profile = {
  braces_type: (process.argv[3] as typeof DEFAULT_PROFILE.braces_type) ?? DEFAULT_PROFILE.braces_type,
  sensitivity: (Number(process.argv[4]) || DEFAULT_PROFILE.sensitivity) as 1 | 2 | 3,
};

const t0 = Date.now();
const compact = JSON.parse(readFileSync(join(DB_DIR, "records.json"), "utf8")) as CompactDb;
const repo = new InMemoryFoodRepository(decodeCompactDb(compact));
const entries = JSON.parse(readFileSync(join(DB_DIR, "classes.json"), "utf8")) as VisualClassEntry[];
const meta = JSON.parse(readFileSync(join(DB_DIR, "classes.meta.json"), "utf8")) as ClassIndexMeta;
const binBuf = readFileSync(join(DB_DIR, "classes.i8.bin"));
const table = buildClassTable(entries, binBuf.buffer.slice(binBuf.byteOffset, binBuf.byteOffset + binBuf.byteLength), meta);
const tDb = Date.now();

const { AutoProcessor, CLIPVisionModelWithProjection, RawImage, env } = await import("@huggingface/transformers");
env.allowRemoteModels = false;
env.localModelPath = MODELS_DIR;
const processor = await AutoProcessor.from_pretrained(MODEL_ID);
const vision = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: VISION_DTYPE });
const tModel = Date.now();

const image = await RawImage.read(imagePath);
const inputs = await processor(image);
const { image_embeds } = await vision(inputs);
const embedding = l2normalize(new Float32Array((image_embeds.tolist() as number[][])[0]!));
const tEmbed = Date.now();

const { result, debug } = classifyEmbedding(embedding, table, repo);
console.log(`\n${imagePath}`);
console.log(`db load ${tDb - t0} ms · model load ${tModel - tDb} ms · embed ${tEmbed - tModel} ms`);
console.log(`non-food mass ${(debug.nonfood_probability * 100).toFixed(1)}% · family mass ${(debug.family_probability * 100).toFixed(1)}%`);
console.log("top classes:");
for (const t of debug.top) console.log(`  ${(t.probability * 100).toFixed(1).padStart(5)}%  sim ${t.similarity.toFixed(3)}  ${t.label}  (${t.id})`);
const gate = identificationGate(result);
console.log(`gate: ${gate}`);
if (result.is_food) {
  const scan = runPipeline({ scan_id: "cli", identification: result, profile, repo });
  console.log(`\n${scan.dish.name} → ${scan.verdict}  (H ${scan.scores.hard} · S ${scan.scores.sticky} · C ${scan.scores.corrosive})  braces score ${scan.braces_score_10}/10`);
  console.log(`  ${scan.explanations.summary}`);
  for (const line of [scan.explanations.hard, scan.explanations.sticky, scan.explanations.corrosive]) console.log(`  ${line}`);
  if (scan.components.length > 1) console.log(`  parts: ${scan.components.map((c) => `${c.name} [${c.verdict}]`).join(" · ")}`);
  if (result.variants.length) console.log(`  variants: ${result.variants.slice(0, 8).map((v) => v.name).join(" · ")}${result.variants.length > 8 ? " …" : ""}`);
  if (result.candidates.length) console.log(`  or maybe: ${result.candidates.map((c) => `${c.name} ${(c.confidence * 100).toFixed(0)}%`).join(" · ")}`);
  if (scan.safe_swaps.length) console.log(`  safe swaps: ${scan.safe_swaps.map((s) => s.name).join(" · ")}`);
} else {
  console.log("\nThat doesn't look like food.");
}
