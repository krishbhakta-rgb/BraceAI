import { describe, expect, it } from "vitest";
import {
  FoodRecordSchema,
  InMemoryFoodRepository,
  applyMultipliers,
  canonicalKey,
  decodeCompactDb,
  encodeCompactDb,
  estimateTexture,
  findPreparationModifier,
  goldenRecords,
  goldenRepository,
  isScoreNearAnchor,
  makeRecord,
  normalizeName,
  recordIdFor,
  roundHalfAway,
  sha256Hex,
  singularize,
  suggestSwaps,
  trigrams,
} from "../src/index.js";

describe("normalize", () => {
  it("is case, accent, punctuation and plural insensitive", () => {
    expect(normalizeName("Flamin' Hot Cheetos® Puffs")).toBe("flamin hot cheeto puff");
    expect(normalizeName("Crème brûlée")).toBe("creme brulee");
    expect(normalizeName("Mac & Cheese")).toBe("mac and cheese");
    expect(normalizeName("Blueberries")).toBe(normalizeName("blueberry"));
    expect(singularize("cookies")).toBe(singularize("cookie"));
    expect(singularize("brownies")).toBe(singularize("brownie"));
    expect(singularize("candies")).toBe("candy");
    expect(singularize("fries")).toBe("fry");
    expect(singularize("hummus")).toBe("hummus");
    expect(singularize("glass")).toBe("glass");
    expect(singularize("peaches")).toBe("peach");
  });

  it("canonical key includes preparation", () => {
    expect(canonicalKey("Carrots", "raw")).toBe("carrot|raw");
    expect(recordIdFor(canonicalKey("Carrots", "raw"))).toBe(recordIdFor("carrot|raw"));
  });
});

describe("sha256", () => {
  it("matches the known test vector", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
});

describe("rounding", () => {
  it("rounds half away from zero", () => {
    expect(roundHalfAway(40.5)).toBe(41);
    expect(roundHalfAway(13.5)).toBe(14);
    expect(roundHalfAway(35.1)).toBe(35);
    expect(roundHalfAway(-0.5)).toBe(-1);
  });
});

describe("repository", () => {
  const repo = goldenRepository();

  it("finds by name and alias, respecting preparation", () => {
    expect(repo.findExact("Whole Almonds")[0]?.name).toBe("almonds");
    expect(repo.findExact("carrots", "raw")[0]?.name).toBe("carrot");
    expect(repo.findExact("carrots", "cooked")).toHaveLength(0);
  });

  it("fuzzy-matches misspellings", () => {
    const hits = repo.search("blueberies");
    expect(hits[0]?.record.name).toBe("blueberries");
    expect(hits[0]?.via).toBe("fuzzy");
  });

  it("validates every fixture record against the contract", () => {
    for (const r of goldenRecords()) expect(() => FoodRecordSchema.parse(r)).not.toThrow();
  });

  it("round-trips through the compact format", () => {
    const records = goldenRecords();
    const archetypes = Object.fromEntries(records.map((r) => [r.id, { rationale: r.rationale, anchors: r.anchors }]));
    const withArch = records.map((r) => ({ ...r, evidence: { ...r.evidence, archetype_id: r.id, modifier_ids: [] } }));
    const compact = encodeCompactDb(withArch, { archetypes, modifiers: {} }, { generated_at: records[0]!.created_at, source: "seed-gen-2026-09" });
    const decoded = decodeCompactDb(JSON.parse(JSON.stringify(compact)));
    expect(decoded).toEqual(withArch);
  });
});

describe("modifiers", () => {
  it("applies the §4.4.3 table", () => {
    const raw = { hard: 78, sticky: 5, corrosive: 12 };
    const cooked = findPreparationModifier("raw", "cooked")!;
    expect(applyMultipliers(raw, cooked.multipliers)).toEqual({ hard: 35, sticky: 5, corrosive: 12 });
    const chopped = findPreparationModifier("raw", "chopped")!;
    expect(applyMultipliers({ hard: 76, sticky: 8, corrosive: 34 }, chopped.multipliers)).toEqual({ hard: 46, sticky: 8, corrosive: 34 });
    expect(findPreparationModifier("cooked", "cooked")).toBeUndefined();
    expect(findPreparationModifier("none", "cooked")).toBeUndefined();
    expect(findPreparationModifier("cooked", "fried")?.id).toBe("prep:fried");
  });

  it("caps at 100", () => {
    const frozen = findPreparationModifier("raw", "frozen")!;
    expect(applyMultipliers({ hard: 90, sticky: 50, corrosive: 50 }, frozen.multipliers).hard).toBe(100);
  });
});

describe("anchors", () => {
  it("checks a score against its anchor band midpoint", () => {
    expect(isScoreNearAnchor("hard", 72, "popcorn")).toBe(true);
    expect(isScoreNearAnchor("hard", 20, "popcorn")).toBe(false);
    expect(isScoreNearAnchor("sticky", 48, "maple syrup on food")).toBe(true);
  });
});

describe("estimate (miss path)", () => {
  const repo = goldenRepository();

  it("borrows from similar known foods", () => {
    const est = estimateTexture({ name: "caramel candies", preparation: "none", visual_cues: [] }, repo);
    expect(est.neighbours).toContain("caramel candy");
    expect(est.scores.sticky).toBeGreaterThanOrEqual(70);
  });

  it("falls back to keyword rules for unknown names", () => {
    const est = estimateTexture({ name: "zorbix gummy worms", preparation: "none", visual_cues: ["chewy"] }, repo);
    expect(est.scores.sticky).toBeGreaterThanOrEqual(86);
    expect(est.confidence).toBeLessThan(0.6);
    expect(est.rationale.sticky).toMatch(/estimated/);
  });

  it("softness words cap hardness", () => {
    const est = estimateTexture({ name: "zorbix bean soup", preparation: "cooked", visual_cues: [] }, repo);
    expect(est.scores.hard).toBeLessThanOrEqual(8);
  });
});

describe("safe swaps", () => {
  it("returns only Safe, curated records from the same category, closest name first", () => {
    const repo = new InMemoryFoodRepository([
      ...goldenRecords(),
      makeRecord({ name: "caramel pudding", category: "candy", scores: { hard: 5, sticky: 15, corrosive: 30 } }),
      makeRecord({ name: "chocolate bar", category: "candy", scores: { hard: 30, sticky: 20, corrosive: 40 } }),
      makeRecord({ name: "gummy bears", category: "candy", scores: { hard: 20, sticky: 92, corrosive: 40 } }),
    ]);
    const swaps = suggestSwaps({ name: "caramel candy", record_id: null, category: "candy" }, { braces_type: "metal", sensitivity: 2 }, repo);
    expect(swaps.map((s) => s.name)).toEqual(["caramel pudding", "chocolate bar"]);
  });
});

describe("trigrams", () => {
  it("pads words so starts and ends count", () => {
    expect(trigrams("gum").has("  g")).toBe(true);
    expect(trigrams("gum").has("um ")).toBe(true);
  });
});
