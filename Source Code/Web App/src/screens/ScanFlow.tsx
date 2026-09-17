import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { analyze, cancelAnalysis, newScanId } from "../app/scan.js";
import { warmModel } from "../app/identify.js";
import { getState, navigate, setState, showToast, useAppState, type ScanSession } from "../app/store.js";
import { canvasToBlob, captureStill, freezeFrame, type Rect } from "../camera/capture.js";
import { FrameSampler } from "../camera/sampler.js";
import { useCamera, type FlashMode } from "../camera/useCamera.js";
import { haptic, playTapFeedback, sfxShutter, verdictFeedback } from "../motion/feedback.js";
import { IconBack, IconBarcode, IconBookmark, IconFlash, IconImage, IconMore, IconPen, IconPlate } from "../ui/Icons.jsx";
import { FailureSheet, MenuSheet, NotFoodSheet, QueuedSheet } from "./Sheets.jsx";
import { PickSheet } from "./PickSheet.jsx";
import { ResultsCard } from "./ResultsCard.jsx";
import { FixResults } from "./FixResults.jsx";
import { Viewfinder, type ScreenRect, type ViewfinderState } from "./Viewfinder.jsx";

type Mode = "food" | "barcode" | "gallery" | "saved" | "manual";

const TOP_BAR = 44;
const MODE_ROW = 52;
const SHUTTER = 72;

function useViewport() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useLayoutEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return size;
}

function safeInset(side: "top" | "bottom"): number {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--safe-${side}`).trim();
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

/** Prompt §3.1 positions: viewfinder centred between the top bar and the mode row, 68% of width, 1:1. */
function defaultViewfinder(w: number, h: number): ScreenRect {
  const topBarBottom = safeInset("top") + 16 + TOP_BAR;
  const controlsTop = h - (safeInset("bottom") + 40 + SHUTTER + 24 + MODE_ROW);
  const size = Math.round(Math.min(w * 0.68, (controlsTop - topBarBottom) * 0.8));
  return { left: Math.round((w - size) / 2), top: Math.round(topBarBottom + (controlsTop - topBarBottom - size) / 2), width: size, height: size };
}

/** Where the (object-fit: cover) video actually sits on screen. */
function videoPlacement(video: HTMLVideoElement | null, w: number, h: number) {
  const vw = video?.videoWidth || 1280;
  const vh = video?.videoHeight || 720;
  const scale = Math.max(w / vw, h / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  return { dw, dh, ox: (w - dw) / 2, oy: (h - dh) / 2 };
}

export function ScanFlow() {
  const route = useAppState((s) => s.route);
  const session = useAppState((s) => s.session);
  const model = useAppState((s) => s.model);
  const modelProgress = useAppState((s) => s.modelProgress);
  const phase = session?.phase ?? null;
  const live = !session; // camera is live only when no session is in progress
  const routeName = route.name;
  const modeFromRoute: Mode = routeName === "scan" && route.mode === "barcode" ? "barcode" : "food";

  const { w, h } = useViewport();
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const cam = useCamera(live && routeName !== "fix", facing);
  const [mode, setMode] = useState<Mode>(modeFromRoute);
  const [flash, setFlash] = useState<FlashMode>("auto");
  const [vfState, setVfState] = useState<ViewfinderState>("idle");
  const [vfRect, setVfRect] = useState<ScreenRect>(() => defaultViewfinder(window.innerWidth, window.innerHeight));
  const [focusPt, setFocusPt] = useState<{ x: number; y: number; key: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [zoomVisible, setZoomVisible] = useState(false);
  const [flashOverlay, setFlashOverlay] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [almostThere, setAlmostThere] = useState(false);
  const frozenRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const lockRef = useRef<{ since: number; rect: Rect | null }>({ since: 0, rect: null });
  const idleSinceRef = useRef(performance.now());
  const digitalZoomRef = useRef(false);

  useEffect(() => {
    void warmModel();
  }, []);
  useEffect(() => setMode(modeFromRoute), [modeFromRoute]);
  useEffect(() => {
    if (live) setVfRect(defaultViewfinder(w, h));
  }, [w, h, live]);

  // ── viewfinder state machine (prompt §3.2), sampled at ≤ 10 Hz ────────────────────────
  useEffect(() => {
    if (!live || !cam.ready || mode !== "food") return;
    const sampler = new FrameSampler();
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 100) return;
      last = t;
      const v = cam.videoRef.current;
      if (!v) return;
      const s = sampler.sample(v);
      if (!s) return;
      const now = performance.now();
      if (s.luma < 40) {
        setVfState("low-light");
        setVfRect(defaultViewfinder(w, h));
        lockRef.current = { since: 0, rect: null };
        return;
      }
      const { dw, dh, ox, oy } = videoPlacement(v, w, h);
      if (s.subject && s.focus > 0.45) {
        idleSinceRef.current = now;
        // Glide toward the subject, clamped to 50–85% of screen width and 1:1 … 4:5 (prompt §3.2).
        const width = Math.min(0.85 * w, Math.max(0.5 * w, s.subject.w * dw));
        const height = Math.min(width * 1.25, Math.max(width, s.subject.h * dh));
        const cx = ox + (s.subject.x + s.subject.w / 2) * dw;
        const cy = oy + (s.subject.y + s.subject.h / 2) * dh;
        const base = defaultViewfinder(w, h);
        const top = Math.min(Math.max(base.top - base.height * 0.5, cy - height / 2), base.top + base.height * 1.5 - height);
        const next: ScreenRect = { left: Math.round(Math.min(Math.max(8, cx - width / 2), w - width - 8)), top: Math.round(top), width: Math.round(width), height: Math.round(height) };
        const prev = lockRef.current.rect;
        const moved = prev ? Math.hypot(prev.x - s.subject.x, prev.y - s.subject.y) : 1;
        if (moved < 0.06) {
          if (!lockRef.current.since) lockRef.current.since = now;
          else if (now - lockRef.current.since > 500) {
            setVfState((st) => {
              if (st !== "locked") haptic("impactLight");
              return "locked";
            });
          } else setVfState("tracking");
        } else {
          lockRef.current.since = 0;
          setVfState("tracking");
        }
        lockRef.current.rect = s.subject;
        setVfRect((r) => (Math.abs(r.left - next.left) + Math.abs(r.top - next.top) + Math.abs(r.width - next.width) > 6 ? next : r));
      } else {
        lockRef.current = { since: 0, rect: null };
        setVfRect(defaultViewfinder(w, h));
        setVfState(now - idleSinceRef.current > 4000 ? "no-subject" : "idle");
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, cam.ready, cam.videoRef, mode, w, h]);

  // ── analysis progress copy + verdict handoff (prompt §3.6 / §5.5) ───────────────────
  useEffect(() => {
    if (phase !== "analyzing") {
      setAlmostThere(false);
      return;
    }
    const t = window.setTimeout(() => setAlmostThere(true), 4000);
    return () => window.clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (phase === "done" && session?.result && routeName === "scan") {
      verdictFeedback(session.result.verdict);
      navigate({ name: "results" }, true);
    }
    if (phase === "failed" || phase === "not-food") haptic("notificationError");
  }, [phase, session?.result, routeName]);

  // ── shutter (prompt §3.5 capture sequence) ──────────────────────────────────────────
  const onShutter = useCallback(async () => {
    const video = cam.videoRef.current;
    if (!video || !cam.ready || mode !== "food" || session) return;
    haptic("impactMedium");
    sfxShutter();
    setFlashOverlay((k) => k + 1);
    setVfState("capturing");
    const frozen = freezeFrame(video);
    frozenRef.current = frozen;
    const { dw, dh, ox, oy } = videoPlacement(video, w, h);
    const viewfinder: Rect = {
      x: Math.max(0, (vfRect.left - ox) / dw),
      y: Math.max(0, (vfRect.top - oy) / dh),
      w: Math.min(1, vfRect.width / dw),
      h: Math.min(1, vfRect.height / dh),
    };
    const s: ScanSession = {
      scan_id: newScanId(),
      phase: "capturing",
      source: "camera",
      captured_at: new Date().toISOString(),
      frameUrl: "",
      original: null,
      inference: null,
      thumb: null,
      viewfinder,
      identification: null,
      result: null,
      timings: { preprocess: 0, identify: 0 },
      error: null,
    };
    setState({ session: s });
    // The frozen frame is on screen now; the full-res capture and its derivatives follow in the background.
    const still = await captureStill(video, cam.getTrack(), frozen);
    const frameUrl = URL.createObjectURL(still.blob);
    setState((st) => (st.session?.scan_id === s.scan_id ? { session: { ...st.session, frameUrl } } : {}));
    void analyze({ ...s, frameUrl }, still.blob, viewfinder);
  }, [cam, mode, session, vfRect, w, h]);

  // ── gallery path (prompt §3.3): skips capture choreography ─────────────────────────
  const onPickFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    const frameUrl = URL.createObjectURL(file);
    const s: ScanSession = {
      scan_id: newScanId(),
      phase: "capturing",
      source: "gallery",
      captured_at: new Date().toISOString(),
      frameUrl,
      original: file,
      inference: null,
      thumb: null,
      viewfinder: null,
      identification: null,
      result: null,
      timings: { preprocess: 0, identify: 0 },
      error: null,
    };
    setState({ session: s });
    // Re-encode through a canvas so EXIF (and GPS) never travels with the image.
    const bmp = await createImageBitmap(file);
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext("2d")!.drawImage(bmp, 0, 0);
    bmp.close();
    frozenRef.current = c;
    const clean = await canvasToBlob(c, "image/jpeg", 0.92);
    void analyze(s, clean, null);
  }, []);

  const returnToCamera = useCallback(() => {
    cancelAnalysis();
    const url = getState().session?.frameUrl;
    if (url) URL.revokeObjectURL(url);
    frozenRef.current = null;
    setState({ session: null });
    setVfState("idle");
    idleSinceRef.current = performance.now();
    navigate({ name: "scan" }, true);
  }, []);

  const onBack = useCallback(() => {
    if (session) returnToCamera();
    navigate({ name: "home" }, true);
  }, [session, returnToCamera]);

  // ── gestures: tap-to-focus, pinch zoom (prompt §3.2) ────────────────────────────────
  const pinchRef = useRef<{ d: number; z: number } | null>(null);
  const zoomTimer = useRef<number>(0);
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0]!.clientX - e.touches[1]!.clientX, e.touches[0]!.clientY - e.touches[1]!.clientY);
      pinchRef.current = { d, z: zoom };
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const d = Math.hypot(e.touches[0]!.clientX - e.touches[1]!.clientX, e.touches[0]!.clientY - e.touches[1]!.clientY);
      const z = Math.min(5, Math.max(1, pinchRef.current.z * (d / pinchRef.current.d)));
      setZoom(z);
      setZoomVisible(true);
      window.clearTimeout(zoomTimer.current);
      zoomTimer.current = window.setTimeout(() => setZoomVisible(false), 800);
      void cam.applyZoom(z).then((ok) => {
        digitalZoomRef.current = !ok;
      });
    }
  };
  const onTouchEnd = () => {
    pinchRef.current = null;
  };
  const onTapPreview = (e: React.MouseEvent) => {
    if (!live || !cam.ready) return;
    const x = e.clientX;
    const y = e.clientY;
    setFocusPt({ x, y, key: Date.now() });
    void cam.applyFocus(x / w, y / h);
  };

  const onFlash = () => {
    playTapFeedback();
    const next: FlashMode = flash === "off" ? "on" : flash === "on" ? "auto" : "off";
    setFlash(next);
    void cam.applyTorch(next);
  };

  const onMode = (m: Mode) => {
    playTapFeedback();
    if (m === "gallery") {
      fileRef.current?.click();
      return;
    }
    if (m === "saved") {
      navigate({ name: "coming-soon", what: "Saved lists" });
      return;
    }
    if (m === "manual") {
      navigate({ name: "coming-soon", what: "Custom Food Builder" });
      return;
    }
    setMode(m);
    navigate({ name: "scan", mode: m }, true);
  };

  const digitalZoom = digitalZoomRef.current || !cam.caps.zoom;
  const showChrome = live && routeName === "scan";
  const title = phase === "analyzing" || phase === "capturing" ? (almostThere ? "Almost there…" : "Scanning…") : routeName === "results" || phase === "done" ? "Braces Safety" : "Scanner";

  return (
    <div className="cam" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      {live && (
        <video
          ref={cam.videoRef}
          className="cam__video"
          playsInline
          muted
          autoPlay
          onClick={onTapPreview}
          style={{ transform: digitalZoom ? `scale(${zoom})` : undefined, opacity: cam.ready ? 1 : 0 }}
        />
      )}
      {!live && <FrozenFrame canvas={frozenRef.current} fallbackUrl={session?.frameUrl ?? ""} zoomed={phase === "done" || routeName === "results"} />}

      {flashOverlay > 0 && <div key={flashOverlay} className="flash-overlay" />}
      {focusPt && live && <div key={focusPt.key} className="focus-square" style={{ left: focusPt.x, top: focusPt.y }} />}
      {zoomVisible && live && <div className="zoom-pill" style={{ bottom: safeInset("bottom") + 40 + SHUTTER + 24 + MODE_ROW + 16 }}>{zoom.toFixed(1)}×</div>}

      {/* permission / unavailable states (prompt §3.8) */}
      {live && cam.permission === "denied" && (
        <div className="cam__perm">
          <h2>Camera access is off</h2>
          <p>BraceAI needs the camera to see your food. Photos are only used to identify what you are about to eat and never leave your phone.</p>
          <button className="pill pill--solid" onClick={() => showToast("Open your browser's site settings to allow the camera", "warning")}>Open Settings</button>
          <button className="pill pill--text" onClick={() => fileRef.current?.click()}>Choose a photo instead</button>
        </div>
      )}
      {live && cam.permission === "unavailable" && (
        <div className="cam__perm">
          <h2>No camera here</h2>
          <p>This device or browser does not expose a camera. You can still pick a photo.</p>
          <button className="pill pill--solid" onClick={() => fileRef.current?.click()}>Choose a photo</button>
          <button className="pill pill--text" onClick={onBack}>Back</button>
        </div>
      )}

      {(routeName === "scan" || phase === "analyzing" || phase === "capturing") && (
        <div className="cam__top">
          <button className="circle circle--chrome" aria-label="Back" onClick={onBack}>
            <IconBack size={20} />
          </button>
          <div className="cam__title" key={title}>{title}</div>
          <button className="circle circle--chrome" aria-label="More" onClick={() => setMenuOpen(true)}>
            <IconMore size={20} />
          </button>
        </div>
      )}

      {live && model === "loading" && (
        <div className="model-progress">{modelProgress > 0 && modelProgress < 1 ? `Preparing the scanner · ${Math.round(modelProgress * 100)}%` : "Preparing the scanner…"}</div>
      )}

      {mode === "food" && (live ? cam.ready : true) && (phase === null || phase === "capturing" || phase === "analyzing") && (
        <Viewfinder state={phase === "analyzing" ? "analyzing" : phase === "capturing" ? "capturing" : vfState} rect={vfRect} sweep={phase === "analyzing"} />
      )}
      {mode === "barcode" && live && (
        <>
          <div className="scanline" style={{ top: "48%", background: "rgba(217,70,59,0.9)", boxShadow: "0 0 16px 6px rgba(217,70,59,0.25)", animation: "none" }} />
          <div className="vf__caption" style={{ position: "absolute", top: "54%", left: "50%" }}>Barcode scanning coming soon</div>
        </>
      )}

      {(phase === "analyzing" || phase === "capturing") && (
        <button className="cancel-btn" onClick={returnToCamera}>
          Cancel
        </button>
      )}

      <div className={`cam__bottom ${showChrome ? "" : "cam__bottom--hidden"}`}>
        <div className="moderow" role="tablist">
          <ModeItem active={mode === "food"} label="Scan food" icon={<IconPlate size={20} />} onClick={() => onMode("food")} />
          <ModeItem active={mode === "barcode"} label="Barcode" icon={<IconBarcode size={20} />} onClick={() => onMode("barcode")} />
          <ModeItem active={false} label="Gallery" icon={<IconImage size={20} />} onClick={() => onMode("gallery")} />
          <ModeItem active={false} label="Saved" icon={<IconBookmark size={20} />} onClick={() => onMode("saved")} />
          <ModeItem active={false} label="Manual" icon={<IconPen size={20} />} onClick={() => onMode("manual")} />
        </div>
        <div className="shutterrow">
          <button className="circle circle--chrome shutterrow__flash" aria-label={`Flash ${flash}`} onClick={onFlash}>
            <IconFlash size={20} mode={flash} />
          </button>
          <button className="shutter" aria-label="Take photo" disabled={mode !== "food" || !cam.ready} onPointerDown={() => void onShutter()}>
            <div className="shutter__disc" />
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="visually-hidden"
        onChange={(e) => {
          void onPickFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {menuOpen && (
        <MenuSheet
          onClose={() => setMenuOpen(false)}
          items={[
            { label: "Flip camera", onClick: () => setFacing((f) => (f === "environment" ? "user" : "environment")) },
            { label: "Scan tips", onClick: () => showToast("Good light · fill the frame · one food at a time", "success") },
          ]}
        />
      )}

      {phase === "not-food" && <NotFoodSheet onRetake={returnToCamera} onGallery={() => fileRef.current?.click()} />}
      {phase === "failed" && (
        <FailureSheet
          onRetake={returnToCamera}
          onBarcode={() => navigate({ name: "coming-soon", what: "Barcode scanning" })}
          onManual={() => navigate({ name: "pick" })}
        />
      )}
      {phase === "queued" && <QueuedSheet onDone={() => navigate({ name: "home" }, true)} />}
      {(phase === "pick" || routeName === "pick") && session && <PickSheet session={session} onRetake={returnToCamera} />}
      {(routeName === "results" || (phase === "done" && routeName !== "fix")) && session?.result && <ResultsCard session={session} onRetake={returnToCamera} />}
      {routeName === "fix" && session && <FixResults session={session} />}
    </div>
  );
}

function ModeItem({ active, label, icon, onClick }: { active: boolean; label: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button className={`moderow__item ${active ? "moderow__item--active" : ""}`} role="tab" aria-selected={active} aria-label={label} onClick={onClick}>
      {icon}
      <span className="moderow__label">{label}</span>
    </button>
  );
}

/** The same frozen frame stays on screen from capture through the results card (prompt §5.1). */
function FrozenFrame({ canvas, fallbackUrl, zoomed }: { canvas: HTMLCanvasElement | null; fallbackUrl: string; zoomed: boolean }) {
  const host = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    if (canvas) {
      canvas.className = "cam__frozen";
      el.replaceChildren(canvas);
    } else if (fallbackUrl) {
      const img = document.createElement("img");
      img.className = "cam__frozen";
      img.src = fallbackUrl;
      img.alt = "";
      el.replaceChildren(img);
    }
  }, [canvas, fallbackUrl]);
  useLayoutEffect(() => {
    const child = host.current?.firstElementChild as HTMLElement | undefined;
    if (child) child.style.transform = zoomed ? "scale(1.04)" : "scale(1)";
  }, [zoomed]);
  return <div ref={host} className="cam__video" />;
}
