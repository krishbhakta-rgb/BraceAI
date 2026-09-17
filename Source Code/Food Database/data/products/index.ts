import type { ProductLine } from "../../src/types.js";
import { PRODUCTS_CANDY } from "./candy.js";
import { PRODUCTS_CEREAL_BARS } from "./cereal-bars.js";
import { PRODUCTS_CHIPS } from "./chips.js";
import { PRODUCTS_COOKIES_BAKERY } from "./cookies-bakery.js";
import { PRODUCTS_DRINKS } from "./drinks.js";
import { PRODUCTS_FAST_FOOD_1 } from "./fast-food-1.js";
import { PRODUCTS_FAST_FOOD_2 } from "./fast-food-2.js";

/** Every commercial product line. Add a category file and spread it here. */
export const PRODUCTS: ProductLine[] = [
  ...PRODUCTS_CHIPS,
  ...PRODUCTS_CANDY,
  ...PRODUCTS_COOKIES_BAKERY,
  ...PRODUCTS_CEREAL_BARS,
  ...PRODUCTS_DRINKS,
  ...PRODUCTS_FAST_FOOD_1,
  ...PRODUCTS_FAST_FOOD_2,
];
