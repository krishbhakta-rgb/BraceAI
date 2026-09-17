import type { ComponentRole, Metric, Scores } from "../contracts/common.js";
import { METRICS } from "../contracts/common.js";
import { roundHalfAway } from "../util/math.js";

/** Prompt §4.5 — prominence by role. */
export const PROMINENCE: Record<ComponentRole, number> = {
  main: 1.0,
  secondary: 0.9,
  garnish: 0.75,
};

export interface ScoredComponent {
  name: string;
  role: ComponentRole;
  scores: Scores;
}

export interface ComposedDish {
  scores: Scores;
  /** Name of the component that produced each metric's max (first wins on ties). */
  drivers: Record<Metric, string>;
}

/**
 * A dish is as dangerous as its worst component, not its average:
 * `dish[m] = round( max over c of c.score[m] × prominence(c.role) )`.
 */
export function composeDish(components: readonly ScoredComponent[]): ComposedDish {
  if (components.length === 0) throw new Error("composeDish: no components");
  const scores = { hard: 0, sticky: 0, corrosive: 0 };
  const drivers = { hard: "", sticky: "", corrosive: "" };
  for (const m of METRICS) {
    let best = -1;
    let driver = components[0]!.name;
    for (const c of components) {
      const v = c.scores[m] * PROMINENCE[c.role];
      if (v > best) {
        best = v;
        driver = c.name;
      }
    }
    scores[m] = roundHalfAway(best);
    drivers[m] = driver;
  }
  return { scores, drivers };
}
