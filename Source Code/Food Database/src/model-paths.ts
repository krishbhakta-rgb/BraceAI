import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Where model files live, shared by fetch-model, embed and the identify CLI. */
export const MODEL_ID = "Xenova/mobileclip_s0";
export const HF_BASE = `https://huggingface.co/${MODEL_ID}/resolve/main`;
/**
 * Vision model dtype shipped to the browser. `fp16` -> `onnx/vision_model_fp16.onnx` (21.8 MB).
 * Verified 2026-09-17: the 8-bit exports (`q8`/`uint8`) of this model are broken (every photo
 * classifies as "a black image"); fp16, fp32 and q4 are correct. See Documentation/BUILD-NOTES.md D16.
 */
export const VISION_DTYPE = "fp16" as const;
/** Text model dtype used once at build time to embed class prompts. */
export const TEXT_DTYPE = "fp32" as const;

const here = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = join(here, "..", "..", "..");
export const WEB_PUBLIC = join(REPO_ROOT, "Source Code", "Web App", "public");
/** transformers.js `localModelPath`: files live at `<models>/<MODEL_ID>/...`. */
export const MODELS_DIR = join(WEB_PUBLIC, "models");
export const DB_DIR = join(WEB_PUBLIC, "db");
/** Build-time-only files (text model) are cached here, gitignored. */
export const CACHE_DIR = join(REPO_ROOT, ".cache", "models");

export const DTYPE_SUFFIX: Record<string, string> = {
  fp32: "",
  fp16: "_fp16",
  q8: "_quantized",
  int8: "_int8",
  uint8: "_uint8",
  q4: "_q4",
};

/** Files the browser needs for the vision side. */
export const VISION_FILES = ["config.json", "preprocessor_config.json", `onnx/vision_model${DTYPE_SUFFIX[VISION_DTYPE]}.onnx`];
/** Extra files the build-time text side needs. */
export const TEXT_FILES = ["tokenizer.json", "tokenizer_config.json", `onnx/text_model${DTYPE_SUFFIX[TEXT_DTYPE]}.onnx`];
