/**
 * Zero-shot ranking math shared by the web app and the Node CLI. No model here — callers
 * supply an L2-normalized image embedding; class embeddings come from the build-time
 * `db:embed` step as an int8 matrix with one scale per row.
 */

export interface ClassEmbeddings {
  /** Row-major int8 matrix, `count × dim`. */
  data: Int8Array;
  /** Per-row dequantization scale (`x ≈ q × scale`). */
  scales: Float32Array;
  count: number;
  dim: number;
}

export interface RankedClass {
  index: number;
  /** Cosine similarity in [-1, 1]. */
  similarity: number;
  /** Softmax probability over all classes with the CLIP logit scale. */
  probability: number;
}

/** MobileCLIP / CLIP use exp(4.6052) ≈ 100 as the logit scale. */
export const CLIP_LOGIT_SCALE = 100;

export function l2normalize(v: Float32Array): Float32Array {
  let sum = 0;
  for (let i = 0; i < v.length; i++) sum += v[i]! * v[i]!;
  const inv = sum > 0 ? 1 / Math.sqrt(sum) : 0;
  const out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) out[i] = v[i]! * inv;
  return out;
}

/** Quantize a normalized embedding row to int8 with a per-row scale. */
export function quantizeRow(v: Float32Array): { q: Int8Array; scale: number } {
  let max = 0;
  for (let i = 0; i < v.length; i++) max = Math.max(max, Math.abs(v[i]!));
  const scale = max > 0 ? max / 127 : 1;
  const q = new Int8Array(v.length);
  for (let i = 0; i < v.length; i++) q[i] = Math.max(-127, Math.min(127, Math.round(v[i]! / scale)));
  return { q, scale };
}

/** Cosine similarity of `image` against every class row, in class order. */
export function similarities(image: Float32Array, classes: ClassEmbeddings): Float32Array {
  const { data, scales, count, dim } = classes;
  if (image.length !== dim) throw new Error(`embedding dim ${image.length} ≠ class dim ${dim}`);
  const out = new Float32Array(count);
  for (let c = 0; c < count; c++) {
    const off = c * dim;
    let dot = 0;
    for (let i = 0; i < dim; i++) dot += data[off + i]! * image[i]!;
    out[c] = dot * scales[c]!;
  }
  return out;
}

export function softmax(logits: Float32Array): Float32Array {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i]! > max) max = logits[i]!;
  const out = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i]! - max);
    out[i] = e;
    sum += e;
  }
  for (let i = 0; i < out.length; i++) out[i] = out[i]! / sum;
  return out;
}

/** Rank every class for an image embedding; best first. */
export function rankClasses(image: Float32Array, classes: ClassEmbeddings, topK = 10, logitScale = CLIP_LOGIT_SCALE): RankedClass[] {
  const sims = similarities(image, classes);
  const logits = new Float32Array(sims.length);
  for (let i = 0; i < sims.length; i++) logits[i] = sims[i]! * logitScale;
  const probs = softmax(logits);
  const idx = Array.from({ length: sims.length }, (_, i) => i);
  idx.sort((a, b) => sims[b]! - sims[a]! || a - b);
  return idx.slice(0, topK).map((index) => ({ index, similarity: sims[index]!, probability: probs[index]! }));
}

/** Probability mass of a subset of classes (e.g. "all classes of this texture family"). */
export function massOf(probabilities: Float32Array, indices: Iterable<number>): number {
  let s = 0;
  for (const i of indices) s += probabilities[i] ?? 0;
  return s;
}
