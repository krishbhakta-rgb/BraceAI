import type { ScanResult } from "@braceai/core";

/**
 * `onShareResultTap()` — prompt §5.4: a clean card (photo thumb, food name, four values, verdict,
 * BraceAI wordmark), no UI chrome. Drawn on a canvas, shared as a file where the Web Share API
 * allows it, otherwise downloaded.
 */
export async function shareResultCard(result: ScanResult, thumb: Blob | null): Promise<void> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#F7F7F5";
  ctx.fillRect(0, 0, W, H);

  // photo
  const photoH = 640;
  if (thumb) {
    try {
      const bmp = await createImageBitmap(thumb);
      const scale = Math.max(W / bmp.width, photoH / bmp.height);
      const dw = bmp.width * scale;
      const dh = bmp.height * scale;
      ctx.save();
      roundRect(ctx, 48, 48, W - 96, photoH, 40);
      ctx.clip();
      ctx.drawImage(bmp, 48 + (W - 96 - dw) / 2, 48 + (photoH - dh) / 2, dw, dh);
      ctx.restore();
      bmp.close();
    } catch {
      /* no photo */
    }
  }

  const color = result.verdict === "Safe" ? "#2E9E5B" : result.verdict === "Caution" ? "#E0A100" : "#D9463B";
  ctx.fillStyle = "#0B0B0B";
  ctx.font = "600 56px -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
  wrapText(ctx, result.dish.name, 64, 780, W - 128, 64, 2);
  ctx.fillStyle = color;
  ctx.font = "600 44px -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
  ctx.fillText(result.verdict, 64, 930);

  const tiles: Array<[string, string, string]> = [
    ["Verdict", result.verdict, color],
    ["Sticky", String(result.scores.sticky), "#0B0B0B"],
    ["Corrosive", String(result.scores.corrosive), "#0B0B0B"],
    ["Hard", String(result.scores.hard), "#0B0B0B"],
  ];
  const tw = (W - 128 - 3 * 24) / 4;
  tiles.forEach(([label, value, col], i) => {
    const x = 64 + i * (tw + 24);
    const y = 980;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#EAEAE7";
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, tw, 150, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#6B6B6B";
    ctx.font = "500 26px -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
    ctx.fillText(label, x + 24, y + 54);
    ctx.fillStyle = col;
    ctx.font = "600 44px -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
    ctx.fillText(value, x + 24, y + 112);
  });

  ctx.fillStyle = "#0B0B0B";
  ctx.font = "600 40px -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
  ctx.fillText("BraceAI", 64, 1250);
  ctx.fillStyle = "#6B6B6B";
  ctx.font = "400 24px -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
  ctx.fillText("Guidance for eating with braces — not medical advice.", 64, 1292);

  const blob: Blob = await new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("export failed"))), "image/png"));
  const file = new File([blob], `braceai-${result.dish.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], title: "BraceAI", text: `${result.dish.name} — ${result.verdict}` });
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines: number): void {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      line = word;
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}
