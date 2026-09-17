import type { Correction, FoodRecord, ScanResult } from "@braceai/core";
import { openDB, type DBSchema, type IDBPDatabase } from "idb";

/** A logged or queued scan as stored on this device. */
export interface StoredScan {
  scan_id: string;
  logged_at: string;
  day: string; // YYYY-MM-DD local
  result: ScanResult;
  thumb: Blob | null;
  original: Blob | null;
  status: "logged" | "queued";
}

interface BraceDB extends DBSchema {
  scans: { key: string; value: StoredScan; indexes: { by_day: string } };
  corrections: { key: string; value: Correction & { record_id: string | null } };
  provisional: { key: string; value: FoodRecord };
  queue: { key: string; value: { scan_id: string; inference: Blob; frame: Blob; captured_at: string; source: "camera" | "gallery" } };
}

let dbPromise: Promise<IDBPDatabase<BraceDB>> | null = null;
function db(): Promise<IDBPDatabase<BraceDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BraceDB>("braceai", 1, {
      upgrade(d) {
        const scans = d.createObjectStore("scans", { keyPath: "scan_id" });
        scans.createIndex("by_day", "day");
        d.createObjectStore("corrections", { keyPath: "scan_id" });
        d.createObjectStore("provisional", { keyPath: "id" });
        d.createObjectStore("queue", { keyPath: "scan_id" });
      },
    });
  }
  return dbPromise;
}

export function localDay(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function saveScan(scan: StoredScan): Promise<void> {
  await (await db()).put("scans", scan);
}
export async function getScan(scanId: string): Promise<StoredScan | undefined> {
  return (await db()).get("scans", scanId);
}
export async function deleteScan(scanId: string): Promise<void> {
  await (await db()).delete("scans", scanId);
}
export async function listScansForDay(day: string): Promise<StoredScan[]> {
  const all = await (await db()).getAllFromIndex("scans", "by_day", day);
  return all.sort((a, b) => b.logged_at.localeCompare(a.logged_at));
}
export async function listRecentScans(limit = 20): Promise<StoredScan[]> {
  const all = await (await db()).getAll("scans");
  return all.sort((a, b) => b.logged_at.localeCompare(a.logged_at)).slice(0, limit);
}

export async function saveCorrection(c: Correction & { record_id: string | null }): Promise<void> {
  await (await db()).put("corrections", c);
}
export async function listCorrections(): Promise<Array<Correction & { record_id: string | null }>> {
  return (await db()).getAll("corrections");
}

export async function saveProvisionalRecord(r: FoodRecord): Promise<void> {
  await (await db()).put("provisional", r);
}
export async function listProvisionalRecords(): Promise<FoodRecord[]> {
  return (await db()).getAll("provisional");
}
export async function deleteProvisionalRecord(id: string): Promise<void> {
  await (await db()).delete("provisional", id);
}

export async function enqueueScan(item: BraceDB["queue"]["value"]): Promise<void> {
  await (await db()).put("queue", item);
}
export async function listQueue(): Promise<Array<BraceDB["queue"]["value"]>> {
  return (await db()).getAll("queue");
}
export async function dequeueScan(scanId: string): Promise<void> {
  await (await db()).delete("queue", scanId);
}

/** `onClearCacheTap()`: drop cached photos, keep ratings. */
export async function clearPhotoCache(): Promise<number> {
  const d = await db();
  const all = await d.getAll("scans");
  let n = 0;
  for (const s of all) {
    if (s.original) {
      n++;
      await d.put("scans", { ...s, original: null });
    }
  }
  return n;
}
