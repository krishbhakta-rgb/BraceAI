/** Character trigrams of a normalized string, padded so word starts/ends count. */
export function trigrams(normalized: string): Set<string> {
  const out = new Set<string>();
  const words = normalized.split(" ").filter(Boolean);
  for (const w of words) {
    const padded = `  ${w} `;
    for (let i = 0; i + 3 <= padded.length; i++) out.add(padded.slice(i, i + 3));
  }
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const g of a) if (b.has(g)) inter++;
  return inter / (a.size + b.size - inter);
}

/**
 * Inverted trigram index over a list of strings. Built once; `query` returns the best
 * candidates by Jaccard similarity without scanning every entry.
 */
export class TrigramIndex {
  private readonly postings = new Map<string, number[]>();
  private readonly grams: Set<string>[] = [];

  add(normalized: string): number {
    const id = this.grams.length;
    const g = trigrams(normalized);
    this.grams.push(g);
    for (const t of g) {
      let list = this.postings.get(t);
      if (!list) {
        list = [];
        this.postings.set(t, list);
      }
      list.push(id);
    }
    return id;
  }

  get size(): number {
    return this.grams.length;
  }

  /** Returns `[entryId, similarity]` pairs, best first, with similarity ≥ `minSimilarity`. */
  query(normalized: string, limit = 10, minSimilarity = 0.3): Array<[number, number]> {
    const q = trigrams(normalized);
    if (q.size === 0) return [];
    const overlap = new Map<number, number>();
    for (const t of q) {
      const list = this.postings.get(t);
      if (!list) continue;
      for (const id of list) overlap.set(id, (overlap.get(id) ?? 0) + 1);
    }
    const scored: Array<[number, number]> = [];
    for (const [id, inter] of overlap) {
      const g = this.grams[id]!;
      const sim = inter / (q.size + g.size - inter);
      if (sim >= minSimilarity) scored.push([id, sim]);
    }
    scored.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    return scored.slice(0, limit);
  }
}
