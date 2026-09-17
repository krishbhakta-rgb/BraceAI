import { useCallback, useEffect, useRef, useState } from "react";

export type CameraPermission = "unknown" | "prompt" | "granted" | "denied" | "unavailable";
export type FlashMode = "off" | "on" | "auto";

export interface CameraCapabilities {
  torch: boolean;
  zoom: { min: number; max: number } | null;
  focusPoint: boolean;
}

/**
 * Live camera stream for the scanner (prompt §3.7 preview stream). Highest resolution the device
 * sustains (ideal 1080p–4K), rear camera, continuous autofocus where the platform exposes it.
 */
export function useCamera(active: boolean, facing: "environment" | "user" = "environment") {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [permission, setPermission] = useState<CameraPermission>("unknown");
  const [caps, setCaps] = useState<CameraCapabilities>({ torch: false, zoom: null, focusPoint: false });
  const [ready, setReady] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setReady(false);
  }, []);

  useEffect(() => {
    if (!active) {
      stop();
      return;
    }
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setPermission("unavailable");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 3840 },
            height: { ideal: 2160 },
            frameRate: { ideal: 60, min: 24 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setPermission("granted");
        const track = stream.getVideoTracks()[0];
        const c = (track?.getCapabilities?.() ?? {}) as Record<string, unknown>;
        const zoom = c["zoom"] as { min?: number; max?: number } | undefined;
        setCaps({
          torch: Boolean(c["torch"]),
          zoom: zoom && typeof zoom.max === "number" ? { min: zoom.min ?? 1, max: Math.min(5, zoom.max) } : null,
          focusPoint: Array.isArray(c["focusMode"]) && (c["focusMode"] as string[]).includes("manual"),
        });
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => undefined);
          setReady(true);
        }
      } catch (e) {
        const name = (e as { name?: string }).name;
        setPermission(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
    })();
    return () => {
      cancelled = true;
      stop();
    };
  }, [active, facing, stop]);

  const track = () => streamRef.current?.getVideoTracks()[0] ?? null;

  /** `onFlashToggle()` — torch on Android Chrome; a no-op elsewhere (BUILD-NOTES D11). */
  const applyTorch = useCallback(async (mode: FlashMode) => {
    const t = track();
    if (!t || !caps.torch) return;
    try {
      await t.applyConstraints({ advanced: [{ torch: mode === "on" } as MediaTrackConstraintSet] });
    } catch {
      /* unsupported */
    }
  }, [caps.torch]);

  /** `onPinchZoom(scale)` — optical/digital zoom via constraints when supported, else the caller scales the preview. */
  const applyZoom = useCallback(async (scale: number): Promise<boolean> => {
    const t = track();
    if (!t || !caps.zoom) return false;
    try {
      await t.applyConstraints({ advanced: [{ zoom: Math.min(caps.zoom.max, Math.max(caps.zoom.min, scale)) } as MediaTrackConstraintSet] });
      return true;
    } catch {
      return false;
    }
  }, [caps.zoom]);

  /** `onFocusTap(x, y)` — point of interest where supported. */
  const applyFocus = useCallback(async (x: number, y: number) => {
    const t = track();
    if (!t || !caps.focusPoint) return;
    try {
      await t.applyConstraints({ advanced: [{ focusMode: "manual", pointsOfInterest: [{ x, y }] } as unknown as MediaTrackConstraintSet] });
      window.setTimeout(() => void t.applyConstraints({ advanced: [{ focusMode: "continuous" } as unknown as MediaTrackConstraintSet] }).catch(() => undefined), 1500);
    } catch {
      /* unsupported */
    }
  }, [caps.focusPoint]);

  return { videoRef, permission, caps, ready, stop, applyTorch, applyZoom, applyFocus, getTrack: track };
}
