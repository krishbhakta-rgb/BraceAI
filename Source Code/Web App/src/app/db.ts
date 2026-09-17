import { InMemoryFoodRepository, decodeCompactDb, type CompactDb, type FoodRecord } from "@braceai/core";
import { listProvisionalRecords } from "./storage.js";
import { setState } from "./store.js";

/** Base URL for static assets (works at "/", "/repo/" on Pages, and "./" in the single-file build). */
export const BASE = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

let repoPromise: Promise<InMemoryFoodRepository> | null = null;

/**
 * The bundled BraceAI Food Database plus any provisional records this device created
 * (scan estimates, user foods). Loaded once, kept in memory.
 */
export function getRepository(): Promise<InMemoryFoodRepository> {
  if (!repoPromise) {
    setState({ db: "loading" });
    repoPromise = (async () => {
      try {
        const res = await fetch(`${BASE}db/records.json`);
        if (!res.ok) throw new Error(`records.json → HTTP ${res.status}`);
        const compact = (await res.json()) as CompactDb;
        const records = decodeCompactDb(compact);
        const repo = new InMemoryFoodRepository(records);
        let provisional: FoodRecord[] = [];
        try {
          provisional = await listProvisionalRecords();
        } catch {
          /* IndexedDB unavailable (private mode) — bundled data still works */
        }
        for (const r of provisional) repo.upsert(r);
        setState({ db: "ready" });
        return repo;
      } catch (e) {
        setState({ db: "error" });
        repoPromise = null;
        throw e;
      }
    })();
  }
  return repoPromise;
}
