import { ARCHETYPES } from "../data/archetypes/index.js";
import { GENERICS } from "../data/generic/index.js";
import { MODIFIERS, inferModifiers } from "../data/modifiers.js";
import { NONFOOD } from "../data/nonfood.js";
import overrides from "../data/overrides.json" with { type: "json" };
import { PRODUCTS } from "../data/products/index.js";
import { generate, type GenerateOutput, type Overrides } from "./generate.js";
import { validate, type ValidationReport } from "./validate.js";

export * from "./types.js";
export * from "./generate.js";
export * from "./validate.js";
export { ARCHETYPES, GENERICS, MODIFIERS, NONFOOD, PRODUCTS, inferModifiers };

/** Generate the whole database from the hand-authored data. */
export function generateDatabase(): GenerateOutput {
  return generate({
    archetypes: ARCHETYPES,
    modifiers: MODIFIERS,
    inferModifiers,
    products: PRODUCTS,
    generics: GENERICS,
    nonfood: NONFOOD,
    overrides: overrides as Overrides,
  });
}

export function validateDatabase(out: GenerateOutput): ValidationReport {
  return validate(out.records, ARCHETYPES, out.classes);
}
