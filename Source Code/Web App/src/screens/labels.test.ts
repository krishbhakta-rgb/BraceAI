import type { ScanComponent } from "@braceai/core";
import { describe, expect, it } from "vitest";
import { expandCrop } from "../camera/capture.js";
import { placeLabels } from "./labels.js";

const comp = (name: string, role: ScanComponent["role"], x: number, y: number): ScanComponent => ({
  name,
  role,
  verdict: "Safe",
  scores: { hard: 1, sticky: 1, corrosive: 1 },
  raw_scores: { hard: 1, sticky: 1, corrosive: 1 },
  record_id: null,
  record_status: "curated",
  scoring_source: "db",
  modifiers_applied: [],
  label_anchor: { x, y },
  rationale: { hard: "", sticky: "", corrosive: "" },
});

describe("placeLabels (prompt §5.2)", () => {
  const photo = { width: 375, height: 365, topInset: 68 };

  it("keeps every label inside the photo and below the top bar", () => {
    const labels = placeLabels([comp("pancakes", "main", 0.02, 0.01), comp("maple syrup", "secondary", 0.99, 0.99)], photo);
    for (const l of labels) {
      expect(l.x - l.w / 2).toBeGreaterThanOrEqual(12);
      expect(l.x + l.w / 2).toBeLessThanOrEqual(photo.width - 12);
      expect(l.y - l.h / 2).toBeGreaterThanOrEqual(photo.topInset + 8);
      expect(l.y + l.h / 2).toBeLessThanOrEqual(photo.height - 12);
    }
  });

  it("pushes overlapping labels apart to ≤ 25% overlap", () => {
    const labels = placeLabels([comp("pancakes", "main", 0.5, 0.5), comp("maple syrup", "secondary", 0.5, 0.5), comp("blueberries", "garnish", 0.52, 0.5)], photo);
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const a = labels[i]!;
        const b = labels[j]!;
        const ox = Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x));
        const oy = Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));
        const overlap = (ox * oy) / Math.min(a.w * a.h, b.w * b.h);
        expect(overlap).toBeLessThanOrEqual(0.25 + 1e-6);
      }
    }
  });

  it("caps at four labels, dropping garnishes first", () => {
    const labels = placeLabels(
      [comp("a", "garnish", 0.1, 0.5), comp("b", "main", 0.3, 0.5), comp("c", "secondary", 0.5, 0.5), comp("d", "garnish", 0.7, 0.5), comp("e", "secondary", 0.9, 0.5)],
      photo,
    );
    expect(labels).toHaveLength(4);
    expect(labels.map((l) => l.name).sort()).toEqual(["a", "b", "c", "e"]);
  });
});

describe("expandCrop (prompt §3.7 inference derivative)", () => {
  it("adds a 12% margin on each side and clamps to the frame", () => {
    expect(expandCrop({ x: 0.16, y: 0.22, w: 0.68, h: 0.68 })).toEqual({ x: 0.16 - 0.0816, y: 0.22 - 0.0816, w: 0.68 + 2 * 0.0816, h: 0.68 + 2 * 0.0816 });
    const edge = expandCrop({ x: 0, y: 0, w: 0.5, h: 0.5 });
    expect(edge.x).toBe(0);
    expect(edge.y).toBe(0);
    const far = expandCrop({ x: 0.6, y: 0.6, w: 0.4, h: 0.4 });
    expect(far.x + far.w).toBeLessThanOrEqual(1);
    expect(far.y + far.h).toBeLessThanOrEqual(1);
  });
});
