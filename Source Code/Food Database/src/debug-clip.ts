import { resolve } from "node:path";
import { CACHE_DIR, MODELS_DIR, MODEL_ID, VISION_DTYPE } from "./model-paths.js";

/** Debug helper: run the model-card zero-shot recipe end to end on one image with a few prompts. */
const file = resolve(process.env["INIT_CWD"] ?? process.cwd(), process.argv[2] ?? "");
const dtype = (process.argv[3] as "q8" | "fp32" | "fp16" | undefined) ?? VISION_DTYPE;
const { AutoTokenizer, CLIPTextModelWithProjection, AutoProcessor, CLIPVisionModelWithProjection, RawImage, env } = await import("@huggingface/transformers");
env.allowRemoteModels = false;

env.localModelPath = CACHE_DIR;
const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);
const textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL_ID, { dtype: "fp32" });

env.localModelPath = dtype === VISION_DTYPE ? MODELS_DIR : CACHE_DIR;
const processor = await AutoProcessor.from_pretrained(MODEL_ID);
const vision = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype });

const prompts = ["a photo of pancakes", "a stack of pancakes with blueberries and maple syrup", "a photo of a cat", "a black image", "a phone screen", "a photo of pizza", "a photo of a hamburger"];
const textInputs = tokenizer(prompts, { padding: "max_length", truncation: true });
const { text_embeds } = await textModel(textInputs);
const T = text_embeds.normalize().tolist() as number[][];

const image = await RawImage.read(file);
console.log(`image ${image.width}x${image.height} channels=${image.channels}`);
const inputs = await processor(image);
console.log(`pixel_values dims ${JSON.stringify(inputs.pixel_values.dims)} dtype ${inputs.pixel_values.type}`);
const { image_embeds } = await vision(inputs);
const I = (image_embeds.normalize().tolist() as number[][])[0]!;
console.log(`image embedding dim ${I.length}, first 5: ${I.slice(0, 5).map((x) => x.toFixed(4)).join(", ")}`);
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const logits = T.map((t) => 100 * dot(I, t));
const max = Math.max(...logits);
const exps = logits.map((l) => Math.exp(l - max));
const sum = exps.reduce((a, b) => a + b, 0);
prompts.forEach((p, i) => console.log(`  ${((exps[i]! / sum) * 100).toFixed(1).padStart(5)}%  sim ${(logits[i]! / 100).toFixed(3)}  ${p}`));
