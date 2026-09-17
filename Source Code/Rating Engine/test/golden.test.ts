import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROFILE,
  PANCAKES_IDENTIFICATION,
  ScanResultSchema,
  goldenRepository,
  identificationGate,
  runPipeline,
  singleFood,
  type BracesProfile,
  type IdentificationResult,
  type Metric,
  type Preparation,
  type Verdict,
} from "../src/index.js";

const repo = goldenRepository();
const profile = (braces_type: BracesProfile["braces_type"], sensitivity: BracesProfile["sensitivity"]): BracesProfile => ({
  braces_type,
  sensitivity,
});

interface Row {
  label: string;
  identification: IdentificationResult;
  profile: BracesProfile;
  personalized: [number, number, number];
  verdict: Verdict;
  driver: Metric | null;
  driverName?: string;
}

const food = (name: string, prep: Preparation = "none") => singleFood(name, prep);

/** Prompt §7.2 golden set — every row must match to the integer. */
const ROWS: Row[] = [
  { label: "Plain yogurt", identification: food("plain yogurt"), profile: profile("metal", 2), personalized: [5, 15, 14], verdict: "Safe", driver: null },
  { label: "Banana", identification: food("banana", "raw"), profile: profile("metal", 2), personalized: [15, 20, 18], verdict: "Safe", driver: null },
  { label: "Pancakes, blueberries & syrup", identification: PANCAKES_IDENTIFICATION, profile: profile("metal", 2), personalized: [15, 43, 37], verdict: "Caution", driver: "sticky", driverName: "maple syrup" },
  { label: "Same components, aligners", identification: PANCAKES_IDENTIFICATION, profile: profile("aligners", 2), personalized: [9, 30, 41], verdict: "Caution", driver: "corrosive", driverName: "maple syrup" },
  { label: "Popcorn, relaxed", identification: food("popcorn"), profile: profile("metal", 1), personalized: [72, 10, 14], verdict: "Caution", driver: "hard" },
  { label: "Popcorn, very careful", identification: food("popcorn"), profile: profile("metal", 3), personalized: [72, 10, 14], verdict: "Avoid", driver: "hard" },
  { label: "Raw carrot sticks", identification: food("raw carrot sticks", "raw"), profile: profile("metal", 2), personalized: [78, 5, 11], verdict: "Avoid", driver: "hard" },
  { label: "Steamed carrots via cooked modifier", identification: food("carrot", "cooked"), profile: profile("metal", 2), personalized: [35, 5, 11], verdict: "Safe", driver: null },
  { label: "Whole apple", identification: food("whole apple", "raw"), profile: profile("metal", 2), personalized: [76, 8, 31], verdict: "Avoid", driver: "hard" },
  { label: "Thin apple slices via chopped modifier", identification: food("apple", "chopped"), profile: profile("metal", 2), personalized: [46, 8, 31], verdict: "Caution", driver: "hard" },
  { label: "Whole almonds", identification: food("whole almonds"), profile: profile("metal", 2), personalized: [92, 10, 5], verdict: "Avoid", driver: "hard" },
  { label: "Caramel candy", identification: food("caramel candy"), profile: profile("metal", 2), personalized: [40, 82, 45], verdict: "Avoid", driver: "sticky" },
  { label: "Chewing gum", identification: food("chewing gum"), profile: profile("metal", 2), personalized: [20, 98, 18], verdict: "Avoid", driver: "sticky" },
  { label: "Regular soda, metal", identification: food("regular soda"), profile: profile("metal", 2), personalized: [0, 5, 72], verdict: "Avoid", driver: "corrosive" },
  { label: "Regular soda, ceramic", identification: food("regular soda"), profile: profile("ceramic", 2), personalized: [0, 5, 92], verdict: "Avoid", driver: "corrosive" },
  { label: "Black coffee, metal", identification: food("black coffee"), profile: profile("metal", 2), personalized: [0, 2, 32], verdict: "Safe", driver: null },
  { label: "Black coffee, ceramic", identification: food("black coffee"), profile: profile("ceramic", 2), personalized: [0, 2, 41], verdict: "Caution", driver: "corrosive" },
  {
    label: "Cheese pizza (crust main, cheese + sauce secondary)",
    identification: {
      is_food: true,
      dish: { name: "Cheese pizza", category: "meal", confidence: 0.9 },
      portion: { count: 1, unit: "slice", confidence: 0.6 },
      components: [
        { ...food("pizza crust", "baked").components[0]!, role: "main" },
        { ...food("melted cheese", "melted").components[0]!, role: "secondary" },
        { ...food("tomato sauce", "cooked").components[0]!, role: "secondary" },
      ],
      candidates: [],
      variants: [],
    },
    profile: profile("metal", 2),
    personalized: [48, 41, 41],
    verdict: "Caution",
    driver: "hard",
    driverName: "pizza crust",
  },
  { label: "Ice cubes", identification: food("ice cubes", "frozen"), profile: profile("metal", 2), personalized: [100, 0, 0], verdict: "Avoid", driver: "hard" },
];

describe("golden set (prompt §7.2)", () => {
  for (const row of ROWS) {
    it(row.label, () => {
      const result = runPipeline({ scan_id: "test", identification: row.identification, profile: row.profile, repo });
      expect([result.scores.hard, result.scores.sticky, result.scores.corrosive]).toEqual(row.personalized);
      expect(result.verdict).toBe(row.verdict);
      if (row.driver) expect(result.summary_driver).toBe(row.driver);
      if (row.driverName) expect(result.drivers[row.driver!]).toBe(row.driverName);
      expect(result.has_provisional).toBe(false);
      expect(() => ScanResultSchema.parse(result)).not.toThrow();
    });
  }

  it("a photo of a hand never produces scores", () => {
    const hand: IdentificationResult = { ...singleFood("hand"), is_food: false, components: [] };
    expect(identificationGate(hand)).toBe("not-food");
  });

  it("cheese pizza dish raw scores are 48/41/45", () => {
    const row = ROWS.find((r) => r.label.startsWith("Cheese pizza"))!;
    const result = runPipeline({ scan_id: "t", identification: row.identification, profile: row.profile, repo });
    expect(result.raw_scores).toEqual({ hard: 48, sticky: 41, corrosive: 45 });
  });
});

describe("reference photo ScanResult (prompt §6.4)", () => {
  const result = runPipeline({ scan_id: "ref", identification: PANCAKES_IDENTIFICATION, profile: DEFAULT_PROFILE, repo });

  it("matches the prompt's numbers", () => {
    expect(result.verdict).toBe("Caution");
    expect(result.scores).toEqual({ hard: 15, sticky: 43, corrosive: 37 });
    expect(result.raw_scores).toEqual({ hard: 15, sticky: 43, corrosive: 41 });
    expect(result.braces_score_10).toBe(6);
    expect(result.drivers).toEqual({ hard: "pancakes", sticky: "maple syrup", corrosive: "maple syrup" });
    expect(result.dish.name_editable_hint).toBe(false);
  });

  it("scores and verdicts each component on its own", () => {
    const byName = Object.fromEntries(result.components.map((c) => [c.name, c]));
    expect(byName["pancakes"]!.scores).toEqual({ hard: 15, sticky: 20, corrosive: 23 });
    expect(byName["pancakes"]!.verdict).toBe("Safe");
    expect(byName["maple syrup"]!.scores).toEqual({ hard: 0, sticky: 48, corrosive: 41 });
    expect(byName["maple syrup"]!.verdict).toBe("Caution");
    expect(byName["blueberries"]!.scores).toEqual({ hard: 12, sticky: 8, corrosive: 38 });
    expect(byName["blueberries"]!.verdict).toBe("Safe");
    expect(result.components.every((c) => c.scoring_source === "db")).toBe(true);
  });

  it("explains with the templates, naming the driver", () => {
    expect(result.explanations.summary).toBe("Caution — the maple syrup is sticky.");
    expect(result.explanations.sticky).toBe("Sticky 43 — maple syrup: sugar film that coats wires and pulls at brackets.");
    expect(result.explanations.hard).toBe("Hard 15 — pancakes: soft and fluffy, little bite force needed.");
    expect(result.explanations.corrosive).toBe("Corrosive 37 — maple syrup: high in sugar, which feeds acid around brackets.");
  });

  it("uses plural grammar in the summary when the driver name is plural", () => {
    const r = runPipeline({ scan_id: "b", identification: singleFood("blueberries", "raw"), profile: { braces_type: "ceramic", sensitivity: 3 }, repo });
    expect(r.explanations.summary).toBe("Caution — blueberries are acidic.");
    const g = runPipeline({ scan_id: "g", identification: singleFood("chewing gum"), profile: DEFAULT_PROFILE, repo });
    expect(g.explanations.summary).toBe("Avoid — chewing gum is too sticky for braces.");
  });

  it("expands a composite record picked as a single food into its parts", () => {
    const viaSearch = runPipeline({ scan_id: "s", identification: singleFood("pancakes with blueberries & syrup", "cooked"), profile: DEFAULT_PROFILE, repo });
    expect(viaSearch.components.map((c) => c.name)).toEqual(["pancakes", "maple syrup", "blueberries"]);
    expect(viaSearch.scores).toEqual(result.scores);
    expect(viaSearch.drivers).toEqual(result.drivers);
    expect(viaSearch.dish.record_id).not.toBeNull();
  });

  it("is byte-identical on a second run (determinism)", () => {
    const again = runPipeline({ scan_id: "ref", identification: PANCAKES_IDENTIFICATION, profile: DEFAULT_PROFILE, repo });
    const strip = (r: typeof result) => JSON.stringify({ ...r, timings_ms: null });
    expect(strip(again)).toBe(strip(result));
  });
});
