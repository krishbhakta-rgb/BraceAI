import type { FoodCategory, Preparation } from "../contracts/common.js";
import type { FoodRecord } from "../contracts/foodRecord.js";
import { normalizeName } from "./normalize.js";
import { TrigramIndex } from "./trigram.js";

export interface SearchHit {
  record: FoodRecord;
  /** 1 for exact name/alias matches, trigram Jaccard otherwise. */
  score: number;
  via: "exact" | "alias" | "fuzzy";
}

export interface SearchOptions {
  limit?: number;
  minSimilarity?: number;
  /** Ties (and near-ties) are broken in favour of this category. */
  category?: FoodCategory;
  preparation?: Preparation;
}

/**
 * The typed data-access layer over the BraceAI Food Database (prompt §4.3).
 * The app, the generator, the validator and the review tool all go through this interface.
 */
export interface FoodRepository {
  readonly size: number;
  getById(id: string): FoodRecord | undefined;
  /** Exact canonical-name or alias match (case/accent/plural-insensitive). Name matches come before alias matches. */
  findExact(name: string, preparation?: Preparation): FoodRecord[];
  search(query: string, opts?: SearchOptions): SearchHit[];
  byCategory(category: FoodCategory): FoodRecord[];
  byVisualClass(visualClass: string): FoodRecord[];
  /** Sibling variants of a commercial product (same brand + product line), default variant first. */
  variantsOf(record: FoodRecord): FoodRecord[];
  all(): FoodRecord[];
  upsert(record: FoodRecord): void;
}

function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) {
    if (!list.includes(value)) list.push(value);
  } else map.set(key, [value]);
}

export class InMemoryFoodRepository implements FoodRepository {
  private readonly records = new Map<string, FoodRecord>();
  private readonly byName = new Map<string, string[]>();
  private readonly byAlias = new Map<string, string[]>();
  private readonly byCat = new Map<FoodCategory, string[]>();
  private readonly byClass = new Map<string, string[]>();
  private readonly byLine = new Map<string, string[]>();
  private readonly trigram = new TrigramIndex();
  /** trigram entry id → normalized string → record ids (an entry is shared by every record with that name/alias). */
  private readonly entryIds = new Map<string, number>();
  private readonly entryRecords: string[][] = [];

  constructor(records: Iterable<FoodRecord> = []) {
    for (const r of records) this.upsert(r);
  }

  get size(): number {
    return this.records.size;
  }

  getById(id: string): FoodRecord | undefined {
    return this.records.get(id);
  }

  private index(normalized: string, id: string, map: Map<string, string[]>): void {
    pushTo(map, normalized, id);
    let entry = this.entryIds.get(normalized);
    if (entry === undefined) {
      entry = this.trigram.add(normalized);
      this.entryIds.set(normalized, entry);
      this.entryRecords[entry] = [];
    }
    const list = this.entryRecords[entry]!;
    if (!list.includes(id)) list.push(id);
  }

  upsert(record: FoodRecord): void {
    const existing = this.records.get(record.id);
    this.records.set(record.id, record);
    if (existing) {
      // Names/aliases are append-only in the indexes; a re-upsert with the same name is a no-op there.
      // Category/class/line lists are rebuilt lazily by filtering on read (see byCategory).
    }
    this.index(normalizeName(record.name), record.id, this.byName);
    for (const a of record.aliases) this.index(normalizeName(a), record.id, this.byAlias);
    pushTo(this.byCat, record.category, record.id);
    if (record.visual_class) pushTo(this.byClass, record.visual_class, record.id);
    if (record.brand && record.product_line)
      pushTo(this.byLine, `${record.brand}|${record.product_line}`, record.id);
  }

  private resolve(ids: readonly string[] | undefined): FoodRecord[] {
    if (!ids) return [];
    const out: FoodRecord[] = [];
    for (const id of ids) {
      const r = this.records.get(id);
      if (r) out.push(r);
    }
    return out;
  }

  findExact(name: string, preparation?: Preparation): FoodRecord[] {
    const key = normalizeName(name);
    const hits = [...this.resolve(this.byName.get(key)), ...this.resolve(this.byAlias.get(key))];
    const seen = new Set<string>();
    return hits.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return preparation === undefined || r.preparation === preparation;
    });
  }

  search(query: string, opts: SearchOptions = {}): SearchHit[] {
    const limit = opts.limit ?? 10;
    const minSimilarity = opts.minSimilarity ?? 0.3;
    const key = normalizeName(query);
    if (!key) return [];
    const hits = new Map<string, SearchHit>();
    for (const r of this.resolve(this.byName.get(key))) hits.set(r.id, { record: r, score: 1, via: "exact" });
    for (const r of this.resolve(this.byAlias.get(key)))
      if (!hits.has(r.id)) hits.set(r.id, { record: r, score: 1, via: "alias" });
    for (const [entry, sim] of this.trigram.query(key, limit * 4, minSimilarity)) {
      for (const id of this.entryRecords[entry] ?? []) {
        const r = this.records.get(id);
        if (!r) continue;
        const prev = hits.get(id);
        if (!prev || prev.score < sim) hits.set(id, { record: r, score: sim, via: prev?.via ?? "fuzzy" });
      }
    }
    const boosted = [...hits.values()].map((h) => {
      let s = h.score;
      if (opts.category && h.record.category === opts.category) s += 0.05;
      if (opts.preparation && h.record.preparation === opts.preparation) s += 0.03;
      if (h.record.is_default_variant) s += 0.01;
      return { h, s };
    });
    boosted.sort((a, b) => b.s - a.s || a.h.record.name.localeCompare(b.h.record.name));
    return boosted.slice(0, limit).map((x) => x.h);
  }

  byCategory(category: FoodCategory): FoodRecord[] {
    return this.resolve(this.byCat.get(category)).filter((r) => r.category === category);
  }

  byVisualClass(visualClass: string): FoodRecord[] {
    return this.resolve(this.byClass.get(visualClass)).filter((r) => r.visual_class === visualClass);
  }

  variantsOf(record: FoodRecord): FoodRecord[] {
    if (!record.brand || !record.product_line) return [record];
    const list = this.resolve(this.byLine.get(`${record.brand}|${record.product_line}`));
    return list.sort((a, b) => Number(b.is_default_variant ?? false) - Number(a.is_default_variant ?? false) || a.name.localeCompare(b.name));
  }

  all(): FoodRecord[] {
    return [...this.records.values()];
  }
}
