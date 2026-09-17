import { createWriteStream, existsSync, mkdirSync, statSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { CACHE_DIR, HF_BASE, MODELS_DIR, MODEL_ID, TEXT_FILES, VISION_FILES } from "./model-paths.js";

/**
 * `npm run model:fetch` — one-time download of the free MobileCLIP weights (Apple, ONNX port by Xenova).
 *   Source Code/Web App/public/models/Xenova/mobileclip_s0/{config.json, preprocessor_config.json, onnx/vision_model_fp16.onnx}
 *   .cache/models/Xenova/mobileclip_s0/{tokenizer.json, tokenizer_config.json, onnx/text_model.onnx}   (build-time only)
 * The ONNX Runtime WASM files are bundled by Vite from node_modules, so nothing is fetched from a CDN at runtime.
 */
async function download(relPath: string, destDir: string): Promise<void> {
  const dest = join(destDir, MODEL_ID, relPath);
  if (existsSync(dest) && statSync(dest).size > 0) {
    console.log(`  ✓ ${relPath} (cached, ${(statSync(dest).size / 1024 / 1024).toFixed(1)} MB)`);
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  // Reuse a copy already sitting in the other directory (cache ↔ public) before hitting the network.
  const other = join(destDir === CACHE_DIR ? MODELS_DIR : CACHE_DIR, MODEL_ID, relPath);
  if (existsSync(other) && statSync(other).size > 0) {
    copyFileSync(other, dest);
    console.log(`  ✓ ${relPath} (copied, ${(statSync(dest).size / 1024 / 1024).toFixed(1)} MB)`);
    return;
  }
  const url = `${HF_BASE}/${relPath}`;
  process.stdout.write(`  ↓ ${relPath} … `);
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url} → HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(dest));
  console.log(`${(statSync(dest).size / 1024 / 1024).toFixed(1)} MB`);
}

console.log(`Vision model → ${MODELS_DIR}`);
for (const f of VISION_FILES) await download(f, MODELS_DIR);
console.log(`Text model (build-time only) → ${CACHE_DIR}`);
for (const f of ["config.json", "preprocessor_config.json", ...TEXT_FILES]) await download(f, CACHE_DIR);
console.log("model:fetch done");
