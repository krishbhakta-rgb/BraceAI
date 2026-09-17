import { describe, expect, it } from "vitest";
import {
  buildClassTable,
  classifyEmbedding,
  goldenRepository,
  identificationGate,
  l2normalize,
  quantizeRow,
  rankClasses,
  sha256Hex,
  softmax,
  type ClassEmbeddings,
  type VisualClassEntry,
} from "../src/index.js";

const DIM = 8;

/** Deterministic pseudo-random unit vector per seed. */
function vec(seed: number): Float32Array {
  const v = new Float32Array(DIM);
  let x = seed * 9301 + 49297;
  for (let i = 0; i < DIM; i++) {
    x = (x * 233280 + 1) % 2147483647;
    v[i] = (x % 1000) / 500 - 1;
  }
  return l2normalize(v);
}

function embeddings(rows: Float32Array[]): ClassEmbeddings {
  const data = new Int8Array(rows.length * DIM);
  const scales = new Float32Array(rows.length);
  rows.forEach((r, i) => {
    const { q, scale } = quantizeRow(r);
    data.set(q, i * DIM);
    scales[i] = scale;
  });
  return { data, scales, count: rows.length, dim: DIM };
}

describe("ranking math", () => {
  it("softmax sums to one and preserves order", () => {
    const p = softmax(new Float32Array([1, 2, 3]));
    expect(Math.abs(p.reduce((a, b) => a + b, 0) - 1)).toBeLessThan(1e-6);
    expect(p[2]!).toBeGreaterThan(p[1]!);
  });

  it("int8 quantization keeps cosine similarity within ~1%", () => {
    const a = vec(1);
    const cls = embeddings([a, vec(2), vec(3)]);
    const ranked = rankClasses(a, cls, 3);
    expect(ranked[0]!.index).toBe(0);
    expect(ranked[0]!.similarity).toBeGreaterThan(0.99);
  });

  it("ranks the nearest class first with a peaked probability", () => {
    const rows = [vec(10), vec(11), vec(12), vec(13)];
    const query = l2normalize(new Float32Array(rows[2]!.map((x, i) => x + 0.05 * rows[0]![i]!)));
    const ranked = rankClasses(query, embeddings(rows), 4);
    expect(ranked[0]!.index).toBe(2);
    expect(ranked[0]!.probability).toBeGreaterThan(0.9);
  });
});

describe("classifyEmbedding", () => {
  const repo = goldenRepository();
  const rec = (name: string) => repo.findExact(name)[0]!;
  const entries: VisualClassEntry[] = [
    { id: "gen:popcorn", kind: "generic", label: "popcorn", default_record_id: rec("popcorn").id, record_ids: [rec("popcorn").id], category: "popcorn", dish: "snack", family: "popcorn" },
    { id: "gen:almonds", kind: "generic", label: "almonds", default_record_id: rec("almonds").id, record_ids: [rec("almonds").id], category: "nuts-seeds", dish: "snack", family: "nuts" },
    { id: "gen:pancakes-syrup", kind: "generic", label: "pancakes with blueberries & syrup", default_record_id: rec("pancakes with blueberries & syrup").id, record_ids: [rec("pancakes with blueberries & syrup").id], category: "breakfast", dish: "meal", family: "composite" },
    { id: "nonfood:hand", kind: "nonfood", label: "hand", default_record_id: null, record_ids: [], category: null, dish: null, family: null },
  ];
  const rows = [vec(21), vec(22), vec(23), vec(24)];
  const table = { classes: entries, embeddings: embeddings(rows) };

  it("returns the winning record with candidates, and expands composites", () => {
    const { result, debug } = classifyEmbedding(rows[2]!, table, repo);
    expect(result.is_food).toBe(true);
    expect(result.dish.name).toBe("pancakes with blueberries & syrup");
    expect(result.components.map((c) => c.name)).toEqual(["pancakes", "maple syrup", "blueberries"]);
    expect(result.candidates.length).toBeGreaterThan(0);
    expect(result.candidates.every((c) => c.record_id !== result.dish.record_id)).toBe(true);
    expect(debug.top[0]!.id).toBe("gen:pancakes-syrup");
    expect(identificationGate(result)).toBe("proceed");
  });

  it("says not-food when a non-food class wins", () => {
    const { result } = classifyEmbedding(rows[3]!, table, repo);
    expect(result.is_food).toBe(false);
    expect(identificationGate(result)).toBe("not-food");
  });

  it("gates on absolute similarity: a weak best match is not food, a middling one asks the user", () => {
    const base = classifyEmbedding(rows[0]!, table, repo).result;
    expect(identificationGate({ ...base, dish: { ...base.dish, similarity: 0.18 } })).toBe("not-food");
    expect(identificationGate({ ...base, dish: { ...base.dish, similarity: 0.215 } })).toBe("pick");
    expect(identificationGate({ ...base, dish: { ...base.dish, similarity: 0.3, confidence: 0.4, family_confidence: 0.4 } })).toBe("hint");
    expect(identificationGate({ ...base, dish: { ...base.dish, similarity: 0.3, confidence: 0.2, family_confidence: 0.7 } })).toBe("hint");
    expect(identificationGate({ ...base, dish: { ...base.dish, similarity: 0.3, confidence: 0.2, family_confidence: 0.3 } })).toBe("pick");
  });
});

describe("buildClassTable", () => {
  it("parses the shipped binary layout and rejects a stale index", () => {
    const entries: VisualClassEntry[] = [
      { id: "a", kind: "generic", label: "a", default_record_id: "food_000000000000", record_ids: [], category: null, dish: null, family: null },
      { id: "b", kind: "generic", label: "b", default_record_id: "food_000000000001", record_ids: [], category: null, dish: null, family: null },
    ];
    const emb = embeddings([vec(1), vec(2)]);
    const bin = new Uint8Array(emb.data.byteLength + emb.scales.byteLength);
    bin.set(new Uint8Array(emb.data.buffer), 0);
    bin.set(new Uint8Array(emb.scales.buffer), emb.data.byteLength);
    const meta = { version: 1, model: "test", dim: DIM, count: 2, ids_hash: sha256Hex("a\nb") };
    const table = buildClassTable(entries, bin.buffer, meta);
    expect(table.embeddings.count).toBe(2);
    expect(Array.from(table.embeddings.scales)).toEqual(Array.from(emb.scales));
    expect(() => buildClassTable(entries, bin.buffer, { ...meta, ids_hash: "nope" })).toThrow(/stale/);
    expect(() => buildClassTable(entries.slice(0, 1), bin.buffer, meta)).toThrow(/rows/);
  });
});
