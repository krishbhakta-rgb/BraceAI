import {
  buildClassTable,
  classifyEmbedding,
  l2normalize,
  type ClassIndexMeta,
  type ClassTable,
  type ClassifyDebug,
  type IdentificationResult,
  type VisualClassEntry,
} from "@braceai/core";
import { BASE, getRepository } from "./db.js";
import type { WorkerRequest, WorkerResponse } from "./identify.worker.js";
import { setState } from "./store.js";

export const MODEL_ID = "Xenova/mobileclip_s0";
export const MODEL_DTYPE = "fp16" as const;

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let tablePromise: Promise<ClassTable | null> | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (v: { data: Float32Array; ms: number }) => void; reject: (e: Error) => void }>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./identify.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      switch (msg.type) {
        case "progress":
          setState({ modelProgress: msg.progress });
          break;
        case "ready":
          setState({ model: "ready", modelProgress: 1 });
          break;
        case "embedding": {
          const p = pending.get(msg.id);
          if (p) {
            pending.delete(msg.id);
            p.resolve({ data: msg.data, ms: msg.ms });
          }
          break;
        }
        case "error": {
          if (msg.id !== undefined) {
            const p = pending.get(msg.id);
            if (p) {
              pending.delete(msg.id);
              p.reject(new Error(msg.message));
            }
          } else {
            setState({ model: "error" });
            ready = null;
          }
          break;
        }
      }
    };
    worker.onerror = () => {
      setState({ model: "error" });
      ready = null;
    };
  }
  return worker;
}

/** The class index shipped next to the database. Null when the index is missing or stale (search-only mode). */
export function getClassTable(): Promise<ClassTable | null> {
  if (!tablePromise) {
    tablePromise = (async () => {
      try {
        const [entriesRes, metaRes, binRes] = await Promise.all([
          fetch(`${BASE}db/classes.json`),
          fetch(`${BASE}db/classes.meta.json`),
          fetch(`${BASE}db/classes.i8.bin`),
        ]);
        if (!entriesRes.ok || !metaRes.ok || !binRes.ok) return null;
        const entries = (await entriesRes.json()) as VisualClassEntry[];
        const meta = (await metaRes.json()) as ClassIndexMeta;
        const bin = await binRes.arrayBuffer();
        return buildClassTable(entries, bin, meta);
      } catch (e) {
        console.warn("class index unavailable:", e);
        return null;
      }
    })();
  }
  return tablePromise;
}

/**
 * Start loading the model (the prompt's "pre-warm when the camera opens"). Safe to call repeatedly.
 * On the first ever visit this downloads ~32 MB (model + ONNX runtime); the PWA caches it afterwards.
 */
export function warmModel(): Promise<void> {
  if (!ready) {
    setState((s) => ({ model: s.model === "ready" ? "ready" : "loading" }));
    ready = new Promise<void>((resolve, reject) => {
      const w = getWorker();
      const onMsg = (e: MessageEvent<WorkerResponse>) => {
        if (e.data.type === "ready") {
          w.removeEventListener("message", onMsg);
          resolve();
        } else if (e.data.type === "error" && e.data.id === undefined) {
          w.removeEventListener("message", onMsg);
          reject(new Error(e.data.message));
        }
      };
      w.addEventListener("message", onMsg);
      const req: WorkerRequest = { type: "warm", base: new URL(BASE, location.href).href, modelId: MODEL_ID, dtype: MODEL_DTYPE };
      w.postMessage(req);
    });
    ready.catch(() => {
      ready = null;
    });
    void getClassTable();
    void getRepository();
  }
  return ready;
}

export function embedImage(blob: Blob): Promise<{ data: Float32Array; ms: number }> {
  const w = getWorker();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    const req: WorkerRequest = { type: "embed", id, blob };
    w.postMessage(req);
  });
}

export interface IdentifyOutcome {
  result: IdentificationResult;
  debug: ClassifyDebug;
  ms: number;
}

/** Full Stage 2: image → embedding (worker) → ranked classes → IdentificationResult (main thread). */
export async function identify(blob: Blob, signal?: AbortSignal): Promise<IdentifyOutcome> {
  await warmModel();
  const [table, repo] = await Promise.all([getClassTable(), getRepository()]);
  if (!table) throw new Error("class index unavailable");
  if (signal?.aborted) throw new DOMException("aborted", "AbortError");
  const t0 = performance.now();
  const { data } = await embedImage(blob);
  if (signal?.aborted) throw new DOMException("aborted", "AbortError");
  const embedding = l2normalize(data);
  const { result, debug } = classifyEmbedding(embedding, table, repo);
  return { result, debug, ms: performance.now() - t0 };
}
