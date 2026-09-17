import {
  componentsFor,
  identificationGate,
  provisionalRecordsFor,
  runPipeline,
  type FoodRecord,
  type IdentificationResult,
  type ScanResult,
} from "@braceai/core";
import { hashBlob, makeDerivatives, type Rect } from "../camera/capture.js";
import { getRepository } from "./db.js";
import { identify } from "./identify.js";
import { enqueueScan, saveProvisionalRecord } from "./storage.js";
import { getState, setState, type ScanSession } from "./store.js";

/** Prompt §3.6: abort at 8 s and show the failure sheet. */
export const ANALYSIS_TIMEOUT_MS = 8000;

let controller: AbortController | null = null;
const identCache = new Map<string, { at: number; result: IdentificationResult }>();

export function newScanId(): string {
  return typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function cancelAnalysis(): void {
  controller?.abort();
  controller = null;
}

function patchSession(patch: Partial<ScanSession>): void {
  setState((s) => (s.session ? { session: { ...s.session, ...patch } } : {}));
}

/** Stages 3–8 for an identification, against the current profile. Pure and instant. */
export async function score(identification: IdentificationResult, scan_id: string, timings: { preprocess: number; identify: number }): Promise<ScanResult> {
  const repo = await getRepository();
  const result = runPipeline({ scan_id, identification, profile: getState().profile, repo, timings: { ...timings, upload: 0 } });
  // Prompt §4.4.5: estimated components become provisional records so the next scan hits the database.
  for (const rec of provisionalRecordsFor(result.components, scan_id, identification.dish.confidence, repo)) {
    repo.upsert(rec);
    void saveProvisionalRecord(rec).catch(() => undefined);
  }
  return result;
}

/**
 * The whole path after the shutter (prompt §4.1): preprocess → identify → gate → score.
 * `original` may still be in flight when this starts; the frozen frame is already on screen.
 */
export async function analyze(session: ScanSession, original: Blob, viewfinder: Rect | null): Promise<void> {
  cancelAnalysis();
  controller = new AbortController();
  const { signal } = controller;
  const timeout = window.setTimeout(() => controller?.abort(), ANALYSIS_TIMEOUT_MS);
  setState({ session: { ...session, phase: "analyzing", original } });

  try {
    const d = await makeDerivatives(original, viewfinder);
    if (signal.aborted) return;
    patchSession({ inference: d.inference, thumb: d.thumb, timings: { preprocess: d.ms, identify: 0 } });

    // Offline + model not yet cached → queue instead of failing (prompt §3.8).
    if (!getState().online && getState().model !== "ready") {
      await enqueueScan({ scan_id: session.scan_id, inference: d.inference, frame: original, captured_at: session.captured_at, source: session.source });
      patchSession({ phase: "queued" });
      return;
    }

    const hash = await hashBlob(d.inference);
    let identification: IdentificationResult;
    let identifyMs = 0;
    const cached = identCache.get(hash);
    if (cached && Date.now() - cached.at < 24 * 3600 * 1000) {
      identification = cached.result;
    } else {
      const out = await identify(d.inference, signal);
      identification = out.result;
      identifyMs = out.ms;
      identCache.set(hash, { at: Date.now(), result: identification });
    }
    if (signal.aborted) return;
    window.clearTimeout(timeout);

    const gate = identificationGate(identification);
    patchSession({ identification, timings: { preprocess: d.ms, identify: identifyMs } });
    if (gate === "not-food") {
      patchSession({ phase: "not-food" });
      return;
    }
    if (gate === "pick") {
      patchSession({ phase: "pick" });
      return;
    }
    const result = await score(identification, session.scan_id, { preprocess: d.ms, identify: identifyMs });
    patchSession({ result, phase: "done" });
  } catch (e) {
    window.clearTimeout(timeout);
    if ((e as { name?: string }).name === "AbortError" || signal.aborted) {
      // Cancelled by the user (return to camera) or timed out (failure sheet).
      if (getState().session?.phase === "analyzing" && !controller) return;
      patchSession({ phase: "failed", error: "timeout" });
      return;
    }
    console.error("analysis failed", e);
    patchSession({ phase: "failed", error: e instanceof Error ? e.message : String(e) });
  } finally {
    if (controller?.signal === signal) controller = null;
  }
}

/** The user picked a food (Pick sheet, candidate chip, variant chip, search). Re-score instantly. */
export async function chooseRecord(record: FoodRecord): Promise<void> {
  const repo = await getRepository();
  const s = getState().session;
  if (!s) return;
  const identification: IdentificationResult = {
    is_food: true,
    dish: { name: record.name, category: s.identification?.dish.category ?? "snack", confidence: 1, record_id: record.id },
    portion: { count: 1, unit: "serving", confidence: 0.5 },
    components: componentsFor(record, repo, 1),
    candidates: s.identification?.candidates.filter((c) => c.record_id !== record.id) ?? [],
    variants: s.identification?.variants ?? [],
  };
  // Keep sibling variants when the pick is one of them; otherwise recompute from the new record.
  if (!identification.variants.some((v) => v.record_id === record.id)) {
    const siblings = repo.variantsOf(record);
    identification.variants = siblings.length > 1 ? siblings.map((v) => ({ record_id: v.id, name: v.variant ?? v.name, confidence: v.id === record.id ? 1 : 0.5 })) : [];
  }
  const result = await score(identification, s.scan_id, s.timings);
  patchSession({ identification, result, phase: "done" });
}

/** Profile changed (Settings): re-rate the current result deterministically. */
export async function rescoreCurrent(): Promise<void> {
  const s = getState().session;
  if (!s?.identification || s.phase !== "done") return;
  const result = await score(s.identification, s.scan_id, s.timings);
  patchSession({ result });
}
