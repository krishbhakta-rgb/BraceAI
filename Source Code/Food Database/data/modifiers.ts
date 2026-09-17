import { PREPARATION_MODIFIERS } from "@braceai/core";
import type { Modifier } from "../src/types.js";

/**
 * Reusable score adjustments. Most carry a `match` regex so a product variant named
 * "Flamin' Hot Limón Puffs" picks up flamin-hot + lime + puff automatically.
 * Order in this list is the order modifiers are applied.
 */
export const MODIFIERS: Modifier[] = [
  // ── form / texture ───────────────────────────────────────────────────────────
  {
    id: "form:puff",
    mult: { hard: 0.55 },
    clause: { hard: "puffed texture that dissolves with little bite force" },
    match: /\b(puffs?|puffed|puffcorn|cheese puffs?)\b/i,
  },
  {
    id: "form:baked",
    mult: { hard: 1.12 },
    clause: { hard: "baked pieces are a little firmer and drier" },
    match: /\bbaked\b/i,
    unless: /\b(soft[- ]baked|baked beans?|baked potato)\b/i,
  },
  {
    id: "form:kettle",
    mult: { hard: 1.25 },
    clause: { hard: "kettle-cooked pieces are thicker and harder" },
    match: /\bkettle\b/i,
  },
  {
    id: "form:thin",
    mult: { hard: 0.85 },
    clause: { hard: "thin pieces shatter with less force" },
    match: /\b(thins?|thin[- ]cut|thin[- ]crust|thin[- ]sliced)\b/i,
  },
  {
    id: "form:wavy",
    mult: { hard: 1.05 },
    clause: { hard: "ridged pieces are slightly thicker" },
    match: /\b(wavy|ruffles?|ridged|ridges)\b/i,
  },
  {
    id: "form:extra-crunchy",
    mult: { hard: 1.15 },
    clause: { hard: "extra-crunchy pieces need a firmer bite" },
    match: /\b(extra crunchy|xxtra|extra crispy|double crunch|super crunch)\b/i,
  },
  {
    id: "form:mini",
    mult: { hard: 0.9 },
    clause: { hard: "small pieces need a little less bite force" },
    match: /\b(minis?|bites?|bite[- ]size[d]?|poppers|nibbles|snaps|littles)\b/i,
    unless: /\bbites? of\b/i,
  },
  {
    id: "form:soft",
    mult: { hard: 0.6 },
    clause: { hard: "soft version, little bite force" },
    match: /\b(soft|soft[- ]baked|softies|tender|fluffy)\b/i,
  },
  {
    id: "form:chewy",
    mult: { hard: 0.8 },
    add: { sticky: 15 },
    clause: { hard: "chewy rather than crisp", sticky: "chewy texture that clings to brackets" },
    match: /\bchewy\b/i,
  },
  {
    id: "form:crispy",
    mult: { hard: 1.1 },
    clause: { hard: "crisp pieces need a firmer bite" },
    match: /\b(crispy|crisps?|crunch|crunchy|crunchers)\b/i,
    unless: /\b(extra crunchy|xxtra|extra crispy|double crunch|super crunch|crispy rice)\b/i,
  },
  {
    id: "form:hard",
    mult: { hard: 1.1 },
    clause: { hard: "the hard version" },
    match: /\b(hard|rods|sourdough hards?)\b/i,
    unless: /\bhard[- ]?boiled\b/i,
  },
  {
    id: "form:whole-grain",
    mult: { hard: 1.05 },
    clause: { hard: "whole-grain pieces are a little denser" },
    match: /\b(whole[- ]grain|multigrain|multi[- ]grain|whole wheat)\b/i,
  },
  {
    id: "form:stuffed",
    add: { sticky: 8 },
    clause: { sticky: "a filling that smears onto brackets" },
    match: /\b(stuffed|filled|cream[- ]filled|creme|crème|cream)\b/i,
    unless: /\b(ice cream|sour cream|cream cheese|cream soda|creamy)\b/i,
  },
  {
    id: "form:dipped",
    add: { sticky: 10, corrosive: 6 },
    clause: { sticky: "a coating that softens and smears onto brackets", corrosive: "extra sugar in the coating" },
    match: /\b(dipped|covered|coated|enrobed|drizzled?|glazed|iced)\b/i,
    unless: /\b(iced tea|iced coffee|iced latte|sugar[- ]coated)\b/i,
  },
  {
    id: "form:gummy",
    floor: { sticky: 86 },
    clause: { sticky: "gummy texture that grips wires and brackets" },
    match: /\b(gummy|gummies|gummi|jelly|jellies)\b/i,
    unless: /\bjelly (bean|doughnut|donut|roll)\b/i,
  },
  {
    id: "form:crispy-rice",
    mult: { hard: 1.1 },
    clause: { hard: "crisped rice adds crunch" },
    match: /\b(crispy rice|crisp rice|rice crisp|krackel|crunch bar)\b/i,
  },

  // ── ingredients ──────────────────────────────────────────────────────────────
  {
    id: "ing:whole-nuts",
    floor: { hard: 76 },
    clause: { hard: "whole nuts inside need heavy bite force and can snap a wire" },
    match: /\b(almonds?|peanuts?|pecans?|cashews?|walnuts?|pistachios?|hazelnuts?|macadamias?|nuts?)\b/i,
    unless: /\b(almond|peanut|cashew|hazelnut|walnut|pecan|nut)s?\s+(milk|butter|flour|extract|oil|spread)\b|\bhoney nut\b|\bnut[- ]free\b|\bdonut\b|\bcoconut\b|\bnutella\b/i,
  },
  {
    id: "ing:caramel",
    floor: { sticky: 62 },
    add: { corrosive: 8 },
    clause: { sticky: "caramel that pulls at brackets and lingers on wires", corrosive: "caramel sugar that feeds acid around brackets" },
    match: /\b(caramel|toffee|butterscotch|dulce de leche|caramello|salted caramel)\b/i,
  },
  {
    id: "ing:honey",
    add: { sticky: 10, corrosive: 6 },
    clause: { sticky: "honey coating that clings", corrosive: "honey sugars that feed acid" },
    match: /\bhoney\b/i,
  },
  {
    id: "ing:peanut-butter",
    add: { sticky: 14 },
    clause: { sticky: "peanut butter that packs around brackets" },
    match: /\b(peanut butter|nut butter|almond butter|pb)\b/i,
  },
  {
    id: "ing:marshmallow",
    add: { sticky: 12, corrosive: 6 },
    clause: { sticky: "marshmallow that stretches and clings", corrosive: "marshmallow sugar" },
    match: /\b(marshmallows?|s'?mores|mallow)\b/i,
  },
  {
    id: "ing:chocolate",
    add: { sticky: 6, corrosive: 8 },
    clause: { sticky: "chocolate that smears onto brackets", corrosive: "chocolate sugar that feeds acid" },
    match: /\b(chocolate|chocolatey|choco|cocoa|fudge|brownie|cookies? (and|&|n'?) cr[eè]me|cookies? (and|&|n'?) cream|oreo)\b/i,
  },
  {
    id: "ing:white-chocolate",
    add: { corrosive: 4 },
    clause: { corrosive: "extra sugar in white chocolate" },
    match: /\bwhite chocolate\b/i,
  },
  {
    id: "ing:sugar-coating",
    add: { sticky: 5, corrosive: 8 },
    clause: { sticky: "a sugar coating that softens into a film", corrosive: "a sugar coating that feeds acid around brackets" },
    match: /\b(cinnamon sugar|sugar cookie|sugared|frosted|birthday cake|confetti|sprinkles?|cotton candy|candy cane|sweetened)\b/i,
  },
  {
    id: "ing:fruit-flavor",
    add: { corrosive: 6 },
    clause: { corrosive: "fruit flavoring that adds acid" },
    match: /\b(strawberry|raspberry|berry|berries|cherry|grape|orange|tropical|mango|watermelon|peach|apple|pineapple|fruit punch|fruity|kiwi|passion ?fruit|pomegranate|cranberry|citrus|tangerine|melon|banana|guava|lychee|acai)\b/i,
    unless: /\bapple (cinnamon|pie|crisp)\b/i,
  },
  {
    id: "ing:dye",
    add: { corrosive: 5 },
    clause: { corrosive: "bright dye that stains ceramic and clear ligatures" },
    match: /\b(blue raspberry|blue|purple|rainbow|red 40|neon|electric|glow)\b/i,
    unless: /\bblue cheese\b/i,
  },
  {
    id: "ing:coffee",
    add: { corrosive: 6 },
    clause: { corrosive: "coffee that stains ceramic and clear ligatures" },
    match: /\b(coffee|espresso|mocha|latte|cappuccino|cold brew|macchiato)\b/i,
  },
  {
    id: "ing:cheese-dust",
    add: { corrosive: 4 },
    clause: { corrosive: "cheese seasoning that leaves an acidic residue" },
    match: /\b(cheese|cheddar|nacho|queso|parmesan|cheesy)\b/i,
    unless: /\b(cream cheese|mac and cheese|macaroni and cheese|cheese pizza|grilled cheese|string cheese|cheese stick|cheesecake)\b/i,
  },
  {
    id: "ing:bbq",
    add: { corrosive: 6 },
    clause: { corrosive: "barbecue seasoning that carries sugar and vinegar" },
    match: /\b(bbq|barbecue|barbeque|honey bbq|sweet chili|teriyaki|sweet (and|&|n) sour)\b/i,
  },

  // ── flavor (acid / spice / sour) ─────────────────────────────────────────────
  {
    id: "flavor:hot",
    add: { corrosive: 10 },
    clause: { corrosive: "hot seasoning that carries acid and irritates gums around brackets" },
    match: /\b(flamin'?|flaming|hot|spicy|spice|chili|chile|jalape[nñ]o|habanero|sriracha|buffalo|cajun|fire|fuego|dynamite|scorchin'?|blazin'?|xtra hot|inferno|ghost pepper|scoville|tapat[ií]o|tajin|tajín|takis|picante|salsa verde|wasabi|pepper)\b/i,
    unless: /\b(hot cocoa|hot chocolate|hot dog|hot pocket|hot fudge|hot tea|hot cereal|black pepper|dr pepper|pepper jack|pepperoni)\b/i,
  },
  {
    id: "flavor:lime",
    add: { corrosive: 14 },
    clause: { corrosive: "citrus seasoning that is strongly acidic" },
    match: /\b(lime|lim[oó]n|lemon|citrus|chile lim[oó]n|lemon[- ]lime|key lime|lemonade|orange cream)\b/i,
  },
  {
    id: "flavor:sour",
    add: { corrosive: 20, sticky: 4 },
    clause: { corrosive: "sour coating that is very acidic and sits against brackets", sticky: "sour sugar that softens into a film" },
    match: /\b(sour|sours|warheads?|tangy|zour|extreme|xtreme|acid|puckers?|xtremes)\b/i,
    unless: /\bsour cream\b/i,
  },
  {
    id: "flavor:pickle",
    add: { corrosive: 18 },
    clause: { corrosive: "vinegar seasoning that is acidic" },
    match: /\b(pickle|dill|salt (and|&|n'?) vinegar|vinegar|kosher dill)\b/i,
  },
  {
    id: "flavor:diet",
    add: { corrosive: -15 },
    clause: { corrosive: "no sugar, though the acid remains" },
    match: /\b(diet|zero( sugar)?|sugar[- ]free|no sugar|light|lite|unsweetened|0 cal|zero cal)\b/i,
    unless: /\b(light roast|lightly salted|light and fluffy)\b/i,
  },
  {
    id: "flavor:extra-sweet",
    add: { corrosive: 6 },
    clause: { corrosive: "extra sugar" },
    match: /\b(extra sweet|super sweet|double sugar|sweet tea|frosting|icing)\b/i,
  },
  // ── preparation (prompt §4.4.3), reused from core so the numbers match the pipeline exactly ──
  ...PREPARATION_MODIFIERS.map<Modifier>((p) => ({
    id: p.id,
    mult: { ...p.multipliers },
    clause: p.clause,
  })),
];

export const MODIFIER_BY_ID: ReadonlyMap<string, Modifier> = new Map(MODIFIERS.map((m) => [m.id, m]));

/** Modifiers whose `match` fires on a variant name (in list order), skipping any in `exclude`. */
export function inferModifiers(variantName: string, exclude: ReadonlySet<string> = new Set()): Modifier[] {
  const out: Modifier[] = [];
  for (const m of MODIFIERS) {
    if (!m.match || exclude.has(m.id)) continue;
    if (!m.match.test(variantName)) continue;
    if (m.unless && m.unless.test(variantName)) continue;
    out.push(m);
  }
  return out;
}
