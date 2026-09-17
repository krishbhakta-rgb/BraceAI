import { l2normalize, quantizeRow, sha256Hex } from "@braceai/core";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { VisualClass } from "./types.js";
import { CACHE_DIR, DB_DIR, MODEL_ID, TEXT_DTYPE } from "./model-paths.js";

/**
 * `npm run db:embed` — embed every visual class's prompts with the MobileCLIP TEXT encoder
 * (build time only, ~160 MB fp32 model cached under .cache/) and write the int8 class matrix the
 * browser ranks image embeddings against. Layout of classes.i8.bin:
 *   [count × dim int8 rows][count × float32 per-row scales]
 * classes.meta.json records dim/count/model and a hash of the class ids so the app can detect a stale index.
 */
const classesPath = join(DB_DIR, "classes.json");
if (!existsSync(classesPath)) {
  console.error("classes.json not found — run `npm run db:build` first");
  process.exit(1);
}
const textModelPath = join(CACHE_DIR, MODEL_ID, "onnx", `text_model${TEXT_DTYPE === "fp32" ? "" : "_" + TEXT_DTYPE}.onnx`);
if (!existsSync(textModelPath)) {
  console.error(`text model not found at ${textModelPath} — run \`npm run model:fetch\` first`);
  process.exit(1);
}

const classes = JSON.parse(readFileSync(classesPath, "utf8")) as VisualClass[];
console.log(`embedding ${classes.length} classes (${classes.reduce((n, c) => n + c.prompts.length, 0)} prompts) with ${MODEL_ID} text encoder…`);

const { AutoTokenizer, CLIPTextModelWithProjection, env } = await import("@huggingface/transformers");
env.allowRemoteModels = false;
env.localModelPath = CACHE_DIR;
const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);
const textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL_ID, { dtype: TEXT_DTYPE });

// Embed all prompts in batches, then average per class.
const prompts: string[] = [];
const owner: number[] = [];
classes.forEach((c, i) => c.prompts.forEach((p) => { prompts.push(p); owner.push(i); }));

let dim = 0;
const sums: Float32Array[] = [];
const BATCH = 64;
const t0 = Date.now();
for (let start = 0; start < prompts.length; start += BATCH) {
  const batch = prompts.slice(start, start + BATCH);
  const inputs = tokenizer(batch, { padding: "max_length", truncation: true });
  const { text_embeds } = await textModel(inputs);
  const normalized = text_embeds.normalize().tolist() as number[][];
  for (let j = 0; j < normalized.length; j++) {
    const row = normalized[j]!;
    if (!dim) dim = row.length;
    const cls = owner[start + j]!;
    if (!sums[cls]) sums[cls] = new Float32Array(dim);
    const acc = sums[cls]!;
    for (let k = 0; k < dim; k++) acc[k] = acc[k]! + row[k]!;
  }
  if ((start / BATCH) % 10 === 0) process.stdout.write(`\r  ${Math.min(start + BATCH, prompts.length)}/${prompts.length} prompts (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
process.stdout.write("\n");

const count = classes.length;
const matrix = new Int8Array(count * dim);
const scales = new Float32Array(count);
for (let i = 0; i < count; i++) {
  const avg = l2normalize(sums[i] ?? new Float32Array(dim));
  const { q, scale } = quantizeRow(avg);
  matrix.set(q, i * dim);
  scales[i] = scale;
}

const bin = new Uint8Array(matrix.byteLength + scales.byteLength);
bin.set(new Uint8Array(matrix.buffer), 0);
bin.set(new Uint8Array(scales.buffer), matrix.byteLength);
writeFileSync(join(DB_DIR, "classes.i8.bin"), bin);

const meta = {
  version: 1,
  model: MODEL_ID,
  dtype: TEXT_DTYPE,
  dim,
  count,
  ids_hash: sha256Hex(classes.map((c) => c.id).join("\n")),
  generated_at: new Date().toISOString(),
};
writeFileSync(join(DB_DIR, "classes.meta.json"), JSON.stringify(meta));
console.log(`db:embed → ${count} classes × ${dim} dims, ${(bin.byteLength / 1024 / 1024).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
