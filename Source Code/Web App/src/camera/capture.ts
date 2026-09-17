/**
 * Capture + derivatives (prompt §3.7, adapted to the web platform — see BUILD-NOTES D10).
 * `original` = highest-resolution capture the browser gives us (ImageCapture on Chrome/Android,
 * else the live video frame). `inference` = viewfinder crop (+12% margin) ≤ 1024 px long edge.
 * `thumb` = 400 px long edge. All JPEG; canvas re-encoding strips EXIF (and therefore GPS).
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CaptureResult {
  blob: Blob;
  width: number;
  height: number;
  /** How the capture was made — for timing notes, never shown to the user. */
  via: "imagecapture" | "video-frame";
  ms: number;
}

interface ImageCaptureLike {
  takePhoto(): Promise<Blob>;
}
declare global {
  interface Window {
    ImageCapture?: new (track: MediaStreamTrack) => ImageCaptureLike;
  }
}

/** Draw the current video frame to a canvas synchronously — this is the frozen frame the UI shows. */
export function freezeFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = video.videoWidth || 1280;
  c.height = video.videoHeight || 720;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(video, 0, 0, c.width, c.height);
  return c;
}

export function canvasToBlob(c: HTMLCanvasElement | OffscreenCanvas, type = "image/jpeg", quality = 0.92): Promise<Blob> {
  if (c instanceof HTMLCanvasElement) {
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), type, quality));
  }
  return c.convertToBlob({ type, quality });
}

/**
 * Full-resolution still. Latency beats megapixels (prompt §3.7): if ImageCapture takes more than
 * 300 ms we still wait for it, but the UI never does — the frozen frame is already on screen.
 */
export async function captureStill(video: HTMLVideoElement, track: MediaStreamTrack | null, frozen: HTMLCanvasElement): Promise<CaptureResult> {
  const t0 = performance.now();
  if (track && window.ImageCapture) {
    try {
      const ic = new window.ImageCapture(track);
      const blob = await ic.takePhoto();
      const bmp = await createImageBitmap(blob);
      const res = { blob, width: bmp.width, height: bmp.height, via: "imagecapture" as const, ms: performance.now() - t0 };
      bmp.close();
      return res;
    } catch {
      /* fall through to the video frame */
    }
  }
  const blob = await canvasToBlob(frozen, "image/jpeg", 0.92);
  return { blob, width: frozen.width, height: frozen.height, via: "video-frame", ms: performance.now() - t0 };
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

async function resizeCrop(source: ImageBitmap, crop: Rect | null, maxLongEdge: number, quality: number): Promise<Blob> {
  const sx = crop ? Math.round(crop.x * source.width) : 0;
  const sy = crop ? Math.round(crop.y * source.height) : 0;
  const sw = crop ? Math.round(crop.w * source.width) : source.width;
  const sh = crop ? Math.round(crop.h * source.height) : source.height;
  const scale = Math.min(1, maxLongEdge / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));
  const c = makeCanvas(dw, dh);
  const ctx = c.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);
  return canvasToBlob(c, "image/jpeg", quality);
}

export interface Derivatives {
  inference: Blob;
  thumb: Blob;
  inferenceCrop: Rect | null;
  ms: number;
}

/** Viewfinder rect expanded by a 12% margin on each side, clamped to the frame. */
export function expandCrop(view: Rect, margin = 0.12): Rect {
  const mx = view.w * margin;
  const my = view.h * margin;
  const x = Math.max(0, view.x - mx);
  const y = Math.max(0, view.y - my);
  const w = Math.min(1 - x, view.w + 2 * mx);
  const h = Math.min(1 - y, view.h + 2 * my);
  return { x, y, w, h };
}

export async function makeDerivatives(original: Blob, viewfinder: Rect | null): Promise<Derivatives> {
  const t0 = performance.now();
  const bmp = await createImageBitmap(original);
  try {
    const crop = viewfinder ? expandCrop(viewfinder) : null;
    const [inference, thumb] = await Promise.all([resizeCrop(bmp, crop, 1024, 0.85), resizeCrop(bmp, null, 400, 0.8)]);
    return { inference, thumb, inferenceCrop: crop, ms: performance.now() - t0 };
  } finally {
    bmp.close();
  }
}

/** SHA-256 of a blob for the 24 h identification cache (prompt §4.7 lever). */
export async function hashBlob(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
