import type { Archetype } from "../../src/types.js";
import { DRINK_ARCHETYPES } from "./drinks.js";
import { MEAL_ARCHETYPES } from "./meals.js";
import { PRODUCE_ARCHETYPES } from "./produce.js";
import { SNACK_ARCHETYPES } from "./snacks.js";
import { STAPLE_ARCHETYPES } from "./staples.js";
import { SWEET_ARCHETYPES } from "./sweets.js";

export const ARCHETYPES: Archetype[] = [
  ...SNACK_ARCHETYPES,
  ...SWEET_ARCHETYPES,
  ...DRINK_ARCHETYPES,
  ...STAPLE_ARCHETYPES,
  ...MEAL_ARCHETYPES,
  ...PRODUCE_ARCHETYPES,
];

export const ARCHETYPE_BY_ID: ReadonlyMap<string, Archetype> = new Map(ARCHETYPES.map((a) => [a.id, a]));
