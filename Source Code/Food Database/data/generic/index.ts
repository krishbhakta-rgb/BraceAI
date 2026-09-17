import type { GenericFood } from "../../src/types.js";
import { C, G } from "./_helper.js";
import { GENERIC_MEALS } from "./meals.js";
import { GENERIC_PRODUCE } from "./produce.js";
import { GENERIC_SNACKS_SWEETS } from "./snacks-sweets.js";

/**
 * Generic (unbranded) foods that are not simply an archetype's canonical record:
 * preparation variants, aliases, near-synonyms and composites.
 * Every archetype also becomes a generic record automatically (see generate.ts).
 */
export const GENERICS: GenericFood[] = [
  ...GENERIC_PRODUCE,
  ...GENERIC_SNACKS_SWEETS,
  ...GENERIC_MEALS,

  // ── composites used by the golden set and the reference photo ─────────────
  C("pancakes with blueberries & syrup", "composite-breakfast", [["pancakes", "main"], ["maple syrup", "secondary"], ["blueberries", "garnish"]],
    { aliases: ["blueberry pancakes with syrup", "pancakes with syrup and blueberries"], visual: "a stack of pancakes with blueberries and maple syrup" }),
  C("pancakes with syrup", "composite-breakfast", [["pancakes", "main"], ["maple syrup", "secondary"]], { visual: "pancakes with maple syrup" }),
  C("waffles with syrup", "composite-breakfast", [["waffle", "main"], ["maple syrup", "secondary"]], { visual: "waffles with maple syrup" }),
  C("french toast with syrup", "composite-breakfast", [["french toast", "main"], ["maple syrup", "secondary"]]),
  C("pancakes with butter", "composite-breakfast", [["pancakes", "main"], ["butter", "garnish"]]),
  C("bagel with cream cheese", "composite-breakfast", [["bagel", "main"], ["cream cheese", "secondary"]]),
  C("toast with peanut butter", "composite-breakfast", [["toast", "main"], ["peanut butter", "secondary"]]),
  C("toast with jam", "composite-breakfast", [["toast", "main"], ["jam", "secondary"]]),
  C("toast with butter", "composite-breakfast", [["toast", "main"], ["butter", "garnish"]]),
  C("oatmeal with fruit", "composite-breakfast", [["oatmeal", "main"], ["blueberries", "garnish"]]),
  C("cereal with milk", "composite-breakfast", [["flake cereal", "main"], ["milk", "secondary"]], { aliases: ["bowl of cereal"] }),
  C("eggs and bacon", "composite-breakfast", [["scrambled eggs", "main"], ["crispy bacon", "secondary"]], { aliases: ["bacon and eggs"] }),
  C("eggs and toast", "composite-breakfast", [["scrambled eggs", "main"], ["toast", "secondary"]]),
  C("apple slices with peanut butter", "composite-snack", [["apple slices", "main"], ["peanut butter", "secondary"]]),
  C("celery with peanut butter", "composite-snack", [["celery", "main"], ["peanut butter", "secondary"]], { aliases: ["ants on a log"] }),
  C("carrots and hummus", "composite-snack", [["carrot", "main"], ["hummus", "secondary"]], { aliases: ["carrots with hummus"] }),
  C("crackers and cheese", "composite-snack", [["thin crackers", "main"], ["cheese slices", "secondary"]], { aliases: ["cheese and crackers"] }),
  C("chips and guacamole", "composite-snack", [["tortilla chips", "main"], ["guacamole", "secondary"]]),
  C("cheese pizza slice", "composite-meal", [["pizza crust", "main"], ["melted cheese", "secondary"], ["tomato sauce", "secondary"]],
    { aliases: ["slice of pizza"], visual: "a slice of cheese pizza" }),
  C("spaghetti and meatballs", "composite-meal", [["pasta", "main"], ["meatballs", "secondary"], ["tomato sauce", "secondary"]]),
  C("burger and fries", "composite-meal", [["hamburger", "main"], ["french fries", "secondary"]]),
  C("chicken nuggets and fries", "composite-meal", [["chicken nuggets", "main"], ["french fries", "secondary"]]),
  C("steak and potatoes", "composite-meal", [["steak", "main"], ["mashed potatoes", "secondary"]]),
  C("chicken and rice", "composite-meal", [["grilled chicken", "main"], ["rice", "secondary"]]),
  C("salmon and vegetables", "composite-meal", [["cooked fish", "main"], ["cooked vegetables", "secondary"]]),
  C("ice cream sundae", "composite-dessert", [["ice cream", "main"], ["chocolate sauce", "secondary"], ["whole nuts", "garnish"]],
    { aliases: ["sundae"], visual: "an ice cream sundae with chocolate sauce and nuts" }),
  C("ice cream with sprinkles", "composite-dessert", [["ice cream", "main"], ["sprinkles", "garnish"]]),
  C("apple pie with ice cream", "composite-dessert", [["fruit pie", "main"], ["ice cream", "secondary"]]),
  C("s'mores", "composite-dessert", [["graham crackers", "main"], ["marshmallow", "secondary"], ["milk chocolate bar", "secondary"]],
    { aliases: ["smores"], visual: "a s'more with toasted marshmallow" }),
  C("yogurt with berries", "composite-breakfast", [["yogurt", "main"], ["blueberries", "garnish"]]),
  C("caramel apple", "composite-dessert", [["apple", "main"], ["soft caramel", "secondary"]], { aliases: ["candy apple"], visual: "a caramel apple on a stick" }),
  C("popcorn with butter", "composite-snack", [["popcorn", "main"], ["butter", "garnish"]]),
  C("chips and dip", "composite-snack", [["potato chips", "main"], ["ranch dressing", "secondary"]]),
  C("hot dog with ketchup", "composite-meal", [["hot dog", "main"], ["ketchup", "garnish"]]),
  C("taco plate", "composite-meal", [["hard-shell taco", "main"], ["rice and beans", "secondary"]]),
  C("sushi platter", "composite-meal", [["sushi", "main"], ["soy sauce", "garnish"]]),
  C("ramen bowl", "composite-meal", [["ramen", "main"], ["hard-boiled egg", "garnish"]]),
  C("salad with chicken", "composite-meal", [["green salad", "main"], ["grilled chicken", "secondary"]]),
  C("fruit and yogurt parfait", "composite-breakfast", [["yogurt", "main"], ["granola", "secondary"], ["strawberries", "garnish"]]),
  C("peanut butter and banana toast", "composite-breakfast", [["toast", "main"], ["peanut butter", "secondary"], ["banana", "garnish"]]),
  C("nachos with cheese", "composite-meal", [["tortilla chips", "main"], ["cheese sauce", "secondary"], ["salsa", "garnish"]]),
  C("cheese and pepperoni pizza", "composite-meal", [["pizza crust", "main"], ["melted cheese", "secondary"], ["pepperoni", "secondary"], ["tomato sauce", "secondary"]]),
];

export { C, G };
