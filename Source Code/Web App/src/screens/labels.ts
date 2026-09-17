import type { ScanComponent } from "@braceai/core";

export interface PlacedLabel {
  name: string;
  verdict: ScanComponent["verdict"];
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Prompt §5.2: labels at their anchors, nudged apart with a simple repulsion pass so no two
 * overlap by more than 25%, clamped 12 px inside the photo bounds and below the top bar.
 * Max four labels; garnishes are dropped first.
 */
export function placeLabels(
  components: ScanComponent[],
  photo: { width: number; height: number; topInset: number },
): PlacedLabel[] {
  const order = { main: 0, secondary: 1, garnish: 2 };
  const chosen = [...components].sort((a, b) => order[a.role] - order[b.role]).slice(0, 4);
  const labels: PlacedLabel[] = chosen.map((c) => {
    const w = Math.min(photo.width * 0.44, 24 + c.name.length * 7.6);
    const h = 52;
    return { name: c.name, verdict: c.verdict, x: c.label_anchor.x * photo.width, y: c.label_anchor.y * photo.height, w, h };
  });
  const clamp = (l: PlacedLabel) => {
    l.x = Math.min(photo.width - l.w / 2 - 12, Math.max(l.w / 2 + 12, l.x));
    l.y = Math.min(photo.height - l.h / 2 - 12, Math.max(photo.topInset + l.h / 2 + 8, l.y));
  };
  labels.forEach(clamp);
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const a = labels[i]!;
        const b = labels[j]!;
        const ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        const area = ox * oy;
        const smaller = Math.min(a.w * a.h, b.w * b.h);
        if (area / smaller <= 0.25) continue;
        moved = true;
        if (oy < ox) {
          const s = Math.sign(a.y - b.y) || 1;
          a.y += (s * oy) / 2 + 2;
          b.y -= (s * oy) / 2 + 2;
        } else {
          const s = Math.sign(a.x - b.x) || 1;
          a.x += (s * ox) / 2 + 2;
          b.x -= (s * ox) / 2 + 2;
        }
        clamp(a);
        clamp(b);
      }
    }
    if (!moved) break;
  }
  // Reading order (top-left first) for the staggered pop-in.
  return labels.sort((a, b) => a.y - b.y || a.x - b.x);
}
