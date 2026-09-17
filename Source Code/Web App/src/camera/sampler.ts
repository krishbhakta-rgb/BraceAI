import type { Rect } from "./capture.js";

/**
 * Cheap frame sampler for the viewfinder state machine (prompt §3.2): mean luminance for the
 * `low-light` state and an edge-energy centroid as a stand-in for on-device saliency, so the
 * brackets can glide toward "the main thing on the table". Runs at ≤ 10 Hz on a 64×64 downscale.
 * Tracking is polish, not a dependency — if it does not convince, the brackets stay in `idle`.
 */
export interface FrameSample {
  /** 0–255 mean luminance. */
  luma: number;
  /** Candidate subject rect in normalized frame coordinates, or null when nothing stands out. */
  subject: Rect | null;
  /** 0–1: how concentrated the edge energy is (higher = clearer single subject). */
  focus: number;
}

const N = 64;

export class FrameSampler {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.width = N;
    this.canvas.height = N;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;
  }

  sample(video: HTMLVideoElement): FrameSample | null {
    if (!video.videoWidth) return null;
    this.ctx.drawImage(video, 0, 0, N, N);
    const { data } = this.ctx.getImageData(0, 0, N, N);
    const luma = new Float32Array(N * N);
    let sum = 0;
    for (let i = 0; i < N * N; i++) {
      const l = 0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!;
      luma[i] = l;
      sum += l;
    }
    const mean = sum / (N * N);

    // Edge energy (Sobel-ish magnitude), weighted toward the centre so table edges do not dominate.
    let total = 0;
    let cx = 0;
    let cy = 0;
    let cxx = 0;
    let cyy = 0;
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        const gx = luma[y * N + x + 1]! - luma[y * N + x - 1]!;
        const gy = luma[(y + 1) * N + x]! - luma[(y - 1) * N + x]!;
        const dx = (x - N / 2) / (N / 2);
        const dy = (y - N / 2) / (N / 2);
        const w = 1 - 0.5 * Math.min(1, dx * dx + dy * dy);
        const e = Math.sqrt(gx * gx + gy * gy) * w;
        total += e;
        cx += e * x;
        cy += e * y;
        cxx += e * x * x;
        cyy += e * y * y;
      }
    }
    if (total < 400) return { luma: mean, subject: null, focus: 0 };
    const mx = cx / total;
    const my = cy / total;
    const sdx = Math.sqrt(Math.max(0, cxx / total - mx * mx));
    const sdy = Math.sqrt(Math.max(0, cyy / total - my * my));
    // Spread ≈ 2σ each way; a tight spread means one clear subject.
    const w = Math.min(1, Math.max(0.2, (4 * sdx) / N));
    const h = Math.min(1, Math.max(0.2, (4 * sdy) / N));
    const focus = 1 - Math.min(1, (sdx + sdy) / N);
    const subject: Rect = { x: Math.max(0, mx / N - w / 2), y: Math.max(0, my / N - h / 2), w, h };
    if (subject.x + subject.w > 1) subject.w = 1 - subject.x;
    if (subject.y + subject.h > 1) subject.h = 1 - subject.y;
    return { luma: mean, subject, focus };
  }
}
