import type { Preparation } from "../contracts/common.js";

const STOP_SUFFIX_SS = /ss$/;

/**
 * Cheap English singularization applied to every token on both the index and the query side.
 * It only needs to be *consistent*, not linguistically perfect ("hummus" → "hummu" is fine).
 */
export function singularize(token: string): string {
  if (token.length <= 3) return token;
  if (STOP_SUFFIX_SS.test(token) || token.endsWith("us") || token.endsWith("is")) return token;
  if (token.endsWith("ies")) return token.slice(0, -3) + "y";
  // "cookie" and "cookies" must meet at the same stem ("cooky"): consistency beats correctness here.
  if (token.endsWith("ie") && token.length > 4) return token.slice(0, -2) + "y";
  if (token.endsWith("oes")) return token.slice(0, -2);
  if (/(ches|shes|sses|xes|zes)$/.test(token)) return token.slice(0, -2);
  if (token.endsWith("s")) return token.slice(0, -1);
  return token;
}

/**
 * Case-, accent-, punctuation- and plural-insensitive form of a food name.
 * "Flamin' Hot Cheetos Puffs" → "flamin hot cheeto puff"
 */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[''`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map(singularize)
    .join(" ");
}

/** The identity key of a record: normalized name + preparation. */
export function canonicalKey(name: string, preparation: Preparation): string {
  return `${normalizeName(name)}|${preparation}`;
}

export function tokens(name: string): string[] {
  return normalizeName(name).split(" ").filter(Boolean);
}
