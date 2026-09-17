import type { NonFoodClass } from "../src/types.js";

/**
 * Visual classes that are *not* food. If one of these wins the zero-shot vote the app says
 * "That doesn't look like food" instead of scoring (prompt §4.8).
 */
export const NONFOOD: NonFoodClass[] = [
  { id: "hand", prompts: ["a photo of a hand", "a person's hand", "fingers"] },
  { id: "person", prompts: ["a photo of a person", "a face", "a selfie"] },
  { id: "pet", prompts: ["a photo of a dog", "a photo of a cat", "a pet animal"] },
  { id: "table", prompts: ["an empty table", "a wooden table top", "a countertop with nothing on it"] },
  { id: "empty-plate", prompts: ["an empty plate", "an empty bowl", "empty dishes"] },
  { id: "wall", prompts: ["a blank wall", "a ceiling", "a floor"] },
  { id: "screen", prompts: ["a phone screen", "a computer screen", "a television"] },
  { id: "app-screenshot", prompts: ["a screenshot of a mobile app", "a mobile app user interface with buttons and numbers", "a website"] },
  { id: "chart", prompts: ["a chart", "a graph", "a progress ring with numbers"] },
  { id: "text", prompts: ["a page of text", "a document", "a menu printed on paper"] },
  { id: "packaging-empty", prompts: ["an empty wrapper", "an empty box", "a shopping bag"] },
  { id: "room", prompts: ["a room", "furniture", "a kitchen with no food visible"] },
  { id: "outdoors", prompts: ["a street", "a car", "trees and sky"] },
  { id: "toothbrush", prompts: ["a toothbrush", "toothpaste", "dental floss"] },
  { id: "braces", prompts: ["teeth with braces", "a mouth", "a smile with braces"] },
  { id: "utensils", prompts: ["a fork and knife", "a spoon", "cutlery on a table"] },
  { id: "drink-empty", prompts: ["an empty glass", "an empty cup", "an empty bottle"] },
  { id: "black", prompts: ["a black image", "darkness", "a lens cap"] },
  { id: "blurry", prompts: ["a blurry photo", "motion blur", "an out of focus picture"] },
  { id: "toy", prompts: ["a toy", "a plastic toy food", "a stuffed animal"] },
  { id: "money", prompts: ["money", "a credit card", "coins"] },
  { id: "keyboard", prompts: ["a keyboard", "a mouse", "a laptop"] },
];
