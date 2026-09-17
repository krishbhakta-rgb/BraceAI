import { sha256Hex } from "../util/hash.js";
import type { ClassTable, VisualClassEntry } from "./classify.js";

export interface ClassIndexMeta {
  version: number;
  model: string;
  dim: number;
  count: number;
  ids_hash: string;
}

/**
 * Assemble the class table the identifier ranks against from the three shipped files:
 * `classes.json` (entries), `classes.i8.bin` (int8 rows + float32 scales), `classes.meta.json`.
 * Throws when the index does not match the class list (stale build) so the app can fall back to search.
 */
export function buildClassTable(entries: VisualClassEntry[], bin: ArrayBuffer, meta: ClassIndexMeta): ClassTable {
  const { dim, count } = meta;
  if (count !== entries.length) throw new Error(`class index has ${count} rows but classes.json lists ${entries.length}`);
  const hash = sha256Hex(entries.map((c) => c.id).join("\n"));
  if (hash !== meta.ids_hash) throw new Error("class index is stale: class ids changed since db:embed");
  const matrixBytes = count * dim;
  if (bin.byteLength !== matrixBytes + count * 4) throw new Error(`class index size ${bin.byteLength} ≠ expected ${matrixBytes + count * 4}`);
  const data = new Int8Array(bin, 0, matrixBytes);
  const scales = new Float32Array(bin.slice(matrixBytes, matrixBytes + count * 4));
  return { classes: entries, embeddings: { data, scales, count, dim } };
}
