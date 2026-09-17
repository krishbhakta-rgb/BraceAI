import type { BracesType, Metric, Scores, Verdict } from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import type { Rationale } from "../contracts/foodRecord.js";
import type { Explanations } from "../contracts/scan.js";

export const METRIC_LABEL: Record<Metric, string> = {
  hard: "Hard",
  sticky: "Sticky",
  corrosive: "Corrosive",
};

/** The adjective used in the summary line. */
export const METRIC_ADJECTIVE: Record<Metric, string> = {
  hard: "hard",
  sticky: "sticky",
  corrosive: "acidic",
};

/** Plain-English "what this metric means" for `onMetricInfoTap`. */
export const METRIC_INFO: Record<Metric, string> = {
  hard: "How much bite force the food needs. Hard foods snap wires and pop brackets — the thing that causes emergencies.",
  sticky: "How likely the food is to cling to brackets and wires and pull on them, like caramel or gum.",
  corrosive: "Acidity, sugar and staining. These wear enamel around brackets and discolor ceramic braces and clear ligatures.",
};

const APPLIANCE_NAME: Record<BracesType, string> = {
  metal: "braces",
  ceramic: "braces",
  unknown: "braces",
  aligners: "aligners",
  retainer: "a retainer",
};

/**
 * Grammatical-number heuristic for the summary line: "the blueberries are acidic" / "the syrup is sticky".
 * Looks at the last word only; "ss", "us", "is" and possessive endings are singular.
 */
export function isPluralName(name: string): boolean {
  const last = name.trim().split(/\s+/).pop()?.toLowerCase().replace(/[^a-z']/g, "") ?? "";
  if (last.length < 3) return false;
  if (last.endsWith("'s") || last.endsWith("ss") || last.endsWith("us") || last.endsWith("is")) return false;
  return last.endsWith("s");
}

export interface ExplainInput {
  verdict: Verdict;
  personalized: Scores;
  summaryDriver: Metric;
  /** Driver component name and rationale per metric. */
  drivers: Record<Metric, { name: string; rationale: Rationale }>;
  /** True when the dish is a single component (its name is the driver's name). */
  singleComponent: boolean;
  bracesType: BracesType;
}

/**
 * `"{Metric} {score} — {driver name}: {rationale}."`
 * e.g. "Sticky 43 — maple syrup: sugar film that coats wires and pulls at brackets."
 * Rationales are authored as lowercase noun/adjective phrases so they read correctly after any name.
 */
export function metricLine(metric: Metric, score: number, driverName: string, rationale: string): string {
  const text = rationale.trim().replace(/\.+$/, "");
  return `${METRIC_LABEL[metric]} ${score} — ${driverName}: ${text}.`;
}

/** Templated, never generated (Deviations D4/D7). */
export function explain(input: ExplainInput): Explanations {
  const m = input.summaryDriver;
  const driver = input.drivers[m].name;
  const subject = input.singleComponent ? driver : `the ${driver}`;
  const verb = isPluralName(driver) ? "are" : "is";
  const adj = METRIC_ADJECTIVE[m];
  let summary: string;
  switch (input.verdict) {
    case "Safe":
      summary = "Soft, not sticky, low acid. Go ahead.";
      break;
    case "Caution":
      summary = `Caution — ${subject} ${verb} ${adj}.`;
      break;
    case "Avoid":
      summary = `Avoid — ${subject} ${verb} too ${adj} for ${APPLIANCE_NAME[input.bracesType]}.`;
      break;
  }
  const lines = {} as Record<Metric, string>;
  for (const metric of METRICS) {
    const d = input.drivers[metric];
    lines[metric] = metricLine(metric, input.personalized[metric], d.name, d.rationale[metric]);
  }
  return { summary, ...lines };
}
