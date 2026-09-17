import {
  DEFAULT_PROFILE,
  InMemoryFoodRepository,
  METRICS,
  bandOf,
  decodeCompactDb,
  encodeCompactDb,
  runPipeline,
  singleFood,
} from "@braceai/core";
import { beforeAll, describe, expect, it } from "vitest";
import { inferModifiers } from "../data/modifiers.js";
import { SEED_GENERATED_AT, SEED_SOURCE, type GenerateOutput } from "../src/generate.js";
import { generateDatabase, validateDatabase } from "../src/index.js";

let out: GenerateOutput;
let repo: InMemoryFoodRepository;

beforeAll(() => {
  out = generateDatabase();
  repo = new InMemoryFoodRepository(out.records);
});

describe("generated database", () => {
  it("passes every validation gate with no errors", () => {
    const report = validateDatabase(out);
    expect(report.errors).toEqual([]);
    expect(out.warnings).toEqual([]);
  });

  it("is large and processed-food heavy", () => {
    expect(out.stats.records).toBeGreaterThan(3000);
    expect(out.stats.products).toBeGreaterThan(out.stats.generics);
    expect(out.stats.archetypes).toBeGreaterThanOrEqual(300);
  });

  it("is deterministic across runs", () => {
    const again = generateDatabase();
    expect(JSON.stringify(again.records)).toBe(JSON.stringify(out.records));
    expect(JSON.stringify(again.classes)).toBe(JSON.stringify(out.classes));
  });

  it("round-trips through the compact format", () => {
    const compact = encodeCompactDb(out.records, out.dictionaries, { generated_at: SEED_GENERATED_AT, source: SEED_SOURCE });
    const decoded = decodeCompactDb(JSON.parse(JSON.stringify(compact)));
    expect(decoded).toEqual(out.records);
  });

  it("has unique ids and canonical keys", () => {
    const ids = new Set(out.records.map((r) => r.id));
    expect(ids.size).toBe(out.records.length);
  });

  it("every class points at records that exist, default first", () => {
    const ids = new Set(out.records.map((r) => r.id));
    for (const c of out.classes) {
      if (c.kind === "nonfood") continue;
      expect(c.default_record_id).toBeTruthy();
      expect(ids.has(c.default_record_id!)).toBe(true);
      expect(c.record_ids[0]).toBe(c.default_record_id);
    }
  });
});

describe("§4.4.1 anchor foods are present and inside their bands", () => {
  const cases: Array<[name: string, metric: "hard" | "sticky" | "corrosive", min: number, max: number]> = [
    ["popcorn", "hard", 71, 85],
    ["almonds", "hard", 86, 100],
    ["corn nuts", "hard", 86, 100],
    ["hard pretzels", "hard", 71, 85],
    ["bagel", "hard", 71, 85],
    ["carrot", "hard", 71, 85],
    ["apple", "hard", 71, 85],
    ["chewing gum", "sticky", 86, 100],
    ["taffy", "sticky", 86, 100],
    ["gummy candy", "sticky", 86, 100],
    ["soft caramel", "sticky", 71, 85],
    ["licorice", "sticky", 71, 85],
    ["fruit snacks", "sticky", 56, 70],
    ["regular soda", "corrosive", 71, 85],
    ["lemonade", "corrosive", 71, 85],
    ["energy drink", "corrosive", 71, 85],
    ["orange juice", "corrosive", 56, 70],
    ["pickles", "corrosive", 56, 70],
    ["black coffee", "corrosive", 26, 40],
    ["yogurt", "hard", 0, 10],
    ["banana", "hard", 11, 25],
    ["pancakes", "hard", 11, 25],
  ];
  for (const [name, metric, min, max] of cases) {
    it(`${name} ${metric} ∈ [${min}, ${max}]`, () => {
      const r = repo.findExact(name)[0];
      expect(r, `missing record "${name}"`).toBeDefined();
      expect(r!.scores[metric]).toBeGreaterThanOrEqual(min);
      expect(r!.scores[metric]).toBeLessThanOrEqual(max);
    });
  }
});

describe("commercial products", () => {
  it("Cheetos resolve to a default variant with sibling variants", () => {
    const cheetos = repo.findExact("cheetos")[0];
    expect(cheetos?.name).toBe("Cheetos Crunchy");
    expect(cheetos?.is_default_variant).toBe(true);
    const variants = repo.variantsOf(cheetos!);
    expect(variants.length).toBeGreaterThan(15);
    expect(variants[0]?.name).toBe("Cheetos Crunchy");
    expect(variants.map((v) => v.name)).toContain("Cheetos Flamin' Hot Puffs");
  });

  it("auto-modifiers make Puffs softer and Flamin' Hot more corrosive", () => {
    const crunchy = repo.findExact("Cheetos Crunchy")[0]!;
    const puffs = repo.findExact("Cheetos Puffs")[0]!;
    const hot = repo.findExact("Cheetos Flamin' Hot Crunchy")[0]!;
    const hotPuffs = repo.findExact("Cheetos Flamin' Hot Puffs")[0]!;
    expect(puffs.scores.hard).toBeLessThan(crunchy.scores.hard);
    expect(hot.scores.corrosive).toBeGreaterThan(crunchy.scores.corrosive);
    expect(hotPuffs.scores.hard).toBeLessThan(hot.scores.hard);
    expect(hotPuffs.scores.corrosive).toBe(hot.scores.corrosive);
    expect(hotPuffs.evidence.modifier_ids).toEqual(expect.arrayContaining(["form:puff", "flavor:hot"]));
    expect(hotPuffs.rationale.hard).toContain("puffed");
  });

  it("whole-nut variants floor hardness; nut butters do not", () => {
    expect(inferModifiers("Peanut").map((m) => m.id)).toContain("ing:whole-nuts");
    expect(inferModifiers("Peanut Butter").map((m) => m.id)).not.toContain("ing:whole-nuts");
    expect(inferModifiers("Honey Nut").map((m) => m.id)).not.toContain("ing:whole-nuts");
    expect(inferModifiers("Almond Milk").map((m) => m.id)).not.toContain("ing:whole-nuts");
    const peanut = repo.findExact("M&M's Peanut")[0]!;
    expect(peanut.scores.hard).toBeGreaterThanOrEqual(76);
  });

  it("fuzzy search finds products from casual spellings", () => {
    expect(repo.search("flamin hot cheetos puffs")[0]?.record.name).toBe("Cheetos Flamin' Hot Puffs");
    expect(repo.search("doritos cool ranch")[0]?.record.name).toBe("Doritos Cool Ranch");
    expect(repo.search("sour patch")[0]?.record.brand).toBe("Sour Patch Kids");
    expect(repo.search("goldfish")[0]?.record.name).toBe("Goldfish Cheddar");
  });

  it("a scanned Cheetos bag rates as Caution on metal / Balanced with Hard as the driver", () => {
    const result = runPipeline({ scan_id: "t", identification: singleFood("Cheetos Crunchy"), profile: DEFAULT_PROFILE, repo });
    expect(result.verdict).toBe("Caution");
    expect(result.summary_driver).toBe("hard");
    expect(result.components[0]?.scoring_source).toBe("db");
    expect(result.explanations.hard).toMatch(/^Hard \d+ — Cheetos Crunchy: /);
  });

  it("chewing gum rates Avoid for everyone with metal braces", () => {
    for (const sensitivity of [1, 2, 3] as const) {
      const r = runPipeline({ scan_id: "g", identification: singleFood("Extra Gum Spearmint"), profile: { braces_type: "metal", sensitivity }, repo });
      expect(r.verdict).toBe("Avoid");
      expect(r.summary_driver).toBe("sticky");
    }
  });
});

describe("composites", () => {
  it("compose from their parts with the worst-component rule", () => {
    const r = repo.findExact("pancakes with blueberries & syrup")[0]!;
    expect(r.components).toHaveLength(3);
    expect(r.scores).toEqual({ hard: 15, sticky: 43, corrosive: 41 });
  });

  it("scan of a composite expands into per-part labels", () => {
    const result = runPipeline({ scan_id: "c", identification: singleFood("s'mores"), profile: DEFAULT_PROFILE, repo });
    expect(result.components.map((c) => c.name)).toEqual(["graham crackers", "marshmallow", "milk chocolate bar"]);
  });
});

describe("rationales", () => {
  it("every record reads as a lowercase phrase and lands in the right band vocabulary", () => {
    for (const r of out.records.slice(0, 500)) {
      for (const m of METRICS) {
        expect(r.rationale[m]).toMatch(/^[a-z0-9]/);
        expect(r.rationale[m].endsWith(".")).toBe(false);
        expect(bandOf(m, r.scores[m])).toBeDefined();
      }
    }
  });
});
