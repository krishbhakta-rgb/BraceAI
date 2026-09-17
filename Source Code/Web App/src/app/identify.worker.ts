/// <reference lib="webworker" />
/**
 * The only place the neural network runs. Loads the self-hosted MobileCLIP vision encoder with
 * transformers.js (ONNX Runtime WASM) and turns an image blob into a 512-d embedding.
 * Everything else — ranking, database, scoring — stays on the main thread in pure TypeScript.
 */
import type { PreTrainedModel, Processor } from "@huggingface/transformers";

export type WorkerRequest =
  | { type: "warm"; base: string; modelId: string; dtype: "fp16" | "fp32" | "q4" }
  | { type: "embed"; id: number; blob: Blob };

export type WorkerResponse =
  | { type: "progress"; progress: number; file?: string }
  | { type: "ready"; ms: number }
  | { type: "error"; id?: number; message: string }
  | { type: "embedding"; id: number; data: Float32Array; ms: number };

let loading: Promise<{ processor: Processor; model: PreTrainedModel; RawImage: typeof import("@huggingface/transformers").RawImage }> | null = null;

function post(msg: WorkerResponse, transfer: Transferable[] = []): void {
  (self as unknown as Worker).postMessage(msg, transfer);
}

async function load(base: string, modelId: string, dtype: "fp16" | "fp32" | "q4") {
  const t0 = performance.now();
  const tf = await import("@huggingface/transformers");
  const { env, AutoProcessor, CLIPVisionModelWithProjection, RawImage } = tf;
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = `${base}models/`;
  // ONNX Runtime's WASM + loader are bundled by Vite as hashed assets next to this worker (and
  // precached by the PWA), so nothing is fetched from a CDN at runtime.
  // No SharedArrayBuffer on plain static hosting (no COOP/COEP), so single-threaded WASM.
  env.backends.onnx.wasm!.numThreads = 1;
  env.backends.onnx.wasm!.proxy = false;

  const files = new Map<string, number>();
  const progress_callback = (p: { status: string; file?: string; progress?: number }) => {
    if (p.status === "progress" && p.file && typeof p.progress === "number") {
      files.set(p.file, p.progress);
      let sum = 0;
      for (const v of files.values()) sum += v;
      post({ type: "progress", progress: sum / files.size, file: p.file });
    }
  };
  const processor = await AutoProcessor.from_pretrained(modelId, { progress_callback });
  const model = await CLIPVisionModelWithProjection.from_pretrained(modelId, { dtype, device: "wasm", progress_callback });
  post({ type: "ready", ms: performance.now() - t0 });
  return { processor, model, RawImage };
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  try {
    if (msg.type === "warm") {
      if (!loading) loading = load(msg.base, msg.modelId, msg.dtype);
      await loading;
      return;
    }
    if (msg.type === "embed") {
      if (!loading) throw new Error("model not warmed");
      const { processor, model, RawImage } = await loading;
      const t0 = performance.now();
      const image = await RawImage.fromBlob(msg.blob);
      const inputs = await processor(image);
      const out = (await model(inputs)) as { image_embeds: { data: Float32Array | Float16Array | number[]; dims: number[] } };
      const raw = out.image_embeds.data;
      const data = raw instanceof Float32Array ? new Float32Array(raw) : Float32Array.from(raw as ArrayLike<number>);
      post({ type: "embedding", id: msg.id, data, ms: performance.now() - t0 }, [data.buffer]);
    }
  } catch (err) {
    loading = null;
    post({ type: "error", ...(msg.type === "embed" ? { id: msg.id } : {}), message: err instanceof Error ? err.message : String(err) });
  }
};
